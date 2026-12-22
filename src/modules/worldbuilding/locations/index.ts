/* ============================================================================
   DungeonMaster — Mapa de Lugares Barrel (Passo 20/50)
   ============================================================================ */

export type {
  Location,
  LocationSummary,
  LocationTreeNode,
  LocationDetails,
  ResidentNpc,
  LinkedQuest,
  LinkedRegionalMap,
  LocationType,
  NpcStatus,
  CreateLocationCommand,
  UpdateLocationCommand,
  DeleteLocationCommand,
  GetLocationCommand,
  GetLocationDetailsCommand,
  CreateLocationResponse,
  GetLocationResponse,
  ListLocationsTreeResponse,
  ListLocationsFlatResponse,
  UpdateLocationResponse,
  GetLocationDetailsResponse,
  DeleteLocationResponse,
  ListLocationsFilters,
  DmError,
  LocationTab,
  LOCATION_TYPES,
  LOCATION_TABS,
} from './types';

export {
  listLocationsTree,
  listLocationsFlat,
  getLocation,
  createLocation,
  updateLocation,
  deleteLocation,
  getLocationDetails,
} from './ipc';

export { useLocationStore } from './store';

export {
  LocationTreeBrowser,
  ResidentNpcsPanel,
  ReadAloudBox,
  LocationCreateModal,
  LocationsWikiPage,
} from './components';
