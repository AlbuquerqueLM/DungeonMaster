// ============================================================================
// DungeonMaster — Domínio de Live (Passo 32/50)
// Entidades puras, Value Objects e traços de repositório para o servidor
// HTTP/WebSocket embutido que expõe a batalha ativa aos navegadores dos
// jogadores (Modo Live / VTT remoto).
// ============================================================================

use serde::{Deserialize, Serialize};

pub mod repository;

pub mod repository;

/// Status de uma sessão Live.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LiveSessionStatus {
    /// Servidor não iniciado.
    Offline,
    /// Servidor inicializando (porta sendo vinculada).
    Starting,
    /// Servidor online e aceitando conexões.
    Live,
    /// Erro ao iniciar ou manter o servidor.
    Error,
}

impl LiveSessionStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            LiveSessionStatus::Offline => "OFFLINE",
            LiveSessionStatus::Starting => "STARTING",
            LiveSessionStatus::Live => "LIVE",
            LiveSessionStatus::Error => "ERROR",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "OFFLINE" => Some(LiveSessionStatus::Offline),
            "STARTING" => Some(LiveSessionStatus::Starting),
            "LIVE" => Some(LiveSessionStatus::Live),
            "ERROR" => Some(LiveSessionStatus::Error),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LiveSessionStatus::Offline => "Offline",
            LiveSessionStatus::Starting => "Iniciando...",
            LiveSessionStatus::Live => "Ao Vivo",
            LiveSessionStatus::Error => "Erro",
        }
    }
}

/// Cliente conectado à sessão Live via WebSocket.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveClient {
    /// ID único do cliente (UUIDv7).
    pub id: String,
    /// Nome de exibição informado pelo jogador no handshake.
    pub display_name: String,
    /// Endereço IP parcial (ofuscado para privacidade).
    pub ip_address: String,
    /// Timestamp de conexão (ISO-8601).
    pub connected_at: String,
    /// Último heartbeat recebido (ISO-8601).
    pub last_heartbeat: Option<String>,
    /// Se o cliente está autenticado (handshake realizado).
    pub authenticated: bool,
    /// Papel do cliente na sessão Live: espectador ou dono de personagem.
    pub role: LiveClientRole,
    /// ID da ficha de personagem atribuída (apenas se role == PLAYER_OWNER).
    pub assigned_sheet_id: Option<String>,
    /// Limite customizado de movimento por turno (opcional; se ausente, herda da ficha/sistema).
    pub max_movement_override: Option<f32>,
}

/// Papel do cliente na sessão Live.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LiveClientRole {
    Spectator,
    PlayerOwner,
}

/// Orçamento de movimento de um combatente no turno atual.
#[derive(Debug, Clone)]
pub struct TurnMovementBudget {
    /// ID da batalha.
    pub battle_id: String,
    /// ID do combatente.
    pub combatant_id: String,
    /// Movimento já consumido neste turno.
    pub movement_used_in_turn: f32,
    /// Limite máximo de movimento para este turno.
    pub max_movement_per_turn: f32,
}

/// Configuração do servidor Live.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveServerConfig {
    /// Porta TCP para ouvir (padrão 8765).
    pub port: u16,
    /// Se deve tentar criar túnel reverso público (ex: cloudflared).
    pub enable_public_tunnel: bool,
    /// Código curto da sessão (ex: "DM-8492").
    pub session_code: String,
    /// Token criptográfico de sessão incluído no link de convite.
    pub session_token: String,
    /// Endereço IPv4 local detectado na LAN.
    pub local_ip: Option<String>,
    /// Link público gerado pelo túnel reverso (se houver).
    pub public_url: Option<String>,
}

/// Estado completo da sessão Live.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveSession {
    pub status: String, // serialized as LiveSessionStatus::as_str()
    pub config: Option<LiveServerConfig>,
    pub clients: Vec<LiveClient>,
    pub started_at: Option<String>,
    pub stopped_at: Option<String>,
    pub error_message: Option<String>,
}

/// DTO de status da sessão Live para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveSessionStatusDto {
    pub status: String,
    pub local_url: Option<String>,
    pub lan_url: Option<String>,
    pub public_url: Option<String>,
    pub session_code: Option<String>,
    pub session_token: Option<String>,
    pub clients: Vec<LiveClient>,
    pub error_message: Option<String>,
}

/// Comando: iniciar sessão Live.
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

/// Comando: encerrar sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct StopLiveSessionCommand {}

/// Resposta: encerrar sessão Live.
#[derive(Debug, Clone, Serialize)]
pub struct StopLiveSessionResponse {
    pub success: bool,
}

/// Comando: obter status da sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct GetLiveSessionStatusCommand {}

/// Resposta: status da sessão Live.
#[derive(Debug, Clone, Serialize)]
pub struct GetLiveSessionStatusResponse {
    pub status: LiveSessionStatusDto,
}

/// Comando: desconectar um cliente Live.
#[derive(Debug, Clone, Deserialize)]
pub struct KickLiveClientCommand {
    pub client_id: String,
}

/// Resposta: desconectar cliente Live.
#[derive(Debug, Clone, Serialize)]
pub struct KickLiveClientResponse {
    pub success: bool,
}

/// Comando: projetar imagem overlay ao vivo (handout, retrato, carta, etc.).
#[derive(Debug, Clone, Deserialize)]
pub struct PushLiveImageOverlayCommand {
    /// Caminho do arquivo local escolhido pelo narrador (opcional; se ausente, usa media_path existente).
    pub file_path: Option<String>,
    /// Caminho de mídia existente na campanha (ex: retrato de NPC, imagem de Lugar).
    pub media_path: Option<String>,
    /// ID único do overlay (gerado automaticamente se ausente).
    pub overlay_id: Option<String>,
    /// Configuração cinematográfica (transição, duração, legenda, backdrop).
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

/// Comando: limpar overlay de imagem ativo.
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

/// Comando: listar handouts recentes da campanha.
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

/// Mensagem de identificação do cliente (handshake WebSocket).
#[derive(Debug, Clone, Deserialize)]
pub struct ClientIdentifyMessage {
    pub display_name: String,
    pub session_code: String,
}

/// Mensagem de heartbeat do cliente.
#[derive(Debug, Clone, Deserialize)]
pub struct ClientHeartbeatMessage {}

/// Mensagem de evento do servidor para clientes Live.
#[derive(Debug, Clone, Serialize)]
pub struct LiveEventMessage {
    pub event_type: String,
    pub timestamp: String,
    pub payload: serde_json::Value,
}

/// Mensagem de erro do servidor para clientes.
#[derive(Debug, Clone, Serialize)]
pub struct LiveErrorMessage {
    pub error: String,
}

/// Marcador DDD do módulo `live`.
pub struct LiveModule;

impl crate::domain::DomainModule for LiveModule {
    fn name(&self) -> &'static str {
        "live"
    }
}

/// Comando: atribuir papel e ficha a um cliente Live.
#[derive(Debug, Clone, Deserialize)]
pub struct AssignLiveClientRoleCommand {
    /// ID do cliente (UUIDv7).
    pub client_id: String,
    /// Papel a atribuir: 'SPECTATOR' ou 'PLAYER_OWNER'.
    pub role: String,
    /// ID da ficha de personagem atribuída (apenas se role == PLAYER_OWNER).
    pub assigned_sheet_id: Option<String>,
    /// Limite customizado de deslocamento por turno (opcional).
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

/// Comando: resetar orçamento de movimento de um combatente no turno.
#[derive(Debug, Clone, Deserialize)]
pub struct ResetCombatantTurnMovementCommand {
    /// ID da batalha.
    pub battle_id: String,
    /// ID do combatente.
    pub combatant_id: String,
}

/// Resposta: orçamento resetado.
#[derive(Debug, Clone, Serialize)]
pub struct ResetCombatantTurnMovementResponse {
    pub success: bool,
    pub combatant_id: String,
    pub message: String,
}

/// Resultado de obtenção do endereço IP local.
#[derive(Debug, Clone)]
pub struct LocalIpInfo {
    pub ip: String,
    pub is_loopback: bool,
}

/// Comando: enviar sussurro privado (chat 1-para-1) para um cliente específico.
#[derive(Debug, Clone, Deserialize)]
pub struct SendPrivateWhisperCommand {
    /// ID do cliente destino (UUIDv7).
    pub target_client_id: String,
    /// Texto da mensagem.
    pub message_text: String,
    /// Alias do remetente (padrão "Narrador"; permite NPC/voz misteriosa).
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

/// Comando: broadcast de anúncio na tela para todos os clientes.
#[derive(Debug, Clone, Deserialize)]
pub struct BroadcastLiveScreenAnnouncementCommand {
    /// Texto do anúncio.
    pub message_text: String,
    /// Estilo visual do letreiro: 'ARCANE_SCROLL' | 'COMBAT_ALERT' | 'NARRATIVE_QUOTE' | 'SYSTEM_NOTICE'.
    pub banner_style: String,
    /// Duração em segundos (opcional; ausente = manual).
    pub duration_seconds: Option<u32>,
}

/// Resposta: anúncio de tela transmitido.
#[derive(Debug, Clone, Serialize)]
pub struct BroadcastLiveScreenAnnouncementResponse {
    pub success: bool,
    pub announcement_id: String,
    pub message: String,
}

/// Comando: limpar anúncio de tela ativo.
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

/// Comando: listar clientes conectados na sessão Live.
#[derive(Debug, Clone, Deserialize)]
pub struct ListConnectedClientsCommand {}

/// Resposta: lista de clientes conectados.
#[derive(Debug, Clone, Serialize)]
pub struct ListConnectedClientsResponse {
    pub clients: Vec<ConnectedClientInfo>,
}

/// Informação de um cliente conectado.
#[derive(Debug, Clone, Serialize)]
pub struct ConnectedClientInfo {
    pub client_id: String,
    pub display_name: String,
    pub is_authenticated: bool,
    pub role: String,
    pub assigned_sheet_id: Option<String>,
}

/// Comando: obter histórico de chat privado com um cliente.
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

/// Mensagem de chat privado no histórico (narrador <-> jogador).
#[derive(Debug, Clone, Serialize)]
pub struct PrivateChatMessageDto {
    pub id: String,
    pub sender: String,
    pub message: String,
    pub timestamp: String,
    pub is_from_narrator: bool,
}
