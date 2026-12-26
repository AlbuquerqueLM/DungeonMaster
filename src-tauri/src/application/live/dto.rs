// ============================================================================
// DungeonMaster — DTOs de Live (Passo 32/50)
// Comandos e respostas serializados via serde para IPC do servidor Live.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::live::{
    LiveClient, LiveServerConfig, LiveSessionStatus,
};

/// Comando de entrada: iniciar sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct StartLiveSessionCommand {
    pub campaign_id: String,
    pub port: u16,
    pub enable_public_tunnel: bool,
}

/// Resposta: iniciar sessão Live.
#[derive(Debug, Clone, Serialize)]
pub struct StartLiveSessionResponse {
    pub success: bool,
    pub status: String,
    pub session_code: Option<String>,
    pub session_token: Option<String>,
    pub local_url: Option<String>,
    pub lan_url: Option<String>,
    pub public_url: Option<String>,
    pub error_message: Option<String>,
}

/// Comando de entrada: encerrar sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct StopLiveSessionCommand {}

/// Resposta: encerrar sessão Live.
#[derive(Debug, Clone, Serialize)]
pub struct StopLiveSessionResponse {
    pub success: bool,
}

/// Comando de entrada: obter status da sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct GetLiveSessionStatusCommand {}

/// Resposta: status da sessão Live.
#[derive(Debug, Clone, Serialize)]
pub struct GetLiveSessionStatusResponse {
    pub status: LiveSessionStatusDto,
}

/// DTO de status da sessão Live para o frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveSessionStatusDto {
    pub status: String,
    pub local_url: Option<String>,
    pub lan_url: Option<String>,
    pub public_url: Option<String>,
    pub session_code: Option<String>,
    pub session_token: Option<String>,
    pub clients: Vec<LiveClientDto>,
    pub error_message: Option<String>,
}

/// DTO de cliente Live para o frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveClientDto {
    pub id: String,
    pub display_name: String,
    pub ip_address: String,
    pub connected_at: String,
    pub last_heartbeat: Option<String>,
    pub authenticated: bool,
    pub role: String,
    pub assigned_sheet_id: Option<String>,
    pub max_movement_override: Option<f32>,
}

/// Comando de entrada: desconectar cliente Live.
#[derive(Debug, Clone, Deserialize)]
pub struct KickLiveClientCommand {
    pub client_id: String,
}

/// Resposta: desconectar cliente Live.
#[derive(Debug, Clone, Serialize)]
pub struct KickLiveClientResponse {
    pub success: bool,
}

/// Comando de entrada: projetar imagem overlay ao vivo.
#[derive(Debug, Clone, Deserialize)]
pub struct PushLiveImageOverlayCommand {
    pub file_path: Option<String>,
    pub media_path: Option<String>,
    pub overlay_id: Option<String>,
    pub config: Option<crate::infrastructure::live_server::protocol::LiveImageOverlayConfigDto>,
}

/// Resposta: projetar imagem overlay ao vivo.
#[derive(Debug, Clone, Serialize)]
pub struct PushLiveImageOverlayResponse {
    pub success: bool,
    pub overlay_id: String,
    pub media_path: String,
    pub message: String,
}

/// Comando de entrada: limpar overlay de imagem ativo.
#[derive(Debug, Clone, Deserialize)]
pub struct ClearLiveImageOverlayCommand {
    pub overlay_id: Option<String>,
}

/// Resposta: limpar overlay de imagem ativo.
#[derive(Debug, Clone, Serialize)]
pub struct ClearLiveImageOverlayResponse {
    pub success: bool,
    pub overlay_id: String,
    pub message: String,
}

/// Entrada de handout recente (histórico para reexibição).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecentHandoutEntry {
    pub overlay_id: String,
    pub media_path: String,
    pub title_caption: Option<String>,
    pub sent_at: String,
}

/// Comando de entrada: listar handouts recentes da campanha.
#[derive(Debug, Clone, Deserialize)]
pub struct ListRecentHandoutsCommand {
    pub campaign_id: String,
    pub limit: Option<u32>,
}

/// Resposta: listar handouts recentes da campanha.
#[derive(Debug, Clone, Serialize)]
pub struct ListRecentHandoutsResponse {
    pub handouts: Vec<RecentHandoutEntry>,
}

/// Comando de entrada: enviar sussurro privado para um cliente específico.
#[derive(Debug, Clone, Deserialize)]
pub struct SendPrivateWhisperCommand {
    pub target_client_id: String,
    pub message_text: String,
    pub sender_alias: Option<String>,
}

/// Resposta: sussurro privado enviado.
#[derive(Debug, Clone, Serialize)]
pub struct SendPrivateWhisperResponse {
    pub success: bool,
    pub target_client_id: String,
    pub message_id: String,
    pub message: String,
}

/// Comando de entrada: broadcast de anúncio na tela para todos.
#[derive(Debug, Clone, Deserialize)]
pub struct BroadcastLiveScreenAnnouncementCommand {
    pub message_text: String,
    pub banner_style: String,
    pub duration_seconds: Option<u32>,
}

/// Resposta: anúncio de tela transmitido.
#[derive(Debug, Clone, Serialize)]
pub struct BroadcastLiveScreenAnnouncementResponse {
    pub success: bool,
    pub announcement_id: String,
    pub message: String,
}

/// Comando de entrada: limpar anúncio de tela ativo.
#[derive(Debug, Clone, Deserialize)]
pub struct ClearLiveScreenAnnouncementCommand {
    pub announcement_id: Option<String>,
}

/// Resposta: anúncio de tela removido.
#[derive(Debug, Clone, Serialize)]
pub struct ClearLiveScreenAnnouncementResponse {
    pub success: bool,
    pub announcement_id: String,
    pub message: String,
}

/// Comando de entrada: listar clientes conectados.
#[derive(Debug, Clone, Deserialize)]
pub struct ListConnectedClientsCommand {}

/// Resposta: lista de clientes conectados.
#[derive(Debug, Clone, Serialize)]
pub struct ListConnectedClientsResponse {
    pub clients: Vec<ConnectedClientDto>,
}

/// DTO de cliente conectado para o frontend.
#[derive(Debug, Clone, Serialize)]
pub struct ConnectedClientDto {
    pub client_id: String,
    pub display_name: String,
    pub is_authenticated: bool,
    pub role: String,
    pub assigned_sheet_id: Option<String>,
}

/// Comando de entrada: obter histórico de chat privado.
#[derive(Debug, Clone, Deserialize)]
pub struct GetPrivateChatHistoryCommand {
    pub client_id: String,
}

/// Resposta: histórico de chat privado.
#[derive(Debug, Clone, Serialize)]
pub struct GetPrivateChatHistoryResponse {
    pub client_id: String,
    pub messages: Vec<PrivateChatMessageDto>,
}

/// DTO de mensagem privada no histórico.
#[derive(Debug, Clone, Serialize)]
pub struct PrivateChatMessageDto {
    pub id: String,
    pub sender: String,
    pub message: String,
    pub timestamp: String,
    pub is_from_narrator: bool,
}

/// Comando de entrada: atribuir papel e ficha a um cliente Live.
#[derive(Debug, Clone, Deserialize)]
pub struct AssignLiveClientRoleCommand {
    pub client_id: String,
    pub role: String,
    pub assigned_sheet_id: Option<String>,
    pub max_movement_override: Option<f32>,
}

/// Resposta: papel atribuído com sucesso.
#[derive(Debug, Clone, Serialize)]
pub struct AssignLiveClientRoleResponse {
    pub success: bool,
    pub client_id: String,
    pub role: String,
    pub message: String,
}

/// Comando de entrada: resetar orçamento de movimento de um combatente.
#[derive(Debug, Clone, Deserialize)]
pub struct ResetCombatantTurnMovementCommand {
    pub battle_id: String,
    pub combatant_id: String,
}

/// Resposta: orçamento resetado.
#[derive(Debug, Clone, Serialize)]
pub struct ResetCombatantTurnMovementResponse {
    pub success: bool,
    pub combatant_id: String,
    pub message: String,
}

/// Conversões de domínio para DTO.
impl From<crate::domain::live::LiveClient> for LiveClientDto {
    fn from(c: crate::domain::live::LiveClient) -> Self {
        Self {
            id: c.id,
            display_name: c.display_name,
            ip_address: c.ip_address,
            connected_at: c.connected_at,
            last_heartbeat: c.last_heartbeat,
            authenticated: c.authenticated,
            role: match c.role {
                crate::domain::live::LiveClientRole::Spectator => "SPECTATOR".to_string(),
                crate::domain::live::LiveClientRole::PlayerOwner => "PLAYER_OWNER".to_string(),
            },
            assigned_sheet_id: c.assigned_sheet_id,
            max_movement_override: c.max_movement_override,
        }
    }
}

impl From<crate::domain::live::LiveSessionStatusDto> for LiveSessionStatusDto {
    fn from(s: crate::domain::live::LiveSessionStatusDto) -> Self {
        Self {
            status: s.status,
            local_url: s.local_url,
            lan_url: s.lan_url,
            public_url: s.public_url,
            session_code: s.session_code,
            session_token: s.session_token,
            clients: s.clients.into_iter().map(LiveClientDto::from).collect(),
            error_message: s.error_message,
        }
    }
}

impl From<crate::domain::live::ConnectedClientInfo> for ConnectedClientDto {
    fn from(c: crate::domain::live::ConnectedClientInfo) -> Self {
        Self {
            client_id: c.client_id,
            display_name: c.display_name,
            is_authenticated: c.is_authenticated,
            role: c.role,
            assigned_sheet_id: c.assigned_sheet_id,
        }
    }
}
