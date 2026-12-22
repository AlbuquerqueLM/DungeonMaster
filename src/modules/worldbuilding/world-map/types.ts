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
