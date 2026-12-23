// ============================================================================
// DungeonMaster — Protocolo de Sincronização de Estado (Passo 33/50)
// Contratos fortemente tipados e versionados para mensagens WebSocket
// entre o servidor Live (narrador) e clientes (jogadores/espectadores).
// ============================================================================

use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Versão do protocolo de sincronização. Incrementada sempre que o contrato
/// de mensagens mudar para permitir detecção de incompatibilidade.
pub const LIVE_PROTOCOL_VERSION: u32 = 1;

/// Envelope tipado de mensagens enviadas do servidor para o cliente (Downstream).
/// Usa serde tagged enum: `#[serde(tag = "type", content = "payload")]`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum DownstreamMessage {
    /// Boas-vindas ao cliente: metadados da campanha, papel atribuído e snapshot inicial.
    SessionWelcome(SessionWelcomePayload),
    /// Mudança de cena ativa projetada pelo narrador.
    SceneChanged(SceneChangedPayload),
    /// Sincronização de posição da câmera do narrador.
    CameraSync(CameraSyncPayload),
    /// Delta leve de atualização durante o combate (alta frequência).
    BattleDeltaUpdate(BattleDeltaUpdatePayload),
    /// Controle de projeção de imagens dramáticas (overlay de mídia).
    MediaOverlayPush(MediaOverlayPushPayload),
    /// Limpeza de overlay de mídia ativo.
    MediaOverlayClear(MediaOverlayClearPayload),
    /// Mensagem privada enviada pelo narrador a um cliente específico.
    ChatPrivateMessage(ChatPrivateMessagePayload),
    /// Anúncio de banner de tela para todos os clientes.
    BroadcastBanner(BroadcastBannerPayload),
    /// Sincronização de ficha vinculada (apenas para o dono do personagem).
    PlayerSheetSync(PlayerSheetSyncPayload),
    /// Confirmação de autenticação bem-sucedida.
    AuthOk(AuthOkPayload),
    /// Erro assíncrono do servidor.
    Error(LiveErrorPayload),
    /// ACK de heartbeat.
    HeartbeatAck(HeartbeatAckPayload),
    /// Notificação de cliente conectado/desconectado.
    ClientEvent(ClientEventPayload),
}

/// Envelope tipado de mensagens enviadas do cliente para o servidor (Upstream).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum UpstreamMessage {
    /// Handshake de identificação do cliente.
    ClientIdentify(ClientIdentifyPayload),
    /// Solicitação de movimento de token no tabuleiro tático.
    RequestMoveToken(RequestMoveTokenPayload),
    /// Resposta privada de chat ao narrador.
    SendChatReply(SendChatReplyPayload),
    /// Keep-alive do cliente.
    Ping(PingPayload),
}

/// ============================================================================
// Payloads Downstream (Servidor -> Cliente)
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionWelcomePayload {
    pub campaign_id: String,
    pub campaign_name: String,
    pub system_type: String,
    pub role: LiveClientRole,
    pub protocol_version: u32,
    pub full_state_sync: FullStateSyncPayload,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LiveClientRole {
    Spectator,
    PlayerOwner,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FullStateSyncPayload {
    pub battle_id: Option<String>,
    pub battle_name: Option<String>,
    pub current_round: i32,
    pub current_turn_index: i32,
    pub active_combatant_id: Option<String>,
    pub combatants: Vec<SanitizedCombatantDto>,
    pub fog_of_war: Option<SanitizedFogOfWarDto>,
    pub scene_type: SceneType,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SceneType {
    IdleCover,
    WorldMap,
    RegionalMap,
    ActiveBattle,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SceneChangedPayload {
    pub scene_type: SceneType,
    pub sanitized_data: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CameraSyncPayload {
    pub center_x: f64,
    pub center_y: f64,
    pub zoom_scale: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BattleDeltaUpdatePayload {
    pub battle_id: String,
    pub event_type: BattleDeltaEventType,
    pub timestamp: String,
    pub data: serde_json::Value,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BattleDeltaEventType {
    TokenMoved,
    TurnChanged,
    HealthAnimation,
    ConditionUpdated,
    DoorToggled,
    PropUpdated,
}

/// Tipo de transição cinematográfica para overlays de imagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LiveImageTransitionType {
    None,
    Fade,
    DramaticZoom,
    SlideUp,
    ParchmentUnroll,
}

impl Default for LiveImageTransitionType {
    fn default() -> Self {
        LiveImageTransitionType::Fade
    }
}

/// Modo de exibição do overlay de imagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LiveImageDisplayMode {
    Timed,
    Manual,
}

impl Default for LiveImageDisplayMode {
    fn default() -> Self {
        LiveImageDisplayMode::Manual
    }
}

/// Configuração cinematográfica para projeção de imagem ao vivo.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveImageOverlayConfigDto {
    /// Legenda opcional exibida abaixo da imagem.
    pub title_caption: Option<String>,
    /// Tipo de transição de entrada.
    pub transition_type: LiveImageTransitionType,
    /// Duração da transição em milissegundos (padrão 600ms).
    pub transition_duration_ms: u32,
    /// Modo de exibição: timed fecha automaticamente, manual permanece até remover.
    pub display_mode: LiveImageDisplayMode,
    /// Duração em segundos para modo timed.
    pub duration_seconds: Option<u32>,
    /// Opacidade do backdrop escurecido (0.0 a 0.95).
    pub backdrop_opacity: f32,
}

impl Default for LiveImageOverlayConfigDto {
    fn default() -> Self {
        Self {
            title_caption: None,
            transition_type: LiveImageTransitionType::Fade,
            transition_duration_ms: 600,
            display_mode: LiveImageDisplayMode::Manual,
            duration_seconds: None,
            backdrop_opacity: 0.6,
        }
    }
}

/// Controle de projeção de imagens dramáticas (overlay de mídia).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MediaOverlayPushPayload {
    pub overlay_id: String,
    pub media_path: String,
    pub x: f64,
    pub y: f64,
    pub width_px: f64,
    pub height_px: f64,
    pub opacity: f64,
    /// Configuração cinematográfica opcional (transição, duração, legenda, etc.).
    pub config: Option<LiveImageOverlayConfigDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MediaOverlayClearPayload {
    pub overlay_id: String,
    /// Tipo de transição de saída (opcional).
    pub transition_type: Option<LiveImageTransitionType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatPrivateMessagePayload {
    pub message_id: String,
    pub sender: String,
    pub message: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BroadcastBannerPayload {
    pub banner_id: String,
    pub text: String,
    pub color_hex: String,
    pub duration_ms: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerSheetSyncPayload {
    pub sheet_id: String,
    pub character_name: String,
    pub system_data_json: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthOkPayload {
    pub client_id: String,
    pub role: LiveClientRole,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveErrorPayload {
    pub code: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HeartbeatAckPayload {
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClientEventPayload {
    pub event_type: String,
    pub client_id: String,
    pub timestamp: String,
}

// ============================================================================
// Payloads Upstream (Cliente -> Servidor)
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClientIdentifyPayload {
    pub display_name: String,
    pub session_code: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RequestMoveTokenPayload {
    pub battle_id: String,
    pub combatant_id: String,
    pub target_grid_x: i32,
    pub target_grid_y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SendChatReplyPayload {
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PingPayload {
    pub timestamp: String,
}

// ============================================================================
// DTOs Sanitizados (saída do LivePayloadSanitizer)
// ============================================================================

/// Combatente já sanitizado para envio via WebSocket (sem segredos do GM).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedCombatantDto {
    pub id: String,
    pub name: String,
    pub faction: String,
    pub grid_x: i32,
    pub grid_y: i32,
    pub width_cells: i32,
    pub height_cells: i32,
    pub token_path: Option<String>,
    /// HP exibido conforme política do mestre (pode ser oculto ou status bar).
    pub hp_display: CombatantHpDisplay,
    pub ac: i32,
    pub initiative: i32,
    pub turn_action_state: String,
    pub is_alive: bool,
    pub conditions: Vec<SanitizedConditionDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CombatantHpDisplay {
    Exact { current: i32, max: i32 },
    StatusBarOnly { level: HealthStatusLevel },
    Hidden,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum HealthStatusLevel {
    Healthy,
    Wounded,
    CriticallyWounded,
    Defeated,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedConditionDto {
    pub id: String,
    pub name: String,
    pub icon_name: String,
    pub category: String,
    pub remaining_duration: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedFogOfWarDto {
    pub wall_segments: Vec<SanitizedWallSegmentDto>,
    pub light_sources: Vec<SanitizedLightSourceDto>,
    pub unexplored_color: String,
    pub explored_color: String,
    pub fog_opacity: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedWallSegmentDto {
    pub id: String,
    pub wall_type: String,
    pub x1: f64,
    pub y1: f64,
    pub x2: f64,
    pub y2: f64,
    pub blocks_vision: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedLightSourceDto {
    pub id: String,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub bright_radius_px: f64,
    pub dim_radius_px: f64,
    pub color: String,
    pub is_active: bool,
}

/// Resultado da sanitização de um estado completo de batalha.
#[derive(Debug, Clone)]
pub struct SanitizedBattleState {
    pub combatants: Vec<SanitizedCombatantDto>,
    pub fog_of_war: Option<SanitizedFogOfWarDto>,
    pub expired_log_entries: Vec<String>,
    pub current_round: i32,
    pub current_turn_index: i32,
}

/// Resultado da sanitização de um mapa (Mundi/Regional).
#[derive(Debug, Clone)]
pub struct SanitizedMapState {
    pub pins: Vec<SanitizedMapPinDto>,
    pub territories: Vec<SanitizedMapTerritoryDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedMapPinDto {
    pub id: String,
    pub name: String,
    pub icon_name: String,
    pub x: f64,
    pub y: f64,
    pub discovery_status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SanitizedMapTerritoryDto {
    pub id: String,
    pub name: String,
    pub vertices: Vec<(f64, f64)>,
}

/// Configuração de política de exibição de HP de inimigos.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EnemyHpVisibility {
    Hidden,
    HealthStatusBarOnly,
    ExactNumbers,
}

impl Default for EnemyHpVisibility {
    fn default() -> Self {
        EnemyHpVisibility::HealthStatusBarOnly
    }
}

/// Motor de sanitização estrita para payloads WebSocket.
/// Toda filtragem de segredos ocorre AQUI, no Rust, antes da serialização JSON.
pub struct LivePayloadSanitizer {
    enemy_hp_visibility: EnemyHpVisibility,
}

impl LivePayloadSanitizer {
    pub fn new(enemy_hp_visibility: EnemyHpVisibility) -> Self {
        Self { enemy_hp_visibility }
    }

    pub fn with_enemy_hp_visibility(mut self, visibility: EnemyHpVisibility) -> Self {
        self.enemy_hp_visibility = visibility;
        self
    }

    /// Sanitiza o estado completo de uma batalha para envio via WebSocket.
    /// Remove combatentes ocultos, ajusta HP conforme política e filtra logs secretos.
    pub fn sanitize_battle_state(
        &self,
        combatants_json: &str,
        fog_of_war_json: &str,
        combat_log_json: &str,
        current_round: i32,
        current_turn_index: i32,
    ) -> SanitizedBattleState {
        let combatants: Vec<serde_json::Value> =
            serde_json::from_str(combatants_json).unwrap_or_default();

        let mut sanitized_combatants = Vec::new();
        for c in combatants {
            if let Some(hidden) = c.get("hidden_from_players").and_then(|v| v.as_bool()) {
                if hidden {
                    continue; // Remove combatentes marcados como ocultos (emboscadas)
                }
            }

            let hp_display = self.compute_hp_display(&c);
            let conditions: Vec<serde_json::Value> =
                c.get("conditions")
                    .and_then(|v| v.as_array())
                    .cloned()
                    .unwrap_or_default();

            let sanitized_conditions: Vec<SanitizedConditionDto> = conditions
                .into_iter()
                .filter_map(|cond| {
                    let name = cond.get("name")?.as_str()?.to_string();
                    let icon_name = cond
                        .get("icon_name")
                        .and_then(|v| v.as_str())
                        .unwrap_or("game-icons:question-mark")
                        .to_string();
                    let category = cond
                        .get("category")
                        .and_then(|v| v.as_str())
                        .unwrap_or("NEUTRAL")
                        .to_string();
                    let remaining_duration =
                        cond.get("remaining_duration").and_then(|v| v.as_i64()).map(|v| v as i32);

                    Some(SanitizedConditionDto {
                        id: cond.get("id")?.as_str()?.to_string(),
                        name,
                        icon_name,
                        category,
                        remaining_duration,
                    })
                })
                .collect();

            sanitized_combatants.push(SanitizedCombatantDto {
                id: c.get("id")?.as_str()?.to_string(),
                name: c.get("name")?.as_str()?.to_string(),
                faction: c.get("faction")?.as_str()?.unwrap_or("NEUTRAL").to_string(),
                grid_x: c.get("grid_x")?.as_i64()? as i32,
                grid_y: c.get("grid_y")?.as_i64()? as i32,
                width_cells: c.get("width_cells")?.as_i64()?.unwrap_or(1) as i32,
                height_cells: c.get("height_cells")?.as_i64()?.unwrap_or(1) as i32,
                token_path: c.get("token_path")?.as_str().map(|s| s.to_string()),
                hp_display,
                ac: c.get("ac")?.as_i64()?.unwrap_or(10) as i32,
                initiative: c.get("initiative")?.as_i64()?.unwrap_or(0) as i32,
                turn_action_state: c
                    .get("turn_action_state")
                    .and_then(|v| v.as_str())
                    .unwrap_or("NORMAL")
                    .to_string(),
                is_alive: c.get("is_alive")?.as_bool()?.unwrap_or(true),
                conditions: sanitized_conditions,
            });
        }

        let fog_of_war = self.sanitize_fog_of_war(fog_of_war_json);

        // Filtra entradas de log secretas (não remove, apenas marca para exclusão no frontend).
        let mut expired_log_entries = Vec::new();
        if let Ok(log_entries) = serde_json::from_str::<Vec<serde_json::Value>>(combat_log_json) {
            for entry in log_entries {
                if entry
                    .get("is_secret_gm_only")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(false)
                {
                    if let Some(id) = entry.get("id").and_then(|v| v.as_str()) {
                        expired_log_entries.push(id.to_string());
                    }
                }
            }
        }

        SanitizedBattleState {
            combatants: sanitized_combatants,
            fog_of_war,
            expired_log_entries,
            current_round,
            current_turn_index,
        }
    }

    /// Sanitiza dados de Fog of War para envio aos jogadores.
    pub fn sanitize_fog_of_war(&self, fog_of_war_json: &str) -> Option<SanitizedFogOfWarDto> {
        let fog: serde_json::Value = serde_json::from_str(fog_of_war_json).ok()?;

        let wall_segments: Vec<SanitizedWallSegmentDto> = fog
            .get("wall_segments")
            .and_then(|v| v.as_array())
            .unwrap_or(&Vec::new())
            .iter()
            .filter_map(|ws| {
                let id = ws.get("id")?.as_str()?.to_string();
                let wall_type = ws.get("wall_type")?.as_str()?.to_string();
                let x1 = ws.get("x1")?.as_f64()?;
                let y1 = ws.get("y1")?.as_f64()?;
                let x2 = ws.get("x2")?.as_f64()?;
                let y2 = ws.get("y2")?.as_f64()?;
                let blocks_vision = ws.get("blocks_vision")?.as_bool()?.unwrap_or(false);

                Some(SanitizedWallSegmentDto {
                    id,
                    wall_type,
                    x1,
                    y1,
                    x2,
                    y2,
                    blocks_vision,
                })
            })
            .collect();

        let light_sources: Vec<SanitizedLightSourceDto> = fog
            .get("light_sources")
            .and_then(|v| v.as_array())
            .unwrap_or(&Vec::new())
            .iter()
            .filter_map(|ls| {
                let id = ls.get("id")?.as_str()?.to_string();
                let name = ls.get("name")?.as_str()?.to_string();
                let x = ls.get("x")?.as_f64()?;
                let y = ls.get("y")?.as_f64()?;
                let bright_radius_px = ls.get("bright_radius_px")?.as_f64()?;
                let dim_radius_px = ls.get("dim_radius_px")?.as_f64()?;
                let color = ls.get("color")?.as_str()?.to_string();
                let is_active = ls.get("is_active")?.as_bool()?.unwrap_or(false);

                Some(SanitizedLightSourceDto {
                    id,
                    name,
                    x,
                    y,
                    bright_radius_px,
                    dim_radius_px,
                    color,
                    is_active,
                })
            })
            .collect();

        let unexplored_color = fog
            .get("unexplored_color")
            .and_then(|v| v.as_str())
            .unwrap_or("#000000")
            .to_string();
        let explored_color = fog
            .get("explored_color")
            .and_then(|v| v.as_str())
            .unwrap_or("#2a2a2a")
            .to_string();
        let fog_opacity = fog.get("fog_opacity")?.as_f64()?.unwrap_or(0.85);

        Some(SanitizedFogOfWarDto {
            wall_segments,
            light_sources,
            unexplored_color,
            explored_color,
            fog_opacity,
        })
    }

    /// Sanitiza um mapa (Mundi/Regional): remove pins desconhecidos e territórios secretos.
    pub fn sanitize_map_state(
        &self,
        markers_json: &str,
        territories_json: &str,
    ) -> SanitizedMapState {
        let markers: Vec<serde_json::Value> = serde_json::from_str(markers_json).unwrap_or_default();

        let pins: Vec<SanitizedMapPinDto> = markers
            .iter()
            .filter_map(|m| {
                let discovery_status = m.get("discovery_status")?.as_str()?.to_string();
                // Remove pins desconhecidos ou não visíveis a jogadores.
                if discovery_status == "UNKNOWN" {
                    return None;
                }
                let visible_to_players = m.get("visible_to_players")?.as_bool()?.unwrap_or(true);
                if !visible_to_players {
                    return None;
                }

                Some(SanitizedMapPinDto {
                    id: m.get("id")?.as_str()?.to_string(),
                    name: m.get("name")?.as_str()?.to_string(),
                    icon_name: m
                        .get("icon_name")
                        .and_then(|v| v.as_str())
                        .unwrap_or("game-icons:map-marker")
                        .to_string(),
                    x: m.get("x")?.as_f64()?,
                    y: m.get("y")?.as_f64()?,
                    discovery_status,
                })
            })
            .collect();

        let territories: Vec<serde_json::Value> =
            serde_json::from_str(territories_json).unwrap_or_default();
        let sanitized_territories: Vec<SanitizedMapTerritoryDto> = territories
            .iter()
            .filter_map(|t| {
                let visible_to_players = t.get("visible_to_players")?.as_bool()?.unwrap_or(true);
                if !visible_to_players {
                    return None;
                }

                let vertices: Vec<(f64, f64)> = t
                    .get("vertices")
                    .and_then(|v| v.as_array())
                    .unwrap_or(&Vec::new())
                    .iter()
                    .filter_map(|v| {
                        let x = v.get("x")?.as_f64()?;
                        let y = v.get("y")?.as_f64()?;
                        Some((x, y))
                    })
                    .collect();

                Some(SanitizedMapTerritoryDto {
                    id: t.get("id")?.as_str()?.to_string(),
                    name: t.get("name")?.as_str()?.to_string(),
                    vertices,
                })
            })
            .collect();

        SanitizedMapState {
            pins,
            territories: sanitized_territories,
        }
    }

    /// Computa o display de HP de um combatente conforme a política configurada.
    fn compute_hp_display(&self, combatant: &serde_json::Value) -> CombatantHpDisplay {
        let faction = combatant.get("faction").and_then(|v| v.as_str()).unwrap_or("NEUTRAL");

        // Para facções não-inimigas, exibe sempre os valores exatos.
        if faction != "ENEMY" {
            let current = combatant.get("hp")?.as_i64()? as i32;
            let max = combatant.get("max_hp")?.as_i64()?.unwrap_or(current) as i32;
            return CombatantHpDisplay::Exact { current, max };
        }

        // Para inimigos, aplica a política configurada pelo mestre.
        match self.enemy_hp_visibility {
            EnemyHpVisibility::Hidden => CombatantHpDisplay::Hidden,
            EnemyHpVisibility::ExactNumbers => {
                let current = combatant.get("hp")?.as_i64()? as i32;
                let max = combatant.get("max_hp")?.as_i64()?.unwrap_or(current) as i32;
                CombatantHpDisplay::Exact { current, max }
            }
            EnemyHpVisibility::HealthStatusBarOnly => {
                let current = combatant.get("hp")?.as_i64()? as i32;
                let max = combatant.get("max_hp")?.as_i64()?.unwrap_or(current) as i32;
                let level = if current <= 0 {
                    HealthStatusLevel::Defeated
                } else if current <= max / 4 {
                    HealthStatusLevel::CriticallyWounded
                } else if current <= max / 2 {
                    HealthStatusLevel::Wounded
                } else {
                    HealthStatusLevel::Healthy
                };
                CombatantHpDisplay::StatusBarOnly { level }
            }
        }
    }
}

impl Default for LivePayloadSanitizer {
    fn default() -> Self {
        Self::new(EnemyHpVisibility::default())
    }
}
