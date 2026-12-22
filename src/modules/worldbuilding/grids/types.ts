/* ============================================================================
   DungeonMaster — Tipos de Grids Táticos (Passo 22/50)
   Contratos TypeScript espelhando o backend Rust de cartografia para
   grids táticos de combate, com configuração de malha, escala, exploração
   e iluminação ambiente.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Tipo de malha tática.
   -------------------------------------------------------------------------- */

export type GridType = 'SQUARE' | 'HEX_POINTY' | 'HEX_FLAT' | 'NONE';

export const GRID_TYPES: Record<GridType, { label: string; icon: string }> = {
  SQUARE: { label: 'Quadrada', icon: 'game-icons:grid' },
  HEX_POINTY: { label: 'Hexagonal (Vértice)', icon: 'game-icons:cell' },
  HEX_FLAT: { label: 'Hexagonal (Lado)', icon: 'game-icons:cell' },
  NONE: { label: 'Sem Malha', icon: 'game-icons:eraser' },
};

/* --------------------------------------------------------------------------  
   Modo de exploração do grid.
   -------------------------------------------------------------------------- */

export type ExplorationMode = 'OPEN_ALL' | 'FOG_OF_WAR';

export const EXPLORATION_MODES: Record<ExplorationMode, { label: string }> = {
  OPEN_ALL: { label: 'Mapa Aberto (Visível a Todos)' },
  FOG_OF_WAR: { label: 'Névoa de Guerra (Exploração)' },
};

/* --------------------------------------------------------------------------  
   Iluminação ambiente.
   -------------------------------------------------------------------------- */

export type AmbientLight = 'BRIGHT_DAY' | 'DIM_TWILIGHT' | 'PITCH_DARK';

export const AMBIENT_LIGHTS: Record<AmbientLight, { label: string }> = {
  BRIGHT_DAY: { label: 'Dia Claro' },
  DIM_TWILIGHT: { label: 'Penumbra' },
  PITCH_DARK: { label: 'Escuridão Total' },
};

/* --------------------------------------------------------------------------  
   Configuração matemática e visual do grid (grid_config_json).
   -------------------------------------------------------------------------- */

export interface GridConfig {
  grid_type: GridType;
  cell_size_px: number;
  offset_x_px: number;
  offset_y_px: number;
  line_color: string;
  line_opacity: number;
  scale_per_cell: number;
  scale_unit: string;
  exploration_mode: ExplorationMode;
  ambient_light: AmbientLight;
}

export const DEFAULT_GRID_CONFIG: GridConfig = {
  grid_type: 'SQUARE',
  cell_size_px: 70,
  offset_x_px: 0,
  offset_y_px: 0,
  line_color: '#4B5563',
  line_opacity: 0.5,
  scale_per_cell: 1.5,
  scale_unit: 'metros',
  exploration_mode: 'FOG_OF_WAR',
  ambient_light: 'DIM_TWILIGHT',
};

/* --------------------------------------------------------------------------  
   Unidades de medida suportadas.
   -------------------------------------------------------------------------- */

export type ScaleUnit = 'metros' | 'pés' | 'jardas' | 'milhas' | 'km';

export const SCALE_UNITS: Record<ScaleUnit, { label: string }> = {
  metros: { label: 'Metros (m)' },
  pés: { label: 'Pés (ft)' },
  jardas: { label: 'Jardas (yd)' },
  milhas: { label: 'Milhas' },
  km: { label: 'Kilômetros (km)' },
};

/* --------------------------------------------------------------------------  
   Comando de upload de grid tático.
   -------------------------------------------------------------------------- */

export interface UploadTacticalGridCommand {
  campaign_id: string;
  name: string;
  image_bytes: number[];
  tags_json?: string;
}

export interface UploadTacticalGridResponse {
  map: WorldMap;
  tile_metadata: WorldTileMetadata;
}

/* --------------------------------------------------------------------------  
   Comando de duplicação de grid tático.
   -------------------------------------------------------------------------- */

export interface DuplicateTacticalGridCommand {
  map_id: string;
  new_name: string;
}

export interface DuplicateTacticalGridResponse {
  map: WorldMap;
}

/* --------------------------------------------------------------------------  
   Comando de atualização de configuração de grid.
   -------------------------------------------------------------------------- */

export interface UpdateGridConfigCommand {
  map_id: string;
  grid_config_json: string;
}

export interface UpdateGridConfigResponse {
  map: WorldMap;
}

/* --------------------------------------------------------------------------  
   Filtros de listagem de grids táticos.
   -------------------------------------------------------------------------- */

export interface ListTacticalGridsFilters {
  grid_type?: GridType;
  exploration_mode?: ExplorationMode;
  ambient_light?: AmbientLight;
}

/* --------------------------------------------------------------------------  
   Resposta de listagem de grids táticos.
   -------------------------------------------------------------------------- */

export interface ListTacticalGridsResponse {
  maps: WorldMapSummary[];
}

/* --------------------------------------------------------------------------  
   Comando de criação de grid tático vazio.
   -------------------------------------------------------------------------- */

export interface CreateTacticalGridCommand {
  campaign_id: string;
  name: string;
  map_type: string;
  image_path: string;
  width_px: number;
  height_px: number;
}

export interface CreateTacticalGridResponse {
  map: WorldMap;
}

/* --------------------------------------------------------------------------  
   Re-exporta tipos do world-map com alias para evitar conflito com
   Map built-in do TypeScript.
   -------------------------------------------------------------------------- */

export type WorldMap = import('../world-map/types').Map;
export type WorldMapSummary = import('../world-map/types').MapSummary;
export type WorldMapType = import('../world-map/types').MapType;
export type WorldTileMetadata = import('../world-map/types').TileMetadata;
export type WorldScaleConfig = import('../world-map/types').ScaleConfig;

/* --------------------------------------------------------------------------  
   Tipo de segmento de parede vetorial.
   -------------------------------------------------------------------------- */

export type WallType = 'SOLID_WALL' | 'DOOR' | 'WINDOW_OR_GRATE' | 'TERRAIN_WALL';

export const WALL_TYPES: Record<WallType, { label: string; icon: string }> = {
  SOLID_WALL: { label: 'Parede Sólida', icon: 'game-icons:wall' },
  DOOR: { label: 'Porta', icon: 'game-icons:door' },
  WINDOW_OR_GRATE: { label: 'Janela / Grade', icon: 'game-icons:fence' },
  TERRAIN_WALL: { label: 'Parede de Terreno', icon: 'game-icons:rock' },
};

/* --------------------------------------------------------------------------  
   Estado de porta.
   -------------------------------------------------------------------------- */

export type DoorState = 'CLOSED' | 'OPEN' | 'LOCKED';

export const DOOR_STATES: Record<DoorState, { label: string }> = {
  CLOSED: { label: 'Fechada' },
  OPEN: { label: 'Aberta' },
  LOCKED: { label: 'Trancada' },
};

/* --------------------------------------------------------------------------  
   Modo de propagação de luz.
   -------------------------------------------------------------------------- */

export type LightTransportMode = 'OMNIDIRECTIONAL' | 'CONE' | 'RAY';

export const LIGHT_TRANSPORT_MODES: Record<LightTransportMode, { label: string }> = {
  OMNIDIRECTIONAL: { label: 'Todas as direções' },
  CONE: { label: 'Cone (spotlight)' },
  RAY: { label: 'Feixe (linha)' },
};

/* --------------------------------------------------------------------------  
   Modo de animação de luz.
   -------------------------------------------------------------------------- */

export type LightAnimation = 'NONE' | 'FLICKER' | 'PULSE' | 'STROBE';

export const LIGHT_ANIMATIONS: Record<LightAnimation, { label: string }> = {
  NONE: { label: 'Estática' },
  FLICKER: { label: 'Cintilante' },
  PULSE: { label: 'Pulsante' },
  STROBE: { label: 'Estroboscópica' },
};

/* --------------------------------------------------------------------------  
   Segmento de parede vetorial.
   -------------------------------------------------------------------------- */

export interface WallSegment {
  id: string;
  map_id: string;
  wall_type: WallType;
  door_state: DoorState | null;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness_px: number;
  is_active: boolean;
  gm_notes: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Fonte de luz dinâmica.
   -------------------------------------------------------------------------- */

export interface LightSource {
  id: string;
  map_id: string;
  name: string;
  x: number;
  y: number;
  transport_mode: LightTransportMode;
  bright_radius_px: number;
  dim_radius_px: number;
  color: string;
  bright_intensity: number;
  dim_intensity: number;
  cone_angle_deg: number | null;
  cone_direction_deg: number | null;
  animation: LightAnimation;
  animation_speed: number;
  is_active: boolean;
  carrier_token_id: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Configuração de Fog of War (armazenada em fog_of_war_json).
   -------------------------------------------------------------------------- */

export interface FogOfWarConfig {
  exploration_mode: ExplorationMode;
  ambient_light: AmbientLight;
  default_vision_radius_px: number;
  tokens_emit_light: boolean;
  gm_only_full_vision: boolean;
  unexplored_color: string;
  explored_color: string;
  fog_opacity: number;
  wall_segments: WallSegment[];
  light_sources: LightSource[];
}

export const DEFAULT_FOG_OF_WAR_CONFIG: FogOfWarConfig = {
  exploration_mode: 'FOG_OF_WAR',
  ambient_light: 'DIM_TWILIGHT',
  default_vision_radius_px: 0,
  tokens_emit_light: false,
  gm_only_full_vision: true,
  unexplored_color: '#000000',
  explored_color: '#2a2a2a',
  fog_opacity: 0.85,
  wall_segments: [],
  light_sources: [],
};

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC (parede).
   -------------------------------------------------------------------------- */

export interface ListWallSegmentsCommand {
  map_id: string;
}

export interface ListWallSegmentsResponse {
  walls: WallSegment[];
}

export interface CreateWallSegmentCommand {
  map_id: string;
  wall_type: WallType;
  door_state: DoorState | null;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness_px?: number;
  is_active?: boolean;
  gm_notes?: string;
}

export interface CreateWallSegmentResponse {
  wall: WallSegment;
}

export interface UpdateWallSegmentCommand {
  id: string;
  wall_type?: WallType;
  door_state?: DoorState | null;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  thickness_px?: number;
  is_active?: boolean;
  gm_notes?: string;
}

export interface UpdateWallSegmentResponse {
  wall: WallSegment;
}

export interface DeleteWallSegmentCommand {
  id: string;
}

export interface DeleteWallSegmentResponse {
  id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC (luz).
   -------------------------------------------------------------------------- */

export interface ListLightSourcesCommand {
  map_id: string;
}

export interface ListLightSourcesResponse {
  lights: LightSource[];
}

export interface CreateLightSourceCommand {
  map_id: string;
  name: string;
  x: number;
  y: number;
  transport_mode: LightTransportMode;
  bright_radius_px: number;
  dim_radius_px: number;
  color: string;
  bright_intensity?: number;
  dim_intensity?: number;
  cone_angle_deg?: number;
  cone_direction_deg?: number;
  animation?: LightAnimation;
  animation_speed?: number;
  is_active?: boolean;
  carrier_token_id?: string;
}

export interface CreateLightSourceResponse {
  light: LightSource;
}

export interface UpdateLightSourceCommand {
  id: string;
  name?: string;
  x?: number;
  y?: number;
  transport_mode?: LightTransportMode;
  bright_radius_px?: number;
  dim_radius_px?: number;
  color?: string;
  bright_intensity?: number;
  dim_intensity?: number;
  cone_angle_deg?: number;
  cone_direction_deg?: number;
  animation?: LightAnimation;
  animation_speed?: number;
  is_active?: boolean;
  carrier_token_id?: string;
}

export interface UpdateLightSourceResponse {
  light: LightSource;
}

export interface DeleteLightSourceCommand {
  id: string;
}

export interface DeleteLightSourceResponse {
  id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Comando de atualização de fog e iluminação.
   -------------------------------------------------------------------------- */

export interface UpdateGridFogAndLightingCommand {
  map_id: string;
  fog_of_war_json: string;
}

export interface UpdateGridFogAndLightingResponse {
  map_id: string;
}
