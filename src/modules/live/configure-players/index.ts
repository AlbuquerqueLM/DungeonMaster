/* ============================================================================
   DungeonMaster — Módulo Configurar Jogadores (Passo 38/50)
   ============================================================================ */

export type {
  LiveClientRole,
  LIVE_CLIENT_ROLES,
  ConnectedClientWithRole,
  CharacterSheetSummary,
  AssignLiveClientRoleCommand,
  AssignLiveClientRoleResponse,
  ResetCombatantTurnMovementCommand,
  ResetCombatantTurnMovementResponse,
  GlobalMovementSettings,
  MOVEMENT_PRESETS,
} from './types';

export { assignLiveClientRole, resetCombatantTurnMovement } from './ipc';

export { useConfigurePlayersStore } from './store';

export { ConfigurePlayersPage } from './components';
