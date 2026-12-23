// ============================================================================
// DungeonMaster — Comandos IPC de Live (Passo 32/50 + 36/50 + 37/50)
// Comandos para iniciar, parar e monitorar o servidor HTTP/WebSocket embutido
// do Modo Live / VTT remoto, incluindo projeção de overlays de imagem e
// mensageria privada/broadcast.
// ============================================================================

use crate::app_state::AppState;
use crate::application::live::dto::{
    AssignLiveClientRoleCommand, AssignLiveClientRoleResponse,
    BroadcastLiveScreenAnnouncementCommand, BroadcastLiveScreenAnnouncementResponse,
    ClearLiveImageOverlayCommand, ClearLiveImageOverlayResponse,
    ClearLiveScreenAnnouncementCommand, ClearLiveScreenAnnouncementResponse,
    GetLiveSessionStatusCommand, GetLiveSessionStatusResponse,
    GetPrivateChatHistoryCommand, GetPrivateChatHistoryResponse,
    KickLiveClientCommand, KickLiveClientResponse,
    ListConnectedClientsCommand, ListConnectedClientsResponse,
    ListRecentHandoutsCommand, ListRecentHandoutsResponse,
    PushLiveImageOverlayCommand, PushLiveImageOverlayResponse,
    ResetCombatantTurnMovementCommand, ResetCombatantTurnMovementResponse,
    SendPrivateWhisperCommand, SendPrivateWhisperResponse,
    StartLiveSessionCommand, StartLiveSessionResponse,
    StopLiveSessionCommand, StopLiveSessionResponse,
};
use crate::application::live::use_cases::{
    AssignLiveClientRoleUseCase, BroadcastLiveScreenAnnouncementUseCase,
    ClearLiveImageOverlayUseCase, ClearLiveScreenAnnouncementUseCase,
    GetLiveSessionStatusUseCase, GetPrivateChatHistoryUseCase, KickLiveClientUseCase,
    ListConnectedClientsUseCase, ListRecentHandoutsUseCase,
    PushLiveImageOverlayUseCase, ResetCombatantTurnMovementUseCase,
    SendPrivateWhisperUseCase, StartLiveSessionUseCase, StopLiveSessionUseCase,
};
use crate::error::AppError;
use crate::infrastructure::database::live_repository::SqliteLiveRepository;
use tauri::Manager;

/// Comando IPC: inicia a sessão Live.
/// Cria o servidor Axum na porta especificada, gera código de sessão e token.
#[tauri::command]
pub async fn start_live_session(
    state: tauri::AppHandle,
    input: StartLiveSessionCommand,
) -> Result<StartLiveSessionResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = StartLiveSessionUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: encerra a sessão Live.
/// Desconecta todos os WebSockets e libera a porta TCP.
#[tauri::command]
pub async fn stop_live_session(
    state: tauri::AppHandle,
    _input: StopLiveSessionCommand,
) -> Result<StopLiveSessionResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = StopLiveSessionUseCase::new(repo);
    use_case.execute(StopLiveSessionCommand {}).await
}

/// Comando IPC: obtém o status da sessão Live.
#[tauri::command]
pub async fn get_live_session_status(
    state: tauri::AppHandle,
    _input: GetLiveSessionStatusCommand,
) -> Result<GetLiveSessionStatusResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = GetLiveSessionStatusUseCase::new(repo);
    use_case.execute(GetLiveSessionStatusCommand {}).await
}

/// Comando IPC: desconecta um cliente Live específico.
#[tauri::command]
pub async fn kick_live_client(
    state: tauri::AppHandle,
    input: KickLiveClientCommand,
) -> Result<KickLiveClientResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = KickLiveClientUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: projeta uma imagem overlay ao vivo para todos os clientes WebSocket.
/// Aceita arquivo local (processado para WebP) ou mídia existente na campanha.
#[tauri::command]
pub async fn push_live_image_overlay(
    state: tauri::AppHandle,
    input: PushLiveImageOverlayCommand,
) -> Result<PushLiveImageOverlayResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = PushLiveImageOverlayUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para janelas locais (espectador) sincronizarem o overlay.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:media_overlay_push", serde_json::json!({
            "overlay_id": response.overlay_id,
            "media_path": response.media_path,
        }));
    }

    result
}

/// Comando IPC: limpa imediatamente o overlay de imagem ativo.
#[tauri::command]
pub async fn clear_live_image_overlay(
    state: tauri::AppHandle,
    input: ClearLiveImageOverlayCommand,
) -> Result<ClearLiveImageOverlayResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = ClearLiveImageOverlayUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para janelas locais (espectador) limparem o overlay.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:media_overlay_clear", serde_json::json!({
            "overlay_id": response.overlay_id,
        }));
    }

    result
}

/// Comando IPC: lista handouts recentes enviados na sessão da campanha.
#[tauri::command]
pub async fn list_recent_handouts(
    state: tauri::AppHandle,
    input: ListRecentHandoutsCommand,
) -> Result<ListRecentHandoutsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = ListRecentHandoutsUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: envia um sussurro privado (chat 1-para-1) para um cliente específico.
/// O envelope CHAT_PRIVATE_MESSAGE é entregue exclusivamente pelo canal unicast do cliente alvo.
#[tauri::command]
pub async fn send_private_whisper_to_client(
    state: tauri::AppHandle,
    input: SendPrivateWhisperCommand,
) -> Result<SendPrivateWhisperResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = SendPrivateWhisperUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para notificar o narrador de que um sussurro foi enviado.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:whisper_sent", serde_json::json!({
            "target_client_id": response.target_client_id,
            "message_id": response.message_id,
        }));
    }

    result
}

/// Comando IPC: transmite um anúncio visual na tela para todos os clientes conectados.
/// Envia o envelope BROADCAST_BANNER para a Janela do Espectador e todos os navegadores da Live.
#[tauri::command]
pub async fn broadcast_live_screen_announcement(
    state: tauri::AppHandle,
    input: BroadcastLiveScreenAnnouncementCommand,
) -> Result<BroadcastLiveScreenAnnouncementResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = BroadcastLiveScreenAnnouncementUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para janelas locais (espectador) renderizarem o banner.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:screen_announcement", serde_json::json!({
            "announcement_id": response.announcement_id,
        }));
    }

    result
}

/// Comando IPC: remove imediatamente um anúncio de tela ativo.
#[tauri::command]
pub async fn clear_live_screen_announcement(
    state: tauri::AppHandle,
    input: ClearLiveScreenAnnouncementCommand,
) -> Result<ClearLiveScreenAnnouncementResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = ClearLiveScreenAnnouncementUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para janelas locais (espectador) limparem o banner.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:screen_announcement_clear", serde_json::json!({
            "announcement_id": response.announcement_id,
        }));
    }

    result
}

/// Comando IPC: lista clientes conectados na sessão Live ativa.
#[tauri::command]
pub async fn list_connected_clients(
    state: tauri::AppHandle,
    _input: ListConnectedClientsCommand,
) -> Result<ListConnectedClientsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = ListConnectedClientsUseCase::new(repo);
    use_case.execute(ListConnectedClientsCommand {}).await
}

/// Comando IPC: obtém o histórico de chat privado com um cliente específico.
#[tauri::command]
pub async fn get_private_chat_history(
    state: tauri::AppHandle,
    input: GetPrivateChatHistoryCommand,
) -> Result<GetPrivateChatHistoryResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = GetPrivateChatHistoryUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atribui papel e ficha a um cliente Live.
/// Envia ROLE_AND_SHEET_UPDATED via canal unicast para o cliente.
#[tauri::command]
pub async fn assign_live_client_role(
    state: tauri::AppHandle,
    input: AssignLiveClientRoleCommand,
) -> Result<AssignLiveClientRoleResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = AssignLiveClientRoleUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para notificar o narrador da atribuição de papel.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:role_assigned", serde_json::json!({
            "client_id": response.client_id,
            "role": response.role,
        }));
    }

    result
}

/// Comando IPC: reseta o orçamento de movimento de um combatente no turno.
#[tauri::command]
pub async fn reset_combatant_turn_movement(
    state: tauri::AppHandle,
    input: ResetCombatantTurnMovementCommand,
) -> Result<ResetCombatantTurnMovementResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = SqliteLiveRepository::new();
    let use_case = ResetCombatantTurnMovementUseCase::new(repo);
    let result = use_case.execute(input).await;

    // Emite evento Tauri para notificar o narrador do reset de movimento.
    if let Ok(ref response) = result {
        let _ = state.trigger("live:movement_reset", serde_json::json!({
            "battle_id": input.battle_id,
            "combatant_id": response.combatant_id,
        }));
    }

    result
}

// Re-exporta os tipos de resposta para uso em main.rs.
pub use crate::application::live::dto::{
    AssignLiveClientRoleResponse, BroadcastLiveScreenAnnouncementResponse,
    ClearLiveImageOverlayResponse, ClearLiveScreenAnnouncementResponse,
    GetLiveSessionStatusResponse, GetPrivateChatHistoryResponse, KickLiveClientResponse,
    ListConnectedClientsResponse, ListRecentHandoutsResponse,
    PushLiveImageOverlayResponse, ResetCombatantTurnMovementResponse,
    SendPrivateWhisperResponse, StartLiveSessionResponse, StopLiveSessionResponse,
};
