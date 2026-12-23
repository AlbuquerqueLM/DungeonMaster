/* ============================================================================
   DungeonMaster — Módulo Visão do Espectador (Passo 34/50)
   ============================================================================ */

export type {
  ProjectionScene,
  PROJECTION_SCENES,
  LiveProjectionConfigDto,
  OpenSpectatorWindowCommand,
  OpenSpectatorWindowResponse,
  CloseSpectatorWindowCommand,
  CloseSpectatorWindowResponse,
  GetSpectatorWindowStatusCommand,
  GetSpectatorWindowStatusResponse,
  SetLiveProjectionConfigCommand,
  SetLiveProjectionConfigResponse,
  MonitorInfo,
} from './types';

export {
  openSpectatorWindow,
  closeSpectatorWindow,
  getSpectatorWindowStatus,
  setLiveProjectionConfig,
} from './ipc';

export { useSpectatorStore } from './store';

export { SpectatorViewportApp } from './components';
export { SpectatorControlPage } from './components';
