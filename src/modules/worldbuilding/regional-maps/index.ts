/* ============================================================================
   DungeonMaster — Mapa Regionais Barrel (Passo 19/50)
   ============================================================================ */

export type {
  RegionalMap,
  RegionalMapSummary,
  CreateRegionalMapCommand,
  CreateRegionalMapResponse,
  LinkMapToLocationCommand,
  LinkMapToLocationResponse,
  UpdateMapMetadataCommand,
  UpdateMapMetadataResponse,
  LocationSummary,
  MapTemplate,
  MapTemplateType,
  SaveMapAnnotationsCommand,
  SaveMapAnnotationsResponse,
  RegionalMapTab,
  LocationPortrait,
  ListRegionalMapsFilters,
  MapType,
  ScaleConfig,
  TileMetadata,
  DiscoveryStatus,
  MapPin,
  MapTerritory,
  MapRoute,
  MapAnnotationsDto,
} from './types';

export { listRegionalMaps, createRegionalMap, linkMapToLocation, updateMapMetadata } from './ipc';

export { useRegionalMapStore } from './store';

export {
  RegionalMapFileManager,
  RegionalMapCanvas,
  LocationLinkPanel,
  MapAnnotationsPanel,
  CreateRegionalMapModal,
} from './components';
