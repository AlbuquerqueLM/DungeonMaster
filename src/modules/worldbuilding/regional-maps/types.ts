/* ============================================================================
   DungeonMaster — Tipos de Mapas Regionais (Passo 19/50)
   Contratos TypeScript espelhando o backend Rust de cartografia para
   mapas regionais por campanha, vínculo bidirecional com locations,
   anotações do GM e templates de mapa do sistema de regras ativo.
   ============================================================================ */

import type {
  Map,
  MapSummary,
  MapType,
  MapPin,
  MapTerritory,
  MapRoute,
  MapAnnotationsDto,
  ScaleConfig,
  TileMetadata,
  DiscoveryStatus,
} from '../world-map/types';

/* --------------------------------------------------------------------------  
   Entidades espelhando o backend (Map, MapSummary já incluem
   linked_location_id / linked_location_name).
   -------------------------------------------------------------------------- */

export type RegionalMap = Map;
export type RegionalMapSummary = MapSummary;

/* --------------------------------------------------------------------------  
   DTO de criação de mapa regional.
   -------------------------------------------------------------------------- */

export interface CreateRegionalMapCommand {
  campaign_id: string;
  name: string;
  image_bytes: number[];
  linked_location_id?: string;
}

export interface CreateRegionalMapResponse {
  map: RegionalMap;
  tile_metadata: TileMetadata;
}

/* --------------------------------------------------------------------------  
   Vínculo mapa <-> localização (bidirecional).
   -------------------------------------------------------------------------- */

export interface LinkMapToLocationCommand {
  map_id: string;
  location_id: string | null;
}

export interface LinkMapToLocationResponse {
  map: RegionalMap;
}

export interface UpdateMapMetadataCommand {
  map_id: string;
  name: string;
}

export interface UpdateMapMetadataResponse {
  map: RegionalMap;
}

/* --------------------------------------------------------------------------  
   Localização (Wiki de Lugares) — espelha a tabela `locations`.
   Usada para preencher o seletor de vínculo bidirecional.
   -------------------------------------------------------------------------- */

export interface LocationSummary {
  id: string;
  campaign_id: string;
  name: string;
  description?: string | null;
  type?: string | null;
  linked_regional_map_id: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Template de mapa do sistema de regras ativo.
   Integração com useActiveRuleSystem para definir o template padrão
   de cada mapa regional conforme o sistema de RPG da campanha.
   -------------------------------------------------------------------------- */

export type MapTemplateType =
  | 'blank'
  | 'treasury_economy'
  | 'calendar_time_control'
  | 'random_encounters_d100'
  | 'xp_evolution';

export interface MapTemplate {
  type: MapTemplateType;
  label: string;
  description: string;
  icon: string;
  default_scale_config: ScaleConfig;
}

/* --------------------------------------------------------------------------  
   Estado de edição de anotações do mapa regional (pins, territórios, rotas).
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
   Sub-abas da tela de mapa regional.
   -------------------------------------------------------------------------- */

export type RegionalMapTab = 'mapa' | 'vinculos' | 'notas';

/* --------------------------------------------------------------------------  
   Dados de retrato/token de localização (estúdio de retrato/token).
   -------------------------------------------------------------------------- */

export interface LocationPortrait {
  id: string;
  location_id: string;
  portrait_path: string | null;
  token_path: string | null;
  thumbnail_path: string | null;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Filtros de listagem de mapas regionais.
   -------------------------------------------------------------------------- */

export interface ListRegionalMapsFilters {
  map_type?: MapType;
  location_id?: string;
}

/* --------------------------------------------------------------------------  
   Re-exporta tipos do world-map para conveniência do consumidor.
   -------------------------------------------------------------------------- */

export type {
  MapType,
  ScaleConfig,
  TileMetadata,
  DiscoveryStatus,
  MapPin,
  MapTerritory,
  MapRoute,
  MapAnnotationsDto,
};
