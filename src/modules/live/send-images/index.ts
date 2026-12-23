/* ============================================================================
   DungeonMaster — Módulo Envio de Imagens (Passo 36/50)
   ============================================================================ */

export type {
  LiveImageTransitionType,
  LiveImageDisplayMode,
  LiveImageOverlayConfigDto,
  ActiveImageOverlay,
  RecentHandoutEntry,
  PushLiveImageOverlayCommand,
  PushLiveImageOverlayResponse,
  ClearLiveImageOverlayCommand,
  ClearLiveImageOverlayResponse,
  ListRecentHandoutsCommand,
  ListRecentHandoutsResponse,
  DEFAULT_IMAGE_OVERLAY_CONFIG,
  DURATION_PRESETS,
  TRANSITION_OPTIONS,
} from './types';

export { pushLiveImageOverlay, clearLiveImageOverlay, listRecentHandouts } from './ipc';

export { useSendImagesStore } from './store';

export { SendImagesPage } from './components';
export { LiveMediaOverlayStage } from './components';
