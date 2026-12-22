/* ============================================================================
   DungeonMaster — Tipos de Mapas (Passo 17/50)
   Contratos TypeScript espelhando o backend Rust de cartografia (mapa mundi,
   mapas regionais e grids taticos).
   ============================================================================ */

export type MapType = 'WORLD' | 'REGIONAL' | 'TACTICAL_GRID';

export interface ScaleConfig {
  pixels_per_unit: number;
  unit_name: 'km' | 'milhas' | 'léguas';
  travel_speeds_json: string;
}

export interface MapMarker {
  id: string;
  label: string;
  x: number;
  y: number;
  marker_type: string;
  color?: string;
  created_at: string;
  updated_at: string;
}

export interface TileMetadata {
  cols: number;
  rows: number;
  tile_size: number;
  total_width_px: number;
  total_height_px: number;
  tile_dir: string;
}

export interface Map {
  id: string;
  campaign_id: string;
  name: string;
  map_type: MapType;
  image_path: string;
  width_px: number;
  height_px: number;
  scale_config_json: string;
  grid_config_json: string;
  fog_of_war_json: string;
  markers_json: string;
  tile_metadata_json: string | null;
  linked_location_id: string | null;
  linked_location_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface MapSummary {
  id: string;
  campaign_id: string;
  name: string;
  map_type: MapType;
  image_path: string;
  width_px: number;
  height_px: number;
  thumbnail_path: string | null;
  linked_location_id: string | null;
  linked_location_name: string | null;
  pin_count: number;
  updated_at: string;
}

export interface CreateMapCommand {
  campaign_id: string;
  name: string;
  map_type: string;
  image_path: string;
  width_px: number;
  height_px: number;
}

export interface CreateMapResponse {
  map: Map;
}

export interface GetMapResponse {
  map: Map;
}

export interface ListMapsResponse {
  maps: MapSummary[];
}

export interface UploadWorldMapCommand {
  campaign_id: string;
  map_name: string;
  image_bytes: number[];
}

export interface UploadWorldMapResponse {
  map: Map;
  tile_metadata: TileMetadata;
}

export interface UpdateMapScaleConfigCommand {
  map_id: string;
  scale_config_json: string;
}

export interface UpdateMapScaleConfigResponse {
  map: Map;
}

export interface UpdatePartyPositionCommand {
  map_id: string;
  x: number;
  y: number;
  current_location_id?: string;
}

export interface UpdatePartyPositionResponse {
  map_id: string;
  x: number;
  y: number;
  current_location_id: string | null;
}

export interface DeleteMapCommand {
  id: string;
}

export interface DeleteMapResponse {
  id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Mapas Regionais (Passo 19/50)
   -------------------------------------------------------------------------- */

export interface CreateRegionalMapCommand {
  campaign_id: string;
  name: string;
  image_bytes: number[];
  linked_location_id?: string;
}

export interface CreateRegionalMapResponse {
  map: Map;
  tile_metadata: TileMetadata;
}

export interface LinkMapToLocationCommand {
  map_id: string;
  location_id: string | null;
}

export interface LinkMapToLocationResponse {
  map: Map;
}

export interface UpdateMapMetadataCommand {
  map_id: string;
  name: string;
}

export interface UpdateMapMetadataResponse {
  map: Map;
}

export interface ListMapsFilters {
  map_type?: MapType;
}

/* --------------------------------------------------------------------------  
   Estado da camera do mapa (zoom, pan, viewport).
   -------------------------------------------------------------------------- */
export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
}

export const DEFAULT_CAMERA: CameraState = {
  x: 0,
  y: 0,
  zoom: 1,
  targetX: 0,
  targetY: 0,
  targetZoom: 1,
};

/* --------------------------------------------------------------------------  
   Metadados de um tile individual.
   -------------------------------------------------------------------------- */
export interface TileCoord {
  col: number;
  row: number;
}

/* --------------------------------------------------------------------------  
   Anotações do mapa (Passo 18/50)
   -------------------------------------------------------------------------- */

export type DiscoveryStatus = 'UNKNOWN' | 'RUMORED' | 'DISCOVERED' | 'VISITED';

export type TransportMode = 'foot' | 'forced_march' | 'mount' | 'cart' | 'ship' | 'custom';

export type TerrainModifier =
  'paved_road' | 'open_field' | 'forest_hills' | 'mountains_swamp' | 'custom';

export interface MapVertex {
  x: number;
  y: number;
}

export interface MapPin {
  id: string;
  label: string;
  x: number;
  y: number;
  marker_type: string;
  icon_name?: string;
  color?: string;
  discovery_status: DiscoveryStatus;
  linked_location_id?: string;
  gm_notes?: string;
  visible_to_players: boolean;
  created_at: string;
  updated_at: string;
}

export interface MapTerritory {
  id: string;
  name: string;
  faction_name?: string;
  fill_color?: string;
  border_color?: string;
  opacity?: number;
  vertices: MapVertex[];
  notes?: string;
  visible_to_players: boolean;
  created_at: string;
  updated_at: string;
}

export interface MapRoute {
  id: string;
  name: string;
  waypoints: MapVertex[];
  transport_mode: TransportMode;
  terrain_modifier: TerrainModifier;
  total_distance?: number;
  estimated_travel_hours?: number;
  created_at: string;
  updated_at: string;
}

export interface MapAnnotationsDto {
  pins: MapPin[];
  territories: MapTerritory[];
  saved_routes: MapRoute[];
}

/* --------------------------------------------------------------------------  
   Constantes de cálculo de viagem (Passo 18/50)
   -------------------------------------------------------------------------- */

export const TRANSPORT_MODES: Record<
  TransportMode,
  { label: string; baseSpeed: number } // unidades por hora
> = {
  foot: { label: 'A Pé', baseSpeed: 4 },
  forced_march: { label: 'Marcha Forçada', baseSpeed: 6 },
  mount: { label: 'Cavalo / Montaria', baseSpeed: 8 },
  cart: { label: 'Carroça / Caravana', baseSpeed: 4 },
  ship: { label: 'Navio à Vela', baseSpeed: 10 },
  custom: { label: 'Personalizado', baseSpeed: 5 },
};

export const TERRAIN_MODIFIERS: Record<TerrainModifier, { label: string; multiplier: number }> = {
  paved_road: { label: 'Estrada Pavimentada', multiplier: 1.0 },
  open_field: { label: 'Planície / Campo Aberto', multiplier: 0.85 },
  forest_hills: { label: 'Floresta Densa / Colinas', multiplier: 0.6 },
  mountains_swamp: { label: 'Montanhas / Pântano', multiplier: 0.4 },
  custom: { label: 'Personalizado', multiplier: 1.0 },
};

export const HOURS_PER_TRAVEL_DAY = 8;

/* --------------------------------------------------------------------------  
   Comando de salvamento de anotações (Passo 18/50)
   -------------------------------------------------------------------------- */

export interface SaveMapAnnotationsCommand {
  map_id: string;
  pins: MapPin[];
  territories: MapTerritory[];
  saved_routes: MapRoute[];
}

export interface SaveMapAnnotationsResponse {
  map_id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Estado da ferramenta de medição de viagem (Passo 18/50)
   -------------------------------------------------------------------------- */

export interface TravelRulerState {
  active: boolean;
  waypoints: MapVertex[];
  totalDistance: number; // em unidades do mundo (ex: km)
  estimatedHours: number;
  transportMode: TransportMode;
  terrainModifier: TerrainModifier;
  customSpeed: number;
  customTerrainMultiplier: number;
}

/* --------------------------------------------------------------------------  
   Estado da ferramenta de demarcação de território (Passo 18/50)
   -------------------------------------------------------------------------- */

export interface TerritoryToolState {
  active: boolean;
  vertices: MapVertex[];
  territoryName: string;
  factionName: string;
}

/* --------------------------------------------------------------------------  
   Controle de camadas (Passo 18/50)
   -------------------------------------------------------------------------- */

export type MapLayer =
  'party' | 'visited' | 'unvisited' | 'territories' | 'routes' | 'secret_notes';

export interface LayerVisibility {
  party: boolean;
  visited: boolean;
  unvisited: boolean;
  territories: boolean;
  routes: boolean;
  secret_notes: boolean;
}

export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  party: true,
  visited: true,
  unvisited: true,
  territories: true,
  routes: true,
  secret_notes: false,
};
