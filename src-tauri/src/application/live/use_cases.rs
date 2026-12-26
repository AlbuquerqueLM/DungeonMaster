// ============================================================================
// DungeonMaster — Casos de Uso de Live (Passo 32/50)
// Orquestração sobre LiveRepository para o servidor HTTP/WebSocket embutido.
// ============================================================================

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
use crate::infrastructure::database::live_repository::SqliteLiveRepository;
use crate::domain::live::repository::LiveRepository;
use crate::error::AppError;

/// Caso de uso: iniciar sessão Live.
pub struct StartLiveSessionUseCase {
    repo: SqliteLiveRepository,
}

impl StartLiveSessionUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: StartLiveSessionCommand,
    ) -> Result<StartLiveSessionResponse, AppError> {
        self.repo.start_live_session(input).await
    }
}

/// Caso de uso: encerrar sessão Live.
pub struct StopLiveSessionUseCase {
    repo: SqliteLiveRepository,
}

impl StopLiveSessionUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: StopLiveSessionCommand,
    ) -> Result<StopLiveSessionResponse, AppError> {
        self.repo.stop_live_session(input).await
    }
}

/// Caso de uso: obter status da sessão Live.
pub struct GetLiveSessionStatusUseCase {
    repo: SqliteLiveRepository,
}

impl GetLiveSessionStatusUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetLiveSessionStatusCommand,
    ) -> Result<GetLiveSessionStatusResponse, AppError> {
        self.repo.get_live_session_status(input).await
    }
}

/// Caso de uso: desconectar cliente Live.
pub struct KickLiveClientUseCase {
    repo: SqliteLiveRepository,
}

impl KickLiveClientUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: KickLiveClientCommand,
    ) -> Result<KickLiveClientResponse, AppError> {
        self.repo.kick_live_client(input).await
    }
}

/// Caso de uso: projetar imagem overlay ao vivo.
pub struct PushLiveImageOverlayUseCase {
    repo: SqliteLiveRepository,
}

impl PushLiveImageOverlayUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: PushLiveImageOverlayCommand,
    ) -> Result<PushLiveImageOverlayResponse, AppError> {
        self.repo.push_live_image_overlay(input).await
    }
}

/// Caso de uso: limpar overlay de imagem ativo.
pub struct ClearLiveImageOverlayUseCase {
    repo: SqliteLiveRepository,
}

impl ClearLiveImageOverlayUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ClearLiveImageOverlayCommand,
    ) -> Result<ClearLiveImageOverlayResponse, AppError> {
        self.repo.clear_live_image_overlay(input).await
    }
}

/// Caso de uso: listar handouts recentes da campanha.
pub struct ListRecentHandoutsUseCase {
    repo: SqliteLiveRepository,
}

impl ListRecentHandoutsUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ListRecentHandoutsCommand,
    ) -> Result<ListRecentHandoutsResponse, AppError> {
        self.repo.list_recent_handouts(input).await
    }
}

/// Caso de uso: enviar sussurro privado (chat 1-para-1).
pub struct SendPrivateWhisperUseCase {
    repo: SqliteLiveRepository,
}

impl SendPrivateWhisperUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SendPrivateWhisperCommand,
    ) -> Result<SendPrivateWhisperResponse, AppError> {
        self.repo.send_private_whisper(input).await
    }
}

/// Caso de uso: transmitir anúncio de tela para todos os clientes.
pub struct BroadcastLiveScreenAnnouncementUseCase {
    repo: SqliteLiveRepository,
}

impl BroadcastLiveScreenAnnouncementUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: BroadcastLiveScreenAnnouncementCommand,
    ) -> Result<BroadcastLiveScreenAnnouncementResponse, AppError> {
        self.repo.broadcast_live_screen_announcement(input).await
    }
}

/// Caso de uso: limpar anúncio de tela ativo.
pub struct ClearLiveScreenAnnouncementUseCase {
    repo: SqliteLiveRepository,
}

impl ClearLiveScreenAnnouncementUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ClearLiveScreenAnnouncementCommand,
    ) -> Result<ClearLiveScreenAnnouncementResponse, AppError> {
        self.repo.clear_live_screen_announcement(input).await
    }
}

/// Caso de uso: listar clientes conectados na sessão Live.
pub struct ListConnectedClientsUseCase {
    repo: SqliteLiveRepository,
}

impl ListConnectedClientsUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        _input: ListConnectedClientsCommand,
    ) -> Result<ListConnectedClientsResponse, AppError> {
        self.repo.list_connected_clients(ListConnectedClientsCommand {}).await
    }
}

/// Caso de uso: obter histórico de chat privado com um cliente.
pub struct GetPrivateChatHistoryUseCase {
    repo: SqliteLiveRepository,
}

impl GetPrivateChatHistoryUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetPrivateChatHistoryCommand,
    ) -> Result<GetPrivateChatHistoryResponse, AppError> {
        self.repo.get_private_chat_history(input).await
    }
}

/// Caso de uso: atribuir papel e ficha a um cliente Live.
pub struct AssignLiveClientRoleUseCase {
    repo: SqliteLiveRepository,
}

impl AssignLiveClientRoleUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AssignLiveClientRoleCommand,
    ) -> Result<AssignLiveClientRoleResponse, AppError> {
        self.repo.assign_live_client_role(input).await
    }
}

/// Caso de uso: resetar orçamento de movimento de um combatente.
pub struct ResetCombatantTurnMovementUseCase {
    repo: SqliteLiveRepository,
}

impl ResetCombatantTurnMovementUseCase {
    pub fn new(repo: SqliteLiveRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ResetCombatantTurnMovementCommand,
    ) -> Result<ResetCombatantTurnMovementResponse, AppError> {
        self.repo.reset_combatant_turn_movement(input).await
    }
}
