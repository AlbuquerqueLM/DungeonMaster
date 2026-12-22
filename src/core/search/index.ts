/* ============================================================================
   DungeonMaster — Search Module Barrel (Passo 09/50)
   ============================================================================ */

export type {
  SearchResultDto,
  GlobalSearchCommand,
  GlobalSearchResponse,
  FocusTarget,
  SearchFilter,
} from './types';

export { SEARCH_FILTER_CONTENT_TYPES_VALUE, SEARCH_ICONS_VALUE } from './types';

export { globalSearch } from './ipc';
