// ============================================================================
// DungeonMaster — Trait de Repositório de Live (Passo 32/50)
// Contrato agnóstico de framework para o servidor HTTP/WebSocket embutido
// e gerenciamento de sessões de transmissão remota (Modo Live / VTT).
// ============================================================================

use crate::domain::live::{
    AssignLiveClientRoleCommand, AssignLiveClientRoleResponse,
    BroadcastLiveScreenAnnouncementCommand, BroadcastLiveScreenAnnouncementResponse,
    ClearLiveImageOverlayCommand, ClearLiveImageOverlayResponse,
    ClearLiveScreenAnnouncementCommand, ClearLiveScreenAnnouncementResponse,
    GetLiveSessionStatusCommand, GetLiveSessionStatusResponse,
    GetPrivateChatHistoryCommand, GetPrivateChatHistoryResponse,
    KickLiveClientCommand, KickLiveClientResponse,
    ListConnectedClientsCommand, ListConnectedClientsResponse,
    ListRecentHandoutsCommand, ListRecentHandoutsResponse,
    LiveSession, LiveSessionStatusDto, PushLiveImageOverlayCommand,
    PushLiveImageOverlayResponse, ResetCombatantTurnMovementCommand,
    ResetCombatantTurnMovementResponse, SendPrivateWhisperCommand, SendPrivateWhisperResponse,
    StartLiveSessionCommand, StartLiveSessionResponse,
    StopLiveSessionCommand, StopLiveSessionResponse,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato para controle do servidor Live (iniciar, parar, status, clientes, overlays, mensagens, papéis).
#[async_trait]
pub trait LiveRepository: Send + Sync {
    /// Inicia o servidor HTTP/WebSocket embutido na porta especificada.
    /// Gera código de sessão e token de criptografia.
    async fn start_live_session(
        &self,
        input: StartLiveSessionCommand,
    ) -> Result<StartLiveSessionResponse, AppError>;

    /// Encerra o servidor Live, desconecta todos os WebSockets e libera a porta.
    async fn stop_live_session(
        &self,
        input: StopLiveSessionCommand,
    ) -> Result<StopLiveSessionResponse, AppError>;

    /// Retorna o status atual da sessão Live (online/offline, links, clientes).
    async fn get_live_session_status(
        &self,
        _input: GetLiveSessionStatusCommand,
    ) -> Result<GetLiveSessionStatusResponse, AppError>;

    /// Desconecta imediatamente um cliente específico pelo ID.
    async fn kick_live_client(
        &self,
        input: KickLiveClientCommand,
    ) -> Result<KickLiveClientResponse, AppError>;

    /// Projeta uma imagem overlay ao vivo para todos os clientes WebSocket conectados.
    /// Se file_path for fornecido, processa e otimiza para WebP antes de servir.
    async fn push_live_image_overlay(
        &self,
        input: PushLiveImageOverlayCommand,
    ) -> Result<PushLiveImageOverlayResponse, AppError>;

    /// Limpa imediatamente o overlay de imagem ativo (ou específico por overlay_id).
    async fn clear_live_image_overlay(
        &self,
        input: ClearLiveImageOverlayCommand,
    ) -> Result<ClearLiveImageOverlayResponse, AppError>;

    /// Retorna o histórico de handouts recentes enviados na sessão da campanha.
    async fn list_recent_handouts(
        &self,
        input: ListRecentHandoutsCommand,
    ) -> Result<ListRecentHandoutsResponse, AppError>;

    /// Envia um sussurro privado (chat 1-para-1) exclusivamente para o cliente alvo,
    /// nunca pelo canal broadcast global. Registra no histórico privado.
    async fn send_private_whisper(
        &self,
        input: SendPrivateWhisperCommand,
    ) -> Result<SendPrivateWhisperResponse, AppError>;

    /// Transmite um anúncio visual na tela para todos os clientes conectados
    /// (Janela do Espectador + navegadores da Live).
    async fn broadcast_live_screen_announcement(
        &self,
        input: BroadcastLiveScreenAnnouncementCommand,
    ) -> Result<BroadcastLiveScreenAnnouncementResponse, AppError>;

    /// Remove imediatamente um anúncio de tela ativo (ou específico por announcement_id).
    async fn clear_live_screen_announcement(
        &self,
        input: ClearLiveScreenAnnouncementCommand,
    ) -> Result<ClearLiveScreenAnnouncementResponse, AppError>;

    /// Retorna a lista de clientes conectados na sessão Live ativa.
    async fn list_connected_clients(
        &self,
        _input: ListConnectedClientsCommand,
    ) -> Result<ListConnectedClientsResponse, AppError>;

    /// Retorna o histórico de mensagens privadas trocadas com um cliente específico.
    async fn get_private_chat_history(
        &self,
        input: GetPrivateChatHistoryCommand,
    ) -> Result<GetPrivateChatHistoryResponse, AppError>;

    /// Atribui papel e ficha a um cliente Live (Espectador ou Dono de Personagem).
    /// Envia ROLE_AND_SHEET_UPDATED via canal unicast para o cliente.
    async fn assign_live_client_role(
        &self,
        input: AssignLiveClientRoleCommand,
    ) -> Result<AssignLiveClientRoleResponse, AppError>;

    /// Reseta o orçamento de movimento de um combatente no turno atual
    /// (ex: ação de Disparada/Dash concedida pelo narrador).
    async fn reset_combatant_turn_movement(
        &self,
        input: ResetCombatantTurnMovementCommand,
    ) -> Result<ResetCombatantTurnMovementResponse, AppError>;
}
