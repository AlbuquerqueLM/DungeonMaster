/* ============================================================================
   DungeonMaster — Search Types (Passo 09/50)
   Tipos TypeScript para busca global no índice FTS5 via IPC.
   ============================================================================ */

/// Resultado individual de busca global.
export interface SearchResultDto {
  content_type:
    'campaign' | 'character' | 'npc' | 'location' | 'quest' | 'narration' | 'spreadsheet' | 'map';
  entity_id: string;
  campaign_id: string;
  title: string;
  snippet: string; // destacado com <mark>
  bm25_score: number;
}

/// Comando de busca global via IPC.
export interface GlobalSearchCommand {
  campaign_id: string;
  query: string;
  entity_filters?: string[]; // filtro por content_type
  limit?: number;
}

/// Resposta da busca global.
export interface GlobalSearchResponse {
  results: SearchResultDto[];
  total: number;
}

/// Tipo de alvo de navegação para deep-linking entre módulos.
export interface FocusTarget {
  tabId: string;
  entityType:
    | 'campaign'
    | 'character'
    | 'npc'
    | 'location'
    | 'quest'
    | 'narration'
    | 'spreadsheet'
    | 'map'
    | null;
  entityId: string | null;
  openDrawer?: boolean;
}

/// Filtros rápidos disponíveis no Command Palette.
export type SearchFilter =
  'all' | 'npcs' | 'locations' | 'characters' | 'quests' | 'narrations' | 'maps';

/// Mapeamento de filtro para content_type do FTS5 (valor).
export const SEARCH_FILTER_CONTENT_TYPES_VALUE: Record<SearchFilter, string[]> = {
  all: [],
  npcs: ['npc'],
  locations: ['location'],
  characters: ['character'],
  quests: ['quest'],
  narrations: ['narration'],
  maps: ['map'],
};

/// Ícones RPG por content_type (valor).
export const SEARCH_ICONS_VALUE: Record<string, string> = {
  campaign: 'game-icons:castle',
  character: 'game-icons:character',
  npc: 'game-icons:hooded-figure',
  location: 'game-icons:village',
  quest: 'game-icons:quest-flag',
  narration: 'game-icons:node-tree',
  spreadsheet: 'tabler:table',
  map: 'game-icons:world',
};
