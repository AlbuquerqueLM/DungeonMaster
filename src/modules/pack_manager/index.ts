/* ============================================================================
   DungeonMaster — Empacotador de Campanhas (.dmpack) Barrel (Passo 41/50)
   ============================================================================ */

export type {
  DmpackCampaignMeta,
  DmpackEntityCounts,
  DmpackInspectResult,
  DmpackProgressEvent,
  ExportCampaignDmpackCommandDto,
  ExportCampaignDmpackResponseDto,
  ImportCampaignDmpackCommandDto,
  ImportCampaignDmpackResponseDto,
  InspectDmpackCommandDto,
  InspectDmpackResponseDto,
  DmpackOperationKind,
  DmpackOperationState,
  DMPACK_SCHEMA_VERSION,
  DMPACK_FILE_EXTENSION,
} from './types';

export {
  exportCampaignDmpack,
  inspectDmpackFile,
  importCampaignDmpack,
  listenDmpackProgress,
  type DmpackProgressListener,
} from './ipc';

export { usePackManagerStore, type PackManagerState } from './store';
export { ExportDmpackButton } from './components/ExportDmpackButton';
export { ImportDmpackModal } from './components/ImportDmpackModal';
