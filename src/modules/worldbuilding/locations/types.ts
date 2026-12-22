/* ============================================================================
   DungeonMaster — Tipos de Lugares (Passo 20/50)
   Contratos TypeScript espelhando o backend Rust da Wiki de Worldbuilding
   com árvore hierárquica, hidratação de residentes e vínculo com mapas regionais.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Tipo de lugar na hierarquia geográfica.
   -------------------------------------------------------------------------- */

export type LocationType =
  | 'CONTINENTE'
  | 'REINO_NACAO'
  | 'CIDADE'
  | 'VILA'
  | 'MASMORRA_RUINA'
  | 'ESTABELECIMENTO_TAVERNA'
  | 'PONTO_INTERESSE';

export const LOCATION_TYPES: Record<LocationType, { label: string; icon: string }> = {
  CONTINENTE: { label: 'Continente', icon: 'game-icons:globe' },
  REINO_NACAO: { label: 'Reino / Nação', icon: 'game-icons:crown' },
  CIDADE: { label: 'Cidade', icon: 'game-icons:city' },
  VILA: { label: 'Vila', icon: 'game-icons:village' },
  MASMORRA_RUINA: { label: 'Masmorra / Ruína', icon: 'game-icons:skull' },
  ESTABELECIMENTO_TAVERNA: { label: 'Estabelecimento / Taverna', icon: 'game-icons:tavern' },
  PONTO_INTERESSE: { label: 'Ponto de Interesse', icon: 'game-icons:map-marker' },
};

/* --------------------------------------------------------------------------  
   NPC residente hidratado (character_sheets + npcs_metadata).
   -------------------------------------------------------------------------- */

export type NpcStatus = 'alive' | 'dead';

export interface ResidentNpc {
  id: string;
  name: string;
  player_name: string | null;
  portrait_path: string | null;
  token_path: string | null;
  occupation: string | null;
  status: NpcStatus;
}

/* --------------------------------------------------------------------------  
   Missão relacionada a um lugar.
   -------------------------------------------------------------------------- */

export interface LinkedQuest {
  id: string;
  title: string;
  status: string;
}

/* --------------------------------------------------------------------------  
   Mapa regional associado (vínculo bidirecional).
   -------------------------------------------------------------------------- */

export interface LinkedRegionalMap {
  id: string;
  name: string;
  thumbnail_path: string | null;
}

/* --------------------------------------------------------------------------  
   Nó da árvore hierárquica de lugares.
   -------------------------------------------------------------------------- */

export interface LocationTreeNode {
  id: string;
  campaign_id: string;
  parent_location_id: string | null;
  name: string;
  location_type: LocationType;
  icon_name: string | null;
  child_count: number;
  resident_npc_count: number;
  children: LocationTreeNode[];
}

/* --------------------------------------------------------------------------  
   Resumo de lugar para listagem plana.
   -------------------------------------------------------------------------- */

export interface LocationSummary {
  id: string;
  campaign_id: string;
  parent_location_id: string | null;
  name: string;
  location_type: LocationType;
  icon_name: string | null;
  child_count: number;
  resident_npc_count: number;
  linked_regional_map_id: string | null;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Entidade pura de domínio: um lugar da campanha.
   -------------------------------------------------------------------------- */

export interface Location {
  id: string;
  campaign_id: string;
  parent_location_id: string | null;
  name: string;
  location_type: LocationType;
  icon_name: string | null;
  banner_image_path: string | null;
  climate_atmosphere: string | null;
  gm_secrets: string | null;
  arrival_narration: string | null;
  description: string | null;
  government_economy: string | null;
  linked_regional_map_id: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Página da wiki de lugar completamente hidratada.
   -------------------------------------------------------------------------- */

export interface LocationDetails {
  location: Location;
  ancestors: LocationSummary[];
  children: LocationSummary[];
  resident_npcs: ResidentNpc[];
  linked_quests: LinkedQuest[];
  linked_regional_map: LinkedRegionalMap | null;
}

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface CreateLocationCommand {
  campaign_id: string;
  parent_location_id: string | null;
  name: string;
  location_type: string;
  icon_name?: string;
  banner_image_path?: string;
  climate_atmosphere?: string;
  gm_secrets?: string;
  arrival_narration?: string;
  description?: string;
  government_economy?: string;
  linked_regional_map_id?: string;
}

export interface UpdateLocationCommand {
  id: string;
  parent_location_id?: string | null;
  name?: string;
  location_type?: string;
  icon_name?: string | null;
  banner_image_path?: string | null;
  climate_atmosphere?: string | null;
  gm_secrets?: string | null;
  arrival_narration?: string | null;
  description?: string | null;
  government_economy?: string | null;
  linked_regional_map_id?: string | null;
}

export interface DeleteLocationCommand {
  id: string;
}

export interface GetLocationCommand {
  id: string;
}

export interface GetLocationDetailsCommand {
  location_id: string;
}

/* --------------------------------------------------------------------------  
   Respostas via IPC.
   -------------------------------------------------------------------------- */

export interface CreateLocationResponse {
  location: Location;
}

export interface GetLocationResponse {
  location: Location;
}

export interface ListLocationsTreeResponse {
  locations: LocationTreeNode[];
}

export interface ListLocationsFlatResponse {
  locations: LocationSummary[];
}

export interface UpdateLocationResponse {
  location: Location;
}

export interface GetLocationDetailsResponse {
  details: LocationDetails;
}

export interface DeleteLocationResponse {
  id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Filtros de listagem.
   -------------------------------------------------------------------------- */

export interface ListLocationsFilters {
  location_type?: LocationType;
  query?: string;
}

/* --------------------------------------------------------------------------  
   Erro de domínio.
   -------------------------------------------------------------------------- */

export interface DmError {
  code: string;
  message: string;
}

/* --------------------------------------------------------------------------  
   Abas da página de lugar.
   -------------------------------------------------------------------------- */

export type LocationTab = 'descricao' | 'habitantes' | 'missoes' | 'segredos';

export const LOCATION_TABS: Record<LocationTab, { label: string; icon: string }> = {
  descricao: { label: 'Descrição', icon: 'game-icons:scroll-open' },
  habitantes: { label: 'Habitantes', icon: 'game-icons:group' },
  missoes: { label: 'Missões', icon: 'game-icons:quest-flag' },
  segredos: { label: 'Segredos do Mestre', icon: 'game-icons:book-secret' },
};
