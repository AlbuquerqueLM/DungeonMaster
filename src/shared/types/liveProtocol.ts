/* ============================================================================
   DungeonMaster — Tipos de Protocolo Live (Passo 33/50)
   Contratos TypeScript espelhando o backend Rust para o protocolo de
   sincronização de estado em tempo real via WebSocket (Modo Live / VTT).
   ============================================================================ */

/* --------------------------------------------------------------------------
   Versão do protocolo.
   -------------------------------------------------------------------------- */

export const LIVE_PROTOCOL_VERSION: number = 1;

/* --------------------------------------------------------------------------
   Mensagens Server -> Client (Downstream).
   Espelha o enum Rust DownstreamMessage com #[serde(tag = "type", content = "payload")].
   -------------------------------------------------------------------------- */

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
  | ClientEventMessage;

export interface BaseDownstreamMessage {
  type: DownstreamMessageType;
}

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
  | 'CLIENT_EVENT';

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
}

export interface MediaOverlayClearMessage extends BaseDownstreamMessage {
  type: 'MEDIA_OVERLAY_CLEAR';
  payload: MediaOverlayClearPayload;
}

export interface MediaOverlayClearPayload {
  overlay_id: string;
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
   DTOs Sanitizados (saída do LivePayloadSanitizer no backend).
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

export type EnemyHpVisibility = 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS';

export interface LivePayloadSanitizerConfig {
  enemy_hp_visibility: EnemyHpVisibility;
}

/* --------------------------------------------------------------------------
   Mensagens Client -> Server (Upstream).
   -------------------------------------------------------------------------- */

export type UpstreamMessage =
  ClientIdentifyMessage | RequestMoveTokenMessage | SendChatReplyMessage | PingMessage;

export type UpstreamMessageType =
  'CLIENT_IDENTIFY' | 'REQUEST_MOVE_TOKEN' | 'SEND_CHAT_REPLY' | 'PING';

export interface BaseUpstreamMessage {
  type: UpstreamMessageType;
}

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
