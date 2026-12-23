/* ============================================================================
   DungeonMaster — Persistence Barrel (Passo 45/50)
   Exportações do registro de autosaves pendentes e restaurador de sessão.
   ============================================================================ */

export {
  PendingSaveRegistry,
  getPendingSaveRegistry,
  destroyPendingSaveRegistry,
  type FlushFn,
} from './pendingSaveRegistry';

export {
  SessionStateRestorer,
  getSessionStateRestorer,
  destroySessionStateRestorer,
  type SessionState,
  type CameraState,
} from './sessionStateRestorer';
