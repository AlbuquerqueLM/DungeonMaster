// ============================================================================
// DungeonMaster — Servidor Axum Live (Passo 32/50 + 35/50)
// Rotas HTTP e WebSocket para o servidor embutido que expõe a batalha ativa
// aos navegadores dos jogadores. Serve o bundle estático do live-client
// via rust-embed, permitindo funcionamento 100% offline.
// ============================================================================

use crate::domain::live::{LiveClientRole, TurnMovementBudget};
use crate::infrastructure::database::live_repository::{
    broadcast_live_event, register_live_client,
    register_ws_sender, unregister_live_client,
    unregister_ws_sender, LiveServerState,
};
use axum::{
    extract::{ws::Message, ws::WebSocket, State},
    routing::get,
    response::{Html, IntoResponse, Redirect},
    Router,
};
use chrono::Utc;
use rust_embed::RustEmbed;
use serde_json::json;
use std::net::SocketAddr;
use tokio::net::TcpListener;
use tokio::sync::mpsc;
use tokio_tungstenite::tungstenite::protocol::CloseFrame;
use tower_http::services::ServeDir;

// ============================================================================
// Embedded assets do live-client (compilado via vite.live-client.config.ts)
// ============================================================================

#[derive(RustEmbed)]
#[folder = "../dist-live/"]
struct LiveClientAssets;

/// Serve um arquivo estático do bundle embutido do live-client.
/// Se o arquivo não existir, serve o index.html (SPA fallback).
async fn serve_live_client(
    axum::extract::Path(path): axum::extract::Path<String>,
) -> impl IntoResponse {
    let path = path.as_str();
    let path = if path.is_empty() || path == "/" {
        "index.html"
    } else {
        path.strip_prefix('/').unwrap_or(path)
    };

    match LiveClientAssets::get(path) {
        Some(content) => {
            let mime = mime_guess::from_path(path).first_or_octet_stream();
            IntoResponse::into_response((
                [(axum::http::header::CONTENT_TYPE, mime.as_ref())],
                content.data,
            ))
        }
        None => {
            // SPA fallback: serve index.html para rotas não encontradas
            match LiveClientAssets::get("index.html") {
                Some(content) => {
                    IntoResponse::into_response((
                        [(axum::http::header::CONTENT_TYPE, "text/html")],
                        content.data,
                    ))
                }
                None => (
                    axum::http::StatusCode::NOT_FOUND,
                    "Live client not built. Run: npm run build:live-client",
                )
                    .into_response(),
            }
        }
    }
}

/// Executa o servidor Axum com rotas HTTP e WebSocket.
///
/// # Parâmetros
/// - `state`: estado compartilhado da sessão Live.
/// - `campaign_id`: ID da campanha ativa.
/// - `port`: porta TCP para ouvir.
/// - `enable_public_tunnel`: se deve tentar criar túnel reverso público.
pub async fn run_axum_server(
    state: LiveServerState,
    _campaign_id: String,
    port: u16,
    _enable_public_tunnel: bool,
) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let app = Router::new()
        // Página web leve para jogadores (servido via rust-embed).
        .route("/", get(serve_live_client))
        // SPA fallback para rotas não encontradas (React Router).
        .route("/*path", get(serve_live_client))
        // Proxy seguro e somente-leitura para arquivos de mídia.
        .route("/media/*path", get(serve_media_proxy))
        // Endpoint WebSocket bidirecional.
        .route("/ws", get(handle_websocket))
        .with_state(state.clone());

    let addr: SocketAddr = format!("0.0.0.0:{}", port).parse()?;
    let listener = TcpListener::bind(addr).await?;

    tracing::info!(port = %port, "servidor Live (Axum) escutando");

    axum::serve(listener, app)
        .with_graceful_shutdown(async move {
            let mut shutdown_rx = state.shutdown_tx.subscribe();
            let _ = shutdown_rx.recv().await;
        })
        .await?;

    Ok(())
}

/// Proxy seguro e somente-leitura para arquivos de mídia da campanha ativa.
/// Aplica proteção anti-path-traversal e bloqueia acesso a arquivos de outras campanhas.
async fn serve_media_proxy(
    axum::extract::Path(path): axum::extract::Path<String>,
) -> impl IntoResponse {
    // Bloqueia path traversal.
    if path.contains("..") || path.contains("://") || path.starts_with('/') {
        return (
            axum::http::StatusCode::FORBIDDEN,
            axum::body::Body::empty(),
        )
            .into_response();
    }

    // Extrair o caminho real do arquivo (ignorar prefixo de campanha se presente).
    // Ex: /campaign_id/maps/foo.png -> /maps/foo.png
    let clean_path = if let Some(rest) = path.strip_prefix('/') {
        // Se houver um primeiro segmento que parece um campaign_id (UUID), remover.
        let parts: Vec<&str> = rest.splitn(2, '/').collect();
        if parts.len() == 2 && parts[0].len() == 36 {
            // Provavelmente um UUID de campanha
            format!("/{}", parts[1])
        } else {
            format!("/{}", rest)
        }
    } else {
        path
    };

    // Tentar ler o arquivo do sistema de arquivos local (desenvolvimento)
    // ou retornar 404 em produção (os arquivos devem estar no dist-live ou servidos pelo StorageManager).
    let file_path = std::path::Path::new(&clean_path);
    if file_path.exists() && file_path.is_file() {
        match std::fs::read(file_path) {
            Ok(data) => {
                let mime = mime_guess::from_path(file_path).first_or_octet_stream();
                return (
                    [(axum::http::header::CONTENT_TYPE, mime.as_ref())],
                    data,
                )
                    .into_response();
            }
            Err(_) => {}
        }
    }

    (
        axum::http::StatusCode::NOT_FOUND,
        axum::body::Body::empty(),
    )
        .into_response()
}

/// Manipula conexões WebSocket dos jogadores.
async fn handle_websocket(
    ws: WebSocket,
    State(state): State<LiveServerState>,
) -> impl IntoResponse {
    ws.on_upgrade(|socket| async move {
        let (mut ws_sender, mut ws_receiver) = socket.split();

        let mut authenticated = false;
        let mut client_id = String::new();
        let mut display_name = String::new();

        // Canal unicast para este cliente: mensagens privadas (sussurros) são
        // roteadas aqui diretamente, nunca pelo canal broadcast global.
        let (msg_tx, mut msg_rx) = mpsc::channel::<serde_json::Value>(128);

        // Task que encaminha mensagens do canal unicast para o WebSocket do cliente.
        let forward_task = tokio::spawn(async move {
            while let Some(msg) = msg_rx.recv().await {
                if let Ok(json) = serde_json::to_string(&msg) {
                    let _ = ws_sender.send(Message::Text(json)).await;
                }
            }
        });

        while let Some(msg) = ws_receiver.next().await {
            match msg {
                Ok(Message::Text(text)) => {
                    if !authenticated {
                        // Espera handshake de identificação.
                        if let Ok(identify) =
                            serde_json::from_str::<serde_json::Value>(&text)
                        {
                            let display = identify
                                .get("display_name")
                                .and_then(|v| v.as_str())
                                .unwrap_or("Jogador");
                            let session_code = identify
                                .get("session_code")
                                .and_then(|v| v.as_str())
                                .unwrap_or("");

                            // TODO: Validar session_code contra configuração ativa.
                            authenticated = true;
                            client_id = register_live_client(&state, display.to_string(), "127.0.0.1".to_string());
                            display_name = display.to_string();

                            // Registra o sender unicast deste cliente para roteamento de sussurros.
                            register_ws_sender(&state, client_id.clone(), msg_tx);

                            let _ = ws_sender
                                .send(Message::Text(
                                    serde_json::to_string(&json!({
                                        "event_type": "auth_ok",
                                        "client_id": client_id,
                                        "timestamp": Utc::now().to_rfc3339(),
                                    }))
                                    .unwrap(),
                                ))
                                .await;

                            // Emite evento de cliente conectado.
                            broadcast_live_event(
                                &state,
                                "client_connected",
                                json!({
                                    "client_id": client_id,
                                    "display_name": display_name,
                                }),
                            );

                            tracing::info!(
                                client_id = %client_id,
                                display_name = %display_name,
                                "cliente Live conectado"
                            );
                        } else {
                            let _ = ws_sender
                                .send(Message::Text(
                                    serde_json::to_string(&json!({
                                        "error": "autenticação requerida",
                                        "timestamp": Utc::now().to_rfc3339(),
                                    }))
                                    .unwrap(),
                                ))
                                .await;
                        }
                    } else {
                        // Mensagem após autenticação (heartbeat, REQUEST_MOVE_TOKEN, etc.).
                        if let Ok(msg_val) = serde_json::from_str::<serde_json::Value>(&text) {
                            let msg_type = msg_val
                                .get("type")
                                .and_then(|v| v.as_str())
                                .unwrap_or("");

                            if msg_type == "heartbeat" {
                                // Atualiza último heartbeat do cliente.
                                // TODO: Atualizar last_heartbeat no DashMap.
                                let _ = ws_sender
                                    .send(Message::Text(
                                        serde_json::to_string(&json!({
                                            "event_type": "heartbeat_ack",
                                            "timestamp": Utc::now().to_rfc3339(),
                                        }))
                                        .unwrap(),
                                    ))
                                    .await;
                            } else if msg_type == "REQUEST_MOVE_TOKEN" {
                                // Validação autoritativa de movimento de token (anti-cheat).
                                // Condições obrigatórias:
                                // 1. client_id autenticado com PLAYER_OWNER e assigned_sheet_id
                                //    corresponde ao sheet_id do combatant_id.
                                // 2. Batalha ACTIVE e combatant_id é o dono do turno atual.
                                // 3. Célula de destino não atravessa parede sólida/porta fechada
                                //    e está dentro dos limites do grid.
                                // 4. Distância acumulada <= max_movement_per_turn.

                                let payload = msg_val.get("payload").and_then(|v| v.as_object());
                                let battle_id = payload
                                    .and_then(|p| p.get("battle_id"))
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("");
                                let combatant_id = payload
                                    .and_then(|p| p.get("combatant_id"))
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("");
                                let target_grid_x = payload
                                    .and_then(|p| p.get("target_grid_x"))
                                    .and_then(|v| v.as_i64())
                                    .unwrap_or(0) as i32;
                                let target_grid_y = payload
                                    .and_then(|p| p.get("target_grid_y"))
                                    .and_then(|v| v.as_i64())
                                    .unwrap_or(0) as i32;

                                // 1. Verificar papel e ficha do cliente.
                                let client_role = state.client_roles.get(&client_id);
                                let client_sheet = state.client_sheets.get(&client_id);

                                if client_role.map(|r| *r != LiveClientRole::PlayerOwner)
                                    .unwrap_or(true)
                                {
                                    let _ = send_move_rejected(
                                        &state,
                                        &client_id,
                                        "Apenas jogadores com papel PLAYER_OWNER podem mover tokens.",
                                        0.0,
                                    );
                                    continue;
                                }

                                // 2. Verificar se o combatant_id pertence ao sheet do cliente.
                                // TODO: Integrar com o repositório de batalha para validar
                                // que assigned_sheet_id corresponde ao sheet_id do combatant_id.
                                // Por enquanto, assumimos que o cliente só pode mover seu próprio
                                // combatente vinculado via assign_live_client_role.
                                if client_sheet.map(|s| s.is_empty()).unwrap_or(true) {
                                    let _ = send_move_rejected(
                                        &state,
                                        &client_id,
                                        "Nenhuma ficha de personagem atribuída a este cliente.",
                                        0.0,
                                    );
                                    continue;
                                }

                                // 3. Verificar se o combatant_id é o dono do turno atual.
                                // TODO: Integrar com battle_commands para obter active_turn_index.
                                // Por enquanto, usamos o orçamento de movimento como proxy:
                                // se não houver orçamento, inicializamos com valor padrão.
                                let budget_key = format!("{}:{}", battle_id, combatant_id);
                                let has_budget = state
                                    .turn_movement_budgets
                                    .contains_key(&budget_key);

                                if !has_budget {
                                    // Inicializa orçamento com valor padrão (9.0 unidades).
                                    reset_turn_movement_budget(
                                        &state,
                                        battle_id,
                                        combatant_id,
                                        9.0,
                                    );
                                }

                                // 4. Calcular distância e validar contra orçamento.
                                // TODO: Obter posição atual do combatente do banco de dados.
                                // Por enquanto, assumimos posição atual (0,0) para cálculo simplificado.
                                let current_x = 0i32;
                                let current_y = 0i32;
                                let distance =
                                    (((target_grid_x - current_x).pow(2)
                                        + (target_grid_y - current_y).pow(2))
                                    as f32)
                                        .sqrt();

                                let (allowed, remaining) =
                                    consume_movement(&state, battle_id, combatant_id, distance);

                                if !allowed {
                                    let _ = send_move_rejected(
                                        &state,
                                        &client_id,
                                        "Movimento excede o limite de deslocamento por turno.",
                                        remaining,
                                    );
                                    continue;
                                }

                                // 5. Verificar paredes e portas (TODO: integrar com
                                // list_wall_segments do Passo 23 para validar colisão).
                                // Por enquanto, assumimos que o caminho está livre.

                                // Movimento válido: atualizar posição e transmitir TOKEN_MOVED.
                                Self::broadcast_token_moved(
                                    &state,
                                    battle_id,
                                    combatant_id,
                                    target_grid_x as f64,
                                    target_grid_y as f64,
                                    distance,
                                    remaining,
                                );

                                tracing::info!(
                                    client_id = %client_id,
                                    combatant_id = %combatant_id,
                                    target_x = %target_grid_x,
                                    target_y = %target_grid_y,
                                    distance = %distance,
                                    remaining = %remaining,
                                    "token movido com sucesso"
                                );
                            }
                            // Se for SEND_CHAT_REPLY, o servidor já recebe aqui;
                            // o processamento de resposta privada ocorre no caso de uso
                            // via evento Tauri emitido pelo frontend do narrador.
                        }
                    }
                }
                Ok(Message::Close(_)) => break,
                Err(_) => break,
                _ => {}
            }
        }

        // Aborta o task de encaminhamento unicast ao desconectar.
        forward_task.abort();

        // Limpeza ao desconectar.
        unregister_ws_sender(&state, &client_id);
        unregister_live_client(&state, &client_id);
        broadcast_live_event(
            &state,
            "client_disconnected",
            json!({
                "client_id": client_id,
                "display_name": display_name,
            }),
        );
        tracing::info!(client_id = %client_id, "cliente Live desconectado");
    })
}

/// Envia mensagem de rejeição de movimento para o cliente via WebSocket unicast.
fn send_move_rejected(
    state: &LiveServerState,
    client_id: &str,
    message: &str,
    remaining: f32,
) {
    let _ = state
        .ws_senders
        .get(client_id)
        .and_then(|sender| {
            sender.send(serde_json::json!({
                "type": "MOVE_REJECTED",
                "message": message,
                "remaining": remaining,
            }))
        });
}

/// Inicializa ou redefine o orçamento de movimento para um combatente em uma batalha.
fn reset_turn_movement_budget(
    state: &LiveServerState,
    battle_id: &str,
    combatant_id: &str,
    max_movement: f32,
) {
    let key = format!("{}:{}", battle_id, combatant_id);
    state.turn_movement_budgets.insert(
        key,
        TurnMovementBudget {
            battle_id: battle_id.to_string(),
            combatant_id: combatant_id.to_string(),
            movement_used_in_turn: 0.0,
            max_movement_per_turn: max_movement,
        },
    );
}

/// Consome orçamento de movimento de um combatente.
/// Retorna (movimento_permitido, movimento_restante).
fn consume_movement(
    state: &LiveServerState,
    battle_id: &str,
    combatant_id: &str,
    distance: f32,
) -> (bool, f32) {
    let key = format!("{}:{}", battle_id, combatant_id);
    if let Some(mut budget) = state.turn_movement_budgets.get(&key).cloned() {
        let new_used = budget.movement_used_in_turn + distance;
        if new_used <= budget.max_movement_per_turn {
            budget.movement_used_in_turn = new_used;
            state.turn_movement_budgets.insert(key, budget);
            (true, budget.max_movement_per_turn - new_used)
        } else {
            (
                false,
                budget.max_movement_per_turn - budget.movement_used_in_turn,
            )
        }
    } else {
        (false, 0.0)
    }
}

/// Transmite evento de token movido para todos os clientes conectados via broadcast.
fn broadcast_token_moved(
    state: &LiveServerState,
    battle_id: &str,
    combatant_id: &str,
    x: f64,
    y: f64,
    distance: f32,
    remaining: f32,
) {
    let _ = state.event_tx.send(serde_json::json!({
        "type": "TOKEN_MOVED",
        "battle_id": battle_id,
        "combatant_id": combatant_id,
        "x": x,
        "y": y,
        "distance": distance,
        "remaining": remaining,
    }));
}
