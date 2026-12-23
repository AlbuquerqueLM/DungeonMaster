/* ============================================================================
   DungeonMaster — Live Client Types (Passo 35/50)
   Contratos TypeScript espelhando o protocolo Rust LiveEnvelope.
   Nenhuma dependência de @tauri-apps/api.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Tipos de cena de projeção.
   -------------------------------------------------------------------------- */

export type ProjectionScene =
  | 'AUTO_FOLLOW_GM'
  | 'LOCKED_COVER'
  | 'WORLD_MAP'
  | { kind: 'REGIONAL_MAP'; map_id: string }
  | 'ACTIVE_BATTLE';

export const PROJECTION_SCENES: Record<string, { label: string }> = {
  AUTO_FOLLOW_GM: { label: 'Espelhamento Automático (Segue o Mestre)' },
  LOCKED_COVER: { label: 'Tela de Capa / Pausa' },
  WORLD_MAP: { label: 'Mapa Mundi' },
  REGIONAL_MAP: { label: 'Mapa Regional' },
  ACTIVE_BATTLE: { label: 'Batalha Atual' },
};

/* --------------------------------------------------------------------------
   Configuração de projeção ao vivo.
   -------------------------------------------------------------------------- */

export interface LiveProjectionConfigDto {
  active_scene: ProjectionScene;
  sync_gm_camera: boolean;
  show_initiative_bar: boolean;
  enemy_hp_visibility: 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS';
}

/* --------------------------------------------------------------------------
   DTOs sanitizados (mirror do backend).
   -------------------------------------------------------------------------- */

export interface SanitizedCombatantDto {
  id: string;
  name: string;
  faction: string;
  grid_x: number;
  grid_y: number;
  width_cells: number;
  height_cells: number;
  token_path: string | null;
  hp_display: CombatantHpDisplay;
  ac: number;
  initiative: number;
  turn_action_state: string;
  is_alive: boolean;
  conditions: SanitizedConditionDto[];
}

export type CombatantHpDisplay =
  | { kind: 'EXACT'; current: number; max: number }
  | { kind: 'STATUS_BAR_ONLY'; level: HealthStatusLevel }
  | { kind: 'HIDDEN' };

export type HealthStatusLevel = 'HEALTHY' | 'WOUNDED' | 'CRITICALLY_WOUNDED' | 'DEFEATED';

export interface SanitizedConditionDto {
  id: string;
  name: string;
  icon_name: string;
  category: string;
  remaining_duration: number | null;
}

export interface SanitizedFogOfWarDto {
  wall_segments: SanitizedWallSegmentDto[];
  light_sources: SanitizedLightSourceDto[];
  unexplored_color: string;
  explored_color: string;
  fog_opacity: number;
}

export interface SanitizedWallSegmentDto {
  id: string;
  wall_type: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  blocks_vision: boolean;
}

export interface SanitizedLightSourceDto {
  id: string;
  name: string;
  x: number;
  y: number;
  bright_radius_px: number;
  dim_radius_px: number;
  color: string;
  is_active: boolean;
}

export interface SanitizedBattleState {
  combatants: SanitizedCombatantDto[];
  fog_of_war: SanitizedFogOfWarDto | null;
  expired_log_entries: string[];
  current_round: number;
  current_turn_index: number;
}

export interface SanitizedMapState {
  pins: SanitizedMapPinDto[];
  territories: SanitizedMapTerritoryDto[];
}

export interface SanitizedMapPinDto {
  id: string;
  name: string;
  icon_name: string;
  x: number;
  y: number;
  discovery_status: string;
}

export interface SanitizedMapTerritoryDto {
  id: string;
  name: string;
  vertices: [number, number][];
}

/* --------------------------------------------------------------------------
   Mensagens Downstream (Servidor -> Cliente).
   -------------------------------------------------------------------------- */

export type DownstreamMessageType =
  | 'SESSION_WELCOME'
  | 'SCENE_CHANGED'
  | 'CAMERA_SYNC'
  | 'BATTLE_DELTA_UPDATE'
  | 'MEDIA_OVERLAY_PUSH'
  | 'MEDIA_OVERLAY_CLEAR'
  | 'CHAT_PRIVATE_MESSAGE'
  | 'BROADCAST_BANNER'
  | 'PLAYER_SHEET_SYNC'
  | 'AUTH_OK'
  | 'ERROR'
  | 'HEARTBEAT_ACK'
  | 'CLIENT_EVENT'
  | 'ROLE_AND_SHEET_UPDATED'
  | 'MOVE_REJECTED';

export interface BaseDownstreamMessage {
  type: DownstreamMessageType;
}

export type DownstreamMessage =
  | SessionWelcomeMessage
  | SceneChangedMessage
  | CameraSyncMessage
  | BattleDeltaUpdateMessage
  | MediaOverlayPushMessage
  | MediaOverlayClearMessage
  | ChatPrivateMessageMessage
  | BroadcastBannerMessage
  | PlayerSheetSyncMessage
  | AuthOkMessage
  | LiveErrorMessage
  | HeartbeatAckMessage
  | ClientEventMessage
  | RoleAndSheetUpdatedMessage
  | MoveRejectedMessage;

export interface SessionWelcomeMessage extends BaseDownstreamMessage {
  type: 'SESSION_WELCOME';
  payload: SessionWelcomePayload;
}

export interface SessionWelcomePayload {
  campaign_id: string;
  campaign_name: string;
  system_type: string;
  role: LiveClientRole;
  protocol_version: number;
  full_state_sync: FullStateSyncPayload;
}

export type LiveClientRole = 'SPECTATOR' | 'PLAYER_OWNER';

export interface FullStateSyncPayload {
  battle_id: string | null;
  battle_name: string | null;
  current_round: number;
  current_turn_index: number;
  active_combatant_id: string | null;
  combatants: SanitizedCombatantDto[];
  fog_of_war: SanitizedFogOfWarDto | null;
  scene_type: SceneType;
}

export type SceneType = 'IDLE_COVER' | 'WORLD_MAP' | 'REGIONAL_MAP' | 'ACTIVE_BATTLE';

export interface SceneChangedMessage extends BaseDownstreamMessage {
  type: 'SCENE_CHANGED';
  payload: SceneChangedPayload;
}

export interface SceneChangedPayload {
  scene_type: SceneType;
  sanitized_data: Record<string, unknown>;
}

export interface CameraSyncMessage extends BaseDownstreamMessage {
  type: 'CAMERA_SYNC';
  payload: CameraSyncPayload;
}

export interface CameraSyncPayload {
  center_x: number;
  center_y: number;
  zoom_scale: number;
}

export interface BattleDeltaUpdateMessage extends BaseDownstreamMessage {
  type: 'BATTLE_DELTA_UPDATE';
  payload: BattleDeltaUpdatePayload;
}

export interface BattleDeltaUpdatePayload {
  battle_id: string;
  event_type: BattleDeltaEventType;
  timestamp: string;
  data: Record<string, unknown>;
}

export type BattleDeltaEventType =
  | 'TOKEN_MOVED'
  | 'TURN_CHANGED'
  | 'HEALTH_ANIMATION'
  | 'CONDITION_UPDATED'
  | 'DOOR_TOGGLED'
  | 'PROP_UPDATED';

/* --------------------------------------------------------------------------
   Estilos de letreiro para broadcast visual (espelha o backend Rust).
   -------------------------------------------------------------------------- */

export type LiveBannerStyle =
  'ARCANE_SCROLL' | 'COMBAT_ALERT' | 'NARRATIVE_QUOTE' | 'SYSTEM_NOTICE';

export const BANNER_STYLES: { value: LiveBannerStyle; label: string; color: string }[] = [
  { value: 'ARCANE_SCROLL', label: 'Pergaminho Dourado', color: '#d4af37' },
  { value: 'COMBAT_ALERT', label: 'Alerta Carmesim', color: '#dc2626' },
  { value: 'NARRATIVE_QUOTE', label: 'Citação Cinematográfica', color: '#7c3aed' },
  { value: 'SYSTEM_NOTICE', label: 'Aviso do Sistema', color: '#06b6d4' },
];

export const DEFAULT_BANNER_STYLE: LiveBannerStyle = 'ARCANE_SCROLL';

export interface ActiveScreenAnnouncement {
  announcement_id: string;
  message_text: string;
  banner_style: LiveBannerStyle;
  color: string;
  sent_at: string;
}

/* --------------------------------------------------------------------------
   Configuração cinematográfica de overlay (espelha o backend Rust).
   -------------------------------------------------------------------------- */

export type LiveImageTransitionType =
  'NONE' | 'FADE' | 'DRAMATIC_ZOOM' | 'SLIDE_UP' | 'PARCHMENT_UNROLL';

export type LiveImageDisplayMode = 'TIMED' | 'MANUAL';

export interface LiveImageOverlayConfigDto {
  title_caption: string | undefined;
  transition_type: LiveImageTransitionType;
  transition_duration_ms: number;
  display_mode: LiveImageDisplayMode;
  duration_seconds: number | undefined;
  backdrop_opacity: number;
}

export const DEFAULT_IMAGE_OVERLAY_CONFIG: LiveImageOverlayConfigDto = {
  title_caption: undefined,
  transition_type: 'FADE',
  transition_duration_ms: 600,
  display_mode: 'MANUAL',
  duration_seconds: undefined,
  backdrop_opacity: 0.6,
};

export interface ActiveImageOverlay {
  overlay_id: string;
  media_path: string;
  config: LiveImageOverlayConfigDto;
  sent_at: string;
}

/* --------------------------------------------------------------------------
   Mensagens Downstream (Servidor -> Cliente) — continuação.
   -------------------------------------------------------------------------- */

export interface MediaOverlayPushMessage extends BaseDownstreamMessage {
  type: 'MEDIA_OVERLAY_PUSH';
  payload: MediaOverlayPushPayload;
}

export interface MediaOverlayPushPayload {
  overlay_id: string;
  media_path: string;
  x: number;
  y: number;
  width_px: number;
  height_px: number;
  opacity: number;
  config?: LiveImageOverlayConfigDto;
}

export interface MediaOverlayClearMessage extends BaseDownstreamMessage {
  type: 'MEDIA_OVERLAY_CLEAR';
  payload: MediaOverlayClearPayload;
}

export interface MediaOverlayClearPayload {
  overlay_id: string;
  transition_type?: LiveImageTransitionType;
}

export interface ChatPrivateMessageMessage extends BaseDownstreamMessage {
  type: 'CHAT_PRIVATE_MESSAGE';
  payload: ChatPrivateMessagePayload;
}

export interface ChatPrivateMessagePayload {
  message_id: string;
  sender: string;
  message: string;
  timestamp: string;
}

export interface BroadcastBannerMessage extends BaseDownstreamMessage {
  type: 'BROADCAST_BANNER';
  payload: BroadcastBannerPayload;
}

export interface BroadcastBannerPayload {
  banner_id: string;
  text: string;
  color_hex: string;
  duration_ms: number;
}

export interface PlayerSheetSyncMessage extends BaseDownstreamMessage {
  type: 'PLAYER_SHEET_SYNC';
  payload: PlayerSheetSyncPayload;
}

export interface PlayerSheetSyncPayload {
  sheet_id: string;
  character_name: string;
  system_type: string;
  system_data_json: Record<string, unknown>;
}

export interface AuthOkMessage extends BaseDownstreamMessage {
  type: 'AUTH_OK';
  payload: AuthOkPayload;
}

export interface AuthOkPayload {
  client_id: string;
  role: LiveClientRole;
  timestamp: string;
}

export interface LiveErrorMessage extends BaseDownstreamMessage {
  type: 'ERROR';
  payload: LiveErrorPayload;
}

export interface LiveErrorPayload {
  code: string;
  message: string;
}

export interface HeartbeatAckMessage extends BaseDownstreamMessage {
  type: 'HEARTBEAT_ACK';
  payload: HeartbeatAckPayload;
}

export interface HeartbeatAckPayload {
  timestamp: string;
}

export interface ClientEventMessage extends BaseDownstreamMessage {
  type: 'CLIENT_EVENT';
  payload: ClientEventPayload;
}

export interface ClientEventPayload {
  event_type: string;
  client_id: string;
  timestamp: string;
}

/* --------------------------------------------------------------------------
   Novas mensagens Downstream (Passo 38/50).
   -------------------------------------------------------------------------- */

export interface RoleAndSheetUpdatedMessage extends BaseDownstreamMessage {
  type: 'ROLE_AND_SHEET_UPDATED';
  payload: RoleAndSheetUpdatedPayload;
}

export interface RoleAndSheetUpdatedPayload {
  role: 'SPECTATOR' | 'PLAYER_OWNER';
  assigned_sheet_id: string | null;
}

export interface MoveRejectedMessage extends BaseDownstreamMessage {
  type: 'MOVE_REJECTED';
  payload: MoveRejectedPayload;
}

export interface MoveRejectedPayload {
  reason: string;
  remaining_movement: number;
}

/* --------------------------------------------------------------------------
   Turn Movement Budget (estado compartilhado servidor-cliente).
   -------------------------------------------------------------------------- */

export interface TurnMovementBudgetDto {
  battle_id: string;
  combatant_id: string;
  movement_used_in_turn: number;
  max_movement_per_turn: number;
}

/* --------------------------------------------------------------------------
   Mensagens Upstream (Cliente -> Servidor).
   -------------------------------------------------------------------------- */

export type UpstreamMessageType =
  'CLIENT_IDENTIFY' | 'REQUEST_MOVE_TOKEN' | 'SEND_CHAT_REPLY' | 'PING';

export interface BaseUpstreamMessage {
  type: UpstreamMessageType;
}

export type UpstreamMessage =
  ClientIdentifyMessage | RequestMoveTokenMessage | SendChatReplyMessage | PingMessage;

export interface ClientIdentifyMessage extends BaseUpstreamMessage {
  type: 'CLIENT_IDENTIFY';
  payload: ClientIdentifyPayload;
}

export interface ClientIdentifyPayload {
  display_name: string;
  session_code: string;
}

export interface RequestMoveTokenMessage extends BaseUpstreamMessage {
  type: 'REQUEST_MOVE_TOKEN';
  payload: RequestMoveTokenPayload;
}

export interface RequestMoveTokenPayload {
  battle_id: string;
  combatant_id: string;
  target_grid_x: number;
  target_grid_y: number;
}

export interface SendChatReplyMessage extends BaseUpstreamMessage {
  type: 'SEND_CHAT_REPLY';
  payload: SendChatReplyPayload;
}

export interface SendChatReplyPayload {
  message: string;
}

export interface PingMessage extends BaseUpstreamMessage {
  type: 'PING';
  payload: PingPayload;
}

export interface PingPayload {
  timestamp: string;
}

/* --------------------------------------------------------------------------
   Estado do cliente WebSocket.
   -------------------------------------------------------------------------- */

export interface LiveSocketState {
  connected: boolean;
  connecting: boolean;
  reconnecting: boolean;
  authenticated: boolean;
  client_id: string | null;
  display_name: string | null;
  session_code: string | null;
  role: LiveClientRole | null;
  last_ping: number | null;
  last_pong: number | null;
  error: string | null;
}

/* --------------------------------------------------------------------------
   Estado da sessão ao vivo (sincronizado com o servidor).
   -------------------------------------------------------------------------- */

export interface LiveSessionState {
  campaign_id: string | null;
  campaign_name: string | null;
  active_scene: ProjectionScene;
  sync_gm_camera: boolean;
  show_initiative_bar: boolean;
  enemy_hp_visibility: 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS';
  current_round: number | null;
  current_turn_index: number | null;
  active_combatant_id: string | null;
  combatants: SanitizedCombatantDto[];
  fog_of_war: SanitizedFogOfWarDto | null;
  connected_clients: number;
}
