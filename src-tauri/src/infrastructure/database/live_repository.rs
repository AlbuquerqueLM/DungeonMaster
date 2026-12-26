// ============================================================================
// DungeonMaster — Repositório de Live (Passo 32/50 + 36/50 + 37/50 + 38/50)
// Orquestração do ciclo de vida do servidor HTTP/WebSocket embutido
// (Axum + Tokio Tungstenite) para transmissão remota da batalha ativa.
// ============================================================================

use crate::domain::live::{
    AssignLiveClientRoleCommand, AssignLiveClientRoleResponse,
    BroadcastLiveScreenAnnouncementCommand, BroadcastLiveScreenAnnouncementResponse,
    ClearLiveImageOverlayCommand, ClearLiveImageOverlayResponse,
    ClearLiveScreenAnnouncementCommand, ClearLiveScreenAnnouncementResponse,
    GetLiveSessionStatusCommand, GetPrivateChatHistoryCommand, GetPrivateChatHistoryResponse,
    KickLiveClientCommand, KickLiveClientResponse,
    ListConnectedClientsCommand, ListConnectedClientsResponse,
    ListRecentHandoutsCommand, ListRecentHandoutsResponse,
    LiveClient, LiveClientRole, LiveServerConfig, LiveSessionStatus, LiveSessionStatusDto,
    PrivateChatMessageDto, RecentHandoutEntry, ResetCombatantTurnMovementCommand,
    ResetCombatantTurnMovementResponse, SendPrivateWhisperCommand,
    SendPrivateWhisperResponse, StartLiveSessionCommand, StartLiveSessionResponse,
    StopLiveSessionCommand, StopLiveSessionResponse, TurnMovementBudget,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::live_server::protocol::LiveImageOverlayConfigDto;
use async_trait::async_trait;
use chrono::Utc;
use dashmap::DashMap;
use serde_json::json;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{broadcast, mpsc, RwLock};
use tokio::task::AbortHandle;
use uuid::Uuid;

/// Informação de um overlay de imagem ativo (para gerenciamento de timer de auto-expiração).
struct OverlayActive {
    abort_handle: AbortHandle,
}

/// Informação de um anúncio de tela ativo (para gerenciamento de timer de auto-expiração).
struct AnnouncementActive {
    abort_handle: AbortHandle,
}

/// Estado global da sessão Live (compartilhado entre tarefas async).
#[derive(Debug, Clone)]
pub struct LiveServerState {
    /// Clientes conectados (ID -> cliente).
    pub clients: Arc<DashMap<String, LiveClient>>,
    /// Canal de broadcast para eventos em tempo real (usado por overlays, banners, etc.).
    pub event_tx: broadcast::Sender<serde_json::Value>,
    /// Canais unicast por cliente (ID -> mpsc::Sender) para roteamento de sussurros privados.
    pub ws_senders: Arc<DashMap<String, mpsc::Sender<serde_json::Value>>>,
    /// Status atual da sessão.
    pub status: Arc<RwLock<LiveSessionStatus>>,
    /// Configuração do servidor (quando online).
    pub config: Arc<RwLock<Option<LiveServerConfig>>>,
    /// Handle para shutdown graceful.
    pub shutdown_tx: Arc<tokio::sync::broadcast::Sender<()>>,
    /// Overlays de imagem ativos e seus handles de abort (para cancelar timers).
    pub active_overlays: Arc<RwLock<HashMap<String, OverlayActive>>>,
    /// Anúncios de tela ativos e seus handles de abort (para cancelar timers).
    pub active_announcements: Arc<DashMap<String, AbortHandle>>,
    /// Histórico de handouts recentes (últimos 50) para reexibição.
    pub recent_handouts: Arc<RwLock<Vec<RecentHandoutEntry>>>,
    /// Histórico de chat privado por cliente (client_id -> Vec<mensagem>).
    pub whisper_history: Arc<DashMap<String, Vec<PrivateChatMessageDto>>>,
    /// Papel atribuído a cada cliente (client_id -> LiveClientRole).
    pub client_roles: Arc<DashMap<String, LiveClientRole>>,
    /// Ficha atribuída a cada cliente (client_id -> sheet_id).
    pub client_sheets: Arc<DashMap<String, String>>,
    /// Override de movimento por cliente (client_id -> max_movement_override).
    pub client_movement_override: Arc<DashMap<String, f32>>,
    /// Orçamentos de movimento por batalha+combatente (chave: "battle_id:combatant_id").
    pub turn_movement_budgets: Arc<DashMap<String, TurnMovementBudget>>,
}

impl LiveServerState {
    pub fn new() -> Self {
        let (event_tx, _) = broadcast::channel(1024);
        let (shutdown_tx, _) = broadcast::channel(1);
        Self {
            clients: Arc::new(DashMap::new()),
            event_tx,
            ws_senders: Arc::new(DashMap::new()),
            status: Arc::new(RwLock::new(LiveSessionStatus::Offline)),
            config: Arc::new(RwLock::new(None)),
            shutdown_tx: Arc::new(shutdown_tx),
            active_overlays: Arc::new(RwLock::new(HashMap::new())),
            active_announcements: Arc::new(DashMap::new()),
            recent_handouts: Arc::new(RwLock::new(Vec::new())),
            whisper_history: Arc::new(DashMap::new()),
            client_roles: Arc::new(DashMap::new()),
            client_sheets: Arc::new(DashMap::new()),
            client_movement_override: Arc::new(DashMap::new()),
            turn_movement_budgets: Arc::new(DashMap::new()),
        }
    }
}

/// Repositório de Live — gerencia o ciclo de vida do servidor Axum/Tungstenite.
#[derive(Debug, Clone)]
pub struct SqliteLiveRepository {
    state: Arc<tokio::sync::Mutex<Option<LiveServerState>>>,
}

impl SqliteLiveRepository {
    pub fn new() -> Self {
        Self {
            state: Arc::new(tokio::sync::Mutex::new(None)),
        }
    }

    /// Obtém o endereço IPv4 local da máquina na rede LAN.
    fn detect_local_ip() -> Option<String> {
        match local_ip_address::local_ip() {
            Ok(ip) => {
                let ip_str = ip.to_string();
                if ip_str.starts_with("127.") || ip_str.starts_with("::1") {
                    None
                } else {
                    Some(ip_str)
                }
            }
            Err(_) => None,
        }
    }

    /// Gera um código de sessão curto e legível (ex: "DM-8492").
    fn generate_session_code() -> String {
        let mut rng = fastrand::Rng::new();
        let code: u32 = rng.u32(1000..=9999);
        format!("DM-{}", code)
    }

    /// Gera um token criptográfico de sessão (UUIDv7).
    fn generate_session_token() -> String {
        Uuid::now_v7().to_string()
    }

    /// Gera um ID único para overlay (UUIDv7).
    fn generate_overlay_id() -> String {
        Uuid::now_v7().to_string()
    }

    /// Gera um ID único para anúncio de tela (UUIDv7).
    fn generate_announcement_id() -> String {
        Uuid::now_v7().to_string()
    }

    /// Gera um ID único para mensagem privada (UUIDv7).
    fn generate_message_id() -> String {
        Uuid::now_v7().to_string()
    }

    /// Obtém ou cria o estado do servidor Live.
    async fn get_or_create_state(&self) -> LiveServerState {
        let mut guard = self.state.lock().await;
        if guard.is_none() {
            *guard = Some(LiveServerState::new());
        }
        guard.as_ref().unwrap().clone()
    }

    /// Processa um arquivo de imagem local para WebP (máx. 1920x1080) e salva
    /// em `/media/live_handouts/<uuidv7>.webp` para servir via rota `/media/*`.
    async fn process_local_image(
        &self,
        file_path: &str,
        storage_dir: &std::path::Path,
    ) -> Result<String, AppError> {
        let image_bytes = tokio::fs::read(file_path)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler arquivo de imagem: {e}")))?;

        let processor = crate::infrastructure::media::processor::ImageProcessorService::new(
            storage_dir,
        );

        let processed = processor
            .ingest_image(
                &image_bytes,
                crate::infrastructure::media::processor::MediaCategory::Campaigns,
                crate::infrastructure::media::processor::MediaProfile::CampaignCover,
                None,
            )
            .await?;

        let file_name = std::path::Path::new(&processed.file_path)
            .file_name()
            .ok_or_else(|| AppError::Infrastructure("nome de arquivo inválido".to_string()))?;
        let relative_path = format!("live_handouts/{}", file_name.to_string_lossy());

        let live_handouts_dir = storage_dir.join("media").join("live_handouts");
        std::fs::create_dir_all(&live_handouts_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar diretório live_handouts: {e}")))?;

        let dest = live_handouts_dir.join(&file_name);
        if !dest.exists() {
            std::fs::copy(&processed.file_path, &dest)
                .map_err(|e| AppError::Infrastructure(format!("falha ao copiar para live_handouts: {e}")))?;
        }

        Ok(relative_path)
    }

    /// Emite MEDIA_OVERLAY_PUSH para todos os clientes WebSocket conectados.
    fn broadcast_overlay_push(
        state: &LiveServerState,
        overlay_id: &str,
        media_path: &str,
        config: Option<&LiveImageOverlayConfigDto>,
    ) {
        let payload = json!({
            "type": "MEDIA_OVERLAY_PUSH",
            "payload": {
                "overlay_id": overlay_id,
                "media_path": media_path,
                "x": 0.0,
                "y": 0.0,
                "width_px": 0.0,
                "height_px": 0.0,
                "opacity": 1.0,
                "config": config,
            },
        });
        let _ = state.event_tx.send(payload);
    }

    /// Emite MEDIA_OVERLAY_CLEAR para todos os clientes WebSocket conectados.
    fn broadcast_overlay_clear(
        state: &LiveServerState,
        overlay_id: &str,
    ) {
        let payload = json!({
            "type": "MEDIA_OVERLAY_CLEAR",
            "payload": {
                "overlay_id": overlay_id,
                "transition_type": "FADE",
            },
        });
        let _ = state.event_tx.send(payload);
    }

    /// Emite ROLE_AND_SHEET_UPDATED exclusivamente para o canal unicast de um cliente específico.
    fn send_role_and_sheet_updated(
        state: &LiveServerState,
        target_client_id: &str,
        role: &str,
        assigned_sheet_id: Option<&str>,
    ) -> bool {
        let payload = json!({
            "type": "ROLE_AND_SHEET_UPDATED",
            "payload": {
                "role": role,
                "assigned_sheet_id": assigned_sheet_id,
            },
        });

        if let Some(sender) = state.ws_senders.get(target_client_id) {
            let _ = sender.try_send(payload);
            true
        } else {
            false
        }
    }

    /// Emite CHAT_PRIVATE_MESSAGE exclusivamente para o canal unicast de um cliente específico.
    fn send_private_message_to_client(
        state: &LiveServerState,
        target_client_id: &str,
        message_id: &str,
        sender: &str,
        message: &str,
    ) -> bool {
        let payload = json!({
            "type": "CHAT_PRIVATE_MESSAGE",
            "payload": {
                "message_id": message_id,
                "sender": sender,
                "message": message,
                "timestamp": Utc::now().to_rfc3339(),
            },
        });

        if let Some(sender) = state.ws_senders.get(target_client_id) {
            let _ = sender.try_send(payload);
            true
        } else {
            false
        }
    }

    /// Emite MOVE_REJECTED exclusivamente para o cliente solicitante.
    fn send_move_rejected(
        state: &LiveServerState,
        target_client_id: &str,
        reason: &str,
        remaining_movement: f32,
    ) -> bool {
        let payload = json!({
            "type": "MOVE_REJECTED",
            "payload": {
                "reason": reason,
                "remaining_movement": remaining_movement,
            },
        });

        if let Some(sender) = state.ws_senders.get(target_client_id) {
            let _ = sender.try_send(payload);
            true
        } else {
            false
        }
    }

    /// Emite BROADCAST_BANNER para todos os clientes conectados (canal broadcast global).
    fn broadcast_screen_announcement(
        state: &LiveServerState,
        announcement_id: &str,
        text: &str,
        banner_style: &str,
        duration_ms: u32,
    ) {
        let payload = json!({
            "type": "BROADCAST_BANNER",
            "payload": {
                "banner_id": announcement_id,
                "text": text,
                "color_hex": Self::banner_style_color(banner_style),
                "duration_ms": duration_ms,
            },
        });
        let _ = state.event_tx.send(payload);
    }

    /// Emite TOKEN_MOVED para todos os clientes conectados (canal broadcast global).
    fn broadcast_token_moved(
        state: &LiveServerState,
        battle_id: &str,
        combatant_id: &str,
        grid_x: i32,
        grid_y: i32,
        movement_used: f32,
        movement_remaining: f32,
    ) {
        let payload = json!({
            "type": "BATTLE_DELTA_UPDATE",
            "payload": {
                "battle_id": battle_id,
                "event_type": "TOKEN_MOVED",
                "timestamp": Utc::now().to_rfc3339(),
                "data": {
                    "combatant_id": combatant_id,
                    "grid_x": grid_x,
                    "grid_y": grid_y,
                    "movement_used": movement_used,
                    "movement_remaining": movement_remaining,
                },
            },
        });
        let _ = state.event_tx.send(payload);
    }

    /// Retorna a cor hexadecimal associada ao estilo do letreiro.
    fn banner_style_color(style: &str) -> &'static str {
        match style {
            "ARCANE_SCROLL" => "#d4af37",   // dourado pergaminho
            "COMBAT_ALERT" => "#dc2626",    // carmesim alerta de combate
            "NARRATIVE_QUOTE" => "#7c3aed", // violeta citação narrativa
            "SYSTEM_NOTICE" => "#06b6d4",   // ciano aviso do sistema
            _ => "#d4af37",
        }
    }

    /// Adiciona uma mensagem ao histórico privado de um cliente (máximo 100 por cliente).
    async fn add_whisper_history(
        state: &LiveServerState,
        client_id: String,
        dto: PrivateChatMessageDto,
    ) {
        let mut guard = state.whisper_history.entry(client_id.clone()).or_default();
        guard.push(dto);
        if guard.len() > 100 {
            guard.remove(0);
        }
    }

    /// Adiciona um handout ao histórico recente (máximo 50 entradas).
    async fn add_recent_handout(
        state: &LiveServerState,
        overlay_id: String,
        media_path: String,
        title_caption: Option<String>,
    ) {
        let entry = RecentHandoutEntry {
            overlay_id,
            media_path,
            title_caption,
            sent_at: Utc::now().to_rfc3339(),
        };
        let mut guard = state.recent_handouts.write().await;
        guard.push(entry);
        if guard.len() > 50 {
            guard.remove(0);
        }
    }

    /// Inicializa ou reseta o orçamento de movimento de um combatente no turno atual.
    fn reset_turn_movement_budget(
        state: &LiveServerState,
        battle_id: &str,
        combatant_id: &str,
        max_movement_per_turn: f32,
    ) {
        let key = format!("{}:{}", battle_id, combatant_id);
        state.turn_movement_budgets.insert(
            key,
            TurnMovementBudget {
                battle_id: battle_id.to_string(),
                combatant_id: combatant_id.to_string(),
                movement_used_in_turn: 0.0,
                max_movement_per_turn,
            },
        );
    }

    /// Consome movimento do orçamento de um combatente. Retorna (sucesso, movimento_restante).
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
                (false, budget.max_movement_per_turn - budget.movement_used_in_turn)
            }
        } else {
            // Sem orçamento inicializado: permite movimento livre (fallback).
            (true, 0.0)
        }
    }
}

#[async_trait]
impl crate::domain::live::repository::LiveRepository for SqliteLiveRepository {
    async fn start_live_session(
        &self,
        input: crate::domain::live::StartLiveSessionCommand,
    ) -> Result<crate::domain::live::StartLiveSessionResponse, AppError> {
        let mut guard = self.state.lock().await;

        if let Some(ref state) = *guard {
            let status = state.status.read().await;
            if *status == LiveSessionStatus::Live {
                let config = state.config.read().await;
                return Ok(crate::domain::live::StartLiveSessionResponse {
                    success: false,
                    status: status.as_str().to_string(),
                    session_code: config.as_ref().and_then(|c| Some(c.session_code.clone())),
                    session_token: config.as_ref().and_then(|c| Some(c.session_token.clone())),
                    local_url: config.as_ref().and_then(|c| {
                        c.local_ip.as_ref().map(|ip| format!("http://{}:{}", ip, c.port))
                    }),
                    lan_url: config.as_ref().and_then(|c| {
                        c.local_ip.as_ref().map(|ip| format!("http://{}:{}", ip, c.port))
                    }),
                    public_url: config.as_ref().and_then(|c| c.public_url.clone()),
                    error_message: Some("sessão Live já está ativa".to_string()),
                });
            }
        }

        let local_ip = Self::detect_local_ip();
        let session_code = Self::generate_session_code();
        let session_token = Self::generate_session_token();
        let port = input.port;

        let state = LiveServerState::new();
        {
            *state.status.write().await = LiveSessionStatus::Starting;
        }
        {
            *state.config.write().await = Some(LiveServerConfig {
                port,
                enable_public_tunnel: input.enable_public_tunnel,
                session_code: session_code.clone(),
                session_token: session_token.clone(),
                local_ip: local_ip.clone(),
                public_url: None,
            });
        }

        let state_clone = state.clone();
        let campaign_id = input.campaign_id.clone();

        tokio::spawn(async move {
            if let Err(e) =
                crate::infrastructure::live_server::server::run_axum_server(
                    state_clone,
                    campaign_id,
                    port,
                    input.enable_public_tunnel,
                )
                .await
            {
                tracing::error!(error = %e, "erro no servidor Live");
                let _ = state_clone
                    .status
                    .write()
                    .await
                    .insert(LiveSessionStatus::Error);
            }
        });

        tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;

        let status = guard.status.read().await.clone();
        let config = guard.config.read().await.clone();

        *guard = Some(state);

        Ok(crate::domain::live::StartLiveSessionResponse {
            success: true,
            status: status.as_str().to_string(),
            session_code: config.as_ref().map(|c| c.session_code.clone()),
            session_token: config.as_ref().map(|c| c.session_token.clone()),
            local_url: config.as_ref().and_then(|c| {
                c.local_ip
                    .as_ref()
                    .map(|ip| format!("http://{}:{}", ip, c.port))
            }),
            lan_url: config.as_ref().and_then(|c| {
                c.local_ip
                    .as_ref()
                    .map(|ip| format!("http://{}:{}", ip, c.port))
            }),
            public_url: config.as_ref().and_then(|c| c.public_url.clone()),
            error_message: None,
        })
    }

    async fn stop_live_session(
        &self,
        _input: crate::domain::live::StopLiveSessionCommand,
    ) -> Result<crate::domain::live::StopLiveSessionResponse, AppError> {
        let mut guard = self.state.lock().await;

        if let Some(state) = guard.take() {
            let _ = state.shutdown_tx.send(());
            *state.status.write().await = LiveSessionStatus::Offline;
            state.clients.clear();
            state.ws_senders.clear();
            state.whisper_history.clear();
            state.client_roles.clear();
            state.client_sheets.clear();
            state.client_movement_override.clear();
            state.turn_movement_budgets.clear();
        }

        Ok(crate::domain::live::StopLiveSessionResponse { success: true })
    }

    async fn get_live_session_status(
        &self,
        _input: crate::domain::live::GetLiveSessionStatusCommand,
    ) -> Result<crate::domain::live::GetLiveSessionStatusResponse, AppError> {
        let guard = self.state.lock().await;

        let (status, config, clients) = match &*guard {
            Some(state) => {
                let status = state.status.read().await.clone();
                let config = state.config.read().await.clone();
                let clients: Vec<LiveClient> =
                    state.clients.iter().map(|entry| entry.clone()).collect();
                (status, config, clients)
            }
            None => (
                LiveSessionStatus::Offline,
                None,
                Vec::new(),
            ),
        };

        let local_ip = config.as_ref().and_then(|c| c.local_ip.clone());
        let port = config.as_ref().map(|c| c.port).unwrap_or(0);

        let local_url = local_ip.as_ref().map(|ip| format!("http://{}:{}", ip, port));
        let lan_url = local_url.clone();

        Ok(crate::domain::live::GetLiveSessionStatusResponse {
            status: crate::domain::live::LiveSessionStatusDto {
                status: status.as_str().to_string(),
                local_url,
                lan_url,
                public_url: config.as_ref().and_then(|c| c.public_url.clone()),
                session_code: config.as_ref().map(|c| c.session_code.clone()),
                session_token: config.as_ref().map(|c| c.session_token.clone()),
                clients,
                error_message: match status {
                    LiveSessionStatus::Error => Some("erro no servidor Live".to_string()),
                    _ => None,
                },
            },
        })
    }

    async fn kick_live_client(
        &self,
        input: crate::domain::live::KickLiveClientCommand,
    ) -> Result<crate::domain::live::KickLiveClientResponse, AppError> {
        let guard = self.state.lock().await;

        if let Some(state) = &*guard {
            state.clients.remove(&input.client_id);
            state.ws_senders.remove(&input.client_id);
            state.client_roles.remove(&input.client_id);
            state.client_sheets.remove(&input.client_id);
            state.client_movement_override.remove(&input.client_id);
            let _ = state.event_tx.send(json!({
                "event_type": "client_kicked",
                "client_id": input.client_id,
                "timestamp": Utc::now().to_rfc3339(),
            }));
        }

        Ok(crate::domain::live::KickLiveClientResponse { success: true })
    }

    async fn push_live_image_overlay(
        &self,
        input: crate::domain::live::PushLiveImageOverlayCommand,
    ) -> Result<crate::domain::live::PushLiveImageOverlayResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let storage = crate::infrastructure::storage::StorageManager::new()
            .map_err(|e| AppError::Infrastructure(format!("falha ao inicializar StorageManager: {e}")))?;
        let storage_dir = storage.app_data_dir.clone();

        let media_path = if let Some(file_path) = &input.file_path {
            Self::process_local_image(self, file_path, &storage_dir).await?
        } else if let Some(mp) = &input.media_path {
            mp.clone()
        } else {
            return Err(AppError::Infrastructure(
                "file_path ou media_path é obrigatório".to_string(),
            ));
        };

        let overlay_id = input.overlay_id.unwrap_or_else(Self::generate_overlay_id);
        let config = input.config.clone();

        {
            let mut overlays = state.active_overlays.write().await;
            if let Some(prev) = overlays.remove(&overlay_id) {
                prev.abort_handle.abort();
            }
        }

        Self::broadcast_overlay_push(&state, &overlay_id, &media_path, config.as_ref());

        let title_caption = config.as_ref().and_then(|c| c.title_caption.clone());
        Self::add_recent_handout(&state, overlay_id.clone(), media_path.clone(), title_caption).await;

        if let Some(ref cfg) = config {
            if cfg.display_mode == crate::infrastructure::live_server::protocol::LiveImageDisplayMode::Timed {
                if let Some(duration_secs) = cfg.duration_seconds {
                    let state_for_timer = state.clone();
                    let overlay_id_for_timer = overlay_id.clone();
                    let duration = std::time::Duration::from_secs(duration_secs as u64);

                    let abort_handle = tokio::spawn(async move {
                        tokio::time::sleep(duration).await;
                        let still_active = {
                            let overlays = state_for_timer.active_overlays.read().await;
                            overlays.contains_key(&overlay_id_for_timer)
                        };
                        if still_active {
                            Self::broadcast_overlay_clear(&state_for_timer, &overlay_id_for_timer);
                            let mut overlays = state_for_timer.active_overlays.write().await;
                            overlays.remove(&overlay_id_for_timer);
                        }
                    }).abort_handle();

                    state.active_overlays.write().await.insert(
                        overlay_id.clone(),
                        OverlayActive { abort_handle },
                    );
                }
            }
        }

        Ok(crate::domain::live::PushLiveImageOverlayResponse {
            success: true,
            overlay_id,
            media_path,
            message: "Overlay projetado com sucesso".to_string(),
        })
    }

    async fn clear_live_image_overlay(
        &self,
        input: crate::domain::live::ClearLiveImageOverlayCommand,
    ) -> Result<crate::domain::live::ClearLiveImageOverlayResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let overlay_id = input.overlay_id.unwrap_or_default();

        {
            let mut overlays = state.active_overlays.write().await;
            if let Some(prev) = overlays.remove(&overlay_id) {
                prev.abort_handle.abort();
            }
        }

        Self::broadcast_overlay_clear(&state, &overlay_id);

        Ok(crate::domain::live::ClearLiveImageOverlayResponse {
            success: true,
            overlay_id,
            message: "Overlay removido da tela".to_string(),
        })
    }

    async fn list_recent_handouts(
        &self,
        input: crate::domain::live::ListRecentHandoutsCommand,
    ) -> Result<crate::domain::live::ListRecentHandoutsResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Ok(crate::domain::live::ListRecentHandoutsResponse {
                    handouts: Vec::new(),
                });
            }
        };
        drop(guard);

        let handouts = state.recent_handouts.read().await.clone();
        let limit = input.limit.unwrap_or(50) as usize;
        let handouts: Vec<RecentHandoutEntry> = handouts
            .into_iter()
            .rev()
            .take(limit)
            .collect();

        Ok(crate::domain::live::ListRecentHandoutsResponse {
            handouts,
        })
    }

    async fn send_private_whisper(
        &self,
        input: crate::domain::live::SendPrivateWhisperCommand,
    ) -> Result<crate::domain::live::SendPrivateWhisperResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let message_id = Self::generate_message_id();
        let sender = input.sender_alias.as_deref().unwrap_or("Narrador").to_string();
        let target = &input.target_client_id;

        // Roteamento unicast estrito: envia apenas pelo canal mpsc do cliente alvo.
        let delivered = Self::send_private_message_to_client(
            &state,
            target,
            &message_id,
            &sender,
            &input.message_text,
        );

        if !delivered {
            return Err(AppError::Infrastructure(
                "cliente destino não está conectado".to_string(),
            ));
        }

        // Registra no histórico privado do cliente destino (mensagem do narrador).
        let narr_msg = PrivateChatMessageDto {
            id: message_id.clone(),
            sender: sender.clone(),
            message: input.message_text.clone(),
            timestamp: Utc::now().to_rfc3339(),
            is_from_narrator: true,
        };
        Self::add_whisper_history(&state, target.clone(), narr_msg).await;

        Ok(crate::domain::live::SendPrivateWhisperResponse {
            success: true,
            target_client_id: target.clone(),
            message_id,
            message: "Sussurro entregue ao cliente".to_string(),
        })
    }

    async fn broadcast_live_screen_announcement(
        &self,
        input: crate::domain::live::BroadcastLiveScreenAnnouncementCommand,
    ) -> Result<crate::domain::live::BroadcastLiveScreenAnnouncementResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let announcement_id = Self::generate_announcement_id();
        let banner_style = input.banner_style.as_str();
        let duration_ms = input.duration_seconds.map(|s| s * 1000).unwrap_or(0);

        // Se já existe um anúncio ativo com mesmo ID, cancela o timer anterior.
        if let Some(prev) = state.active_announcements.remove(&announcement_id) {
            prev.abort();
        }

        // Emite BROADCAST_BANNER para todos os clientes conectados.
        Self::broadcast_screen_announcement(
            &state,
            &announcement_id,
            &input.message_text,
            banner_style,
            duration_ms,
        );

        // Se duração configurada, agenda auto-clear após o tempo.
        if let Some(duration_secs) = input.duration_seconds {
            let state_for_timer = state.clone();
            let announcement_id_for_timer = announcement_id.clone();
            let duration = std::time::Duration::from_secs(duration_secs as u64);

            let abort_handle = tokio::spawn(async move {
                tokio::time::sleep(duration).await;
                let still_active = {
                    let announcements = state_for_timer.active_announcements.read();
                    announcements.contains_key(&announcement_id_for_timer)
                };
                if still_active {
                    // Emite BROADCAST_BANNER com duração 0 para limpar.
                    Self::broadcast_screen_announcement(
                        &state_for_timer,
                        &announcement_id_for_timer,
                        &input.message_text,
                        banner_style,
                        0,
                    );
                    state_for_timer.active_announcements.remove(&announcement_id_for_timer);
                }
            }).abort_handle();

            state.active_announcements.insert(
                announcement_id.clone(),
                abort_handle,
            );
        }

        Ok(crate::domain::live::BroadcastLiveScreenAnnouncementResponse {
            success: true,
            announcement_id,
            message: "Anúncio transmitido para todos os clientes".to_string(),
        })
    }

    async fn clear_live_screen_announcement(
        &self,
        input: crate::domain::live::ClearLiveScreenAnnouncementCommand,
    ) -> Result<crate::domain::live::ClearLiveScreenAnnouncementResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let announcement_id = input.announcement_id.unwrap_or_default();

        // Cancela timer se existir.
        if let Some(prev) = state.active_announcements.remove(&announcement_id) {
            prev.abort();
        }

        // Emite BROADCAST_BANNER com duração 0 para limpar o banner em todos os clientes.
        Self::broadcast_screen_announcement(
            &state,
            &announcement_id,
            "",
            "SYSTEM_NOTICE",
            0,
        );

        Ok(crate::domain::live::ClearLiveScreenAnnouncementResponse {
            success: true,
            announcement_id,
            message: "Anúncio removido da tela".to_string(),
        })
    }

    async fn list_connected_clients(
        &self,
        _input: crate::domain::live::ListConnectedClientsCommand,
    ) -> Result<crate::domain::live::ListConnectedClientsResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Ok(crate::domain::live::ListConnectedClientsResponse {
                    clients: Vec::new(),
                });
            }
        };
        drop(guard);

        let clients: Vec<crate::domain::live::ConnectedClientInfo> = state
            .clients
            .iter()
            .map(|entry| {
                let c = entry.value();
                let role_str = match c.role {
                    crate::domain::live::LiveClientRole::Spectator => "SPECTATOR".to_string(),
                    crate::domain::live::LiveClientRole::PlayerOwner => "PLAYER_OWNER".to_string(),
                };
                crate::domain::live::ConnectedClientInfo {
                    client_id: c.id.clone(),
                    display_name: c.display_name.clone(),
                    is_authenticated: c.authenticated,
                    role: role_str,
                    assigned_sheet_id: c.assigned_sheet_id.clone(),
                }
            })
            .collect();

        Ok(crate::domain::live::ListConnectedClientsResponse { clients })
    }

    async fn get_private_chat_history(
        &self,
        input: crate::domain::live::GetPrivateChatHistoryCommand,
    ) -> Result<crate::domain::live::GetPrivateChatHistoryResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Ok(crate::domain::live::GetPrivateChatHistoryResponse {
                    client_id: input.client_id,
                    messages: Vec::new(),
                });
            }
        };
        drop(guard);

        let messages = state
            .whisper_history
            .get(&input.client_id)
            .map(|entry| entry.clone())
            .unwrap_or_default();

        Ok(crate::domain::live::GetPrivateChatHistoryResponse {
            client_id: input.client_id,
            messages,
        })
    }

    async fn assign_live_client_role(
        &self,
        input: crate::domain::live::AssignLiveClientRoleCommand,
    ) -> Result<crate::domain::live::AssignLiveClientRoleResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        let role = match input.role.as_str() {
            "PLAYER_OWNER" => LiveClientRole::PlayerOwner,
            _ => LiveClientRole::Spectator,
        };

        // Verifica exclusividade opcional: se PLAYER_OWNER, avisa se outra ficha já está atribuída
        // a outro cliente (opcional; aqui apenas registra, não bloqueia).
        if role == LiveClientRole::PlayerOwner {
            if let Some(sheet_id) = &input.assigned_sheet_id {
                // Verifica se outro cliente já possui esta ficha atribuída.
                for entry in state.client_sheets.iter() {
                    if *entry.value() == *sheet_id && entry.key() != &input.client_id {
                        // Aviso não-bloqueante: ficha já atribuída a outro cliente.
                        tracing::warn!(
                            client_id = %input.client_id,
                            sheet_id = %sheet_id,
                            "ficha já atribuída a outro cliente"
                        );
                    }
                }
            }
        }

        // Atualiza o papel do cliente.
        state.client_roles.insert(input.client_id.clone(), role);

        if let Some(sheet_id) = &input.assigned_sheet_id {
            state.client_sheets.insert(input.client_id.clone(), sheet_id.clone());
        } else {
            state.client_sheets.remove(&input.client_id);
        }

        if let Some(override_val) = input.max_movement_override {
            state.client_movement_override.insert(input.client_id.clone(), override_val);
        } else {
            state.client_movement_override.remove(&input.client_id);
        }

        // Atualiza o registro do cliente no DashMap de clients.
        if let Some(mut client) = state.clients.get(&input.client_id).cloned() {
            client.role = role;
            client.assigned_sheet_id = input.assigned_sheet_id.clone();
            client.max_movement_override = input.max_movement_override;
            state.clients.insert(input.client_id.clone(), client);
        }

        // Envia ROLE_AND_SHEET_UPDATED via canal unicast para o cliente.
        let delivered = Self::send_role_and_sheet_updated(
            &state,
            &input.client_id,
            &input.role,
            input.assigned_sheet_id.as_deref(),
        );

        if !delivered {
            return Err(AppError::Infrastructure(
                "cliente não está conectado via WebSocket".to_string(),
            ));
        }

        Ok(crate::domain::live::AssignLiveClientRoleResponse {
            success: true,
            client_id: input.client_id,
            role: input.role,
            message: "Papel e ficha atribuídos com sucesso".to_string(),
        })
    }

    async fn reset_combatant_turn_movement(
        &self,
        input: crate::domain::live::ResetCombatantTurnMovementCommand,
    ) -> Result<crate::domain::live::ResetCombatantTurnMovementResponse, AppError> {
        let guard = self.state.lock().await;
        let state = match &*guard {
            Some(s) => s.clone(),
            None => {
                return Err(AppError::Infrastructure(
                    "servidor Live não está ativo".to_string(),
                ));
            }
        };
        drop(guard);

        // Reseta o orçamento de movimento (usa o override do cliente se disponível, senão default 9.0).
        // Como não conhecemos o cliente aqui, usamos um valor padrão de 9.0 unidades.
        // O narrador pode ajustar via override por cliente se necessário.
        let max_movement = 9.0;
        Self::reset_turn_movement_budget(
            &state,
            &input.battle_id,
            &input.combatant_id,
            max_movement,
        );

        Ok(crate::domain::live::ResetCombatantTurnMovementResponse {
            success: true,
            combatant_id: input.combatant_id,
            message: "Orçamento de movimento resetado com sucesso".to_string(),
        })
    }
}

/// Registra um cliente conectado no estado do servidor.
pub fn register_live_client(
    state: &LiveServerState,
    display_name: String,
    ip_address: String,
) -> String {
    let client_id = Uuid::now_v7().to_string();
    let client = LiveClient {
        id: client_id.clone(),
        display_name,
        ip_address,
        connected_at: Utc::now().to_rfc3339(),
        last_heartbeat: None,
        authenticated: true,
        role: LiveClientRole::Spectator,
        assigned_sheet_id: None,
        max_movement_override: None,
    };
    state.clients.insert(client_id.clone(), client);
    // Inicializa papel como espectador por padrão.
    state.client_roles.insert(client_id.clone(), LiveClientRole::Spectator);
    client_id
}

/// Registra o sender de WebSocket de um cliente para roteamento unicast privado.
pub fn register_ws_sender(
    state: &LiveServerState,
    client_id: String,
    sender: mpsc::Sender<serde_json::Value>,
) {
    state.ws_senders.insert(client_id, sender);
}

/// Remove o sender de WebSocket de um cliente ao desconectar.
pub fn unregister_ws_sender(state: &LiveServerState, client_id: &str) {
    state.ws_senders.remove(client_id);
}

/// Remove um cliente conectado do estado do servidor.
pub fn unregister_live_client(state: &LiveServerState, client_id: &str) {
    state.clients.remove(client_id);
    state.ws_senders.remove(client_id);
    state.whisper_history.remove(client_id);
    state.client_roles.remove(client_id);
    state.client_sheets.remove(client_id);
    state.client_movement_override.remove(client_id);
}

/// Envia um evento para todos os clientes conectados via broadcast (recebendo LiveServerState).
pub fn broadcast_live_event(
    state: &LiveServerState,
    event_type: &str,
    payload: serde_json::Value,
) {
    let _ = state.event_tx.send(json!({
        "event_type": event_type,
        "timestamp": Utc::now().to_rfc3339(),
        "payload": payload,
    }));
}

/// Envia um evento para todos os clientes conectados via broadcast (recebendo DashMap diretamente).
pub fn broadcast_live_event_to_map(
    clients: &DashMap<String, LiveClient>,
    event_tx: &broadcast::Sender<serde_json::Value>,
    event_type: &str,
    payload: serde_json::Value,
) {
    let _ = event_tx.send(json!({
        "event_type": event_type,
        "timestamp": Utc::now().to_rfc3339(),
        "payload": payload,
    }));
}
