/* ============================================================================
   DungeonMaster — Batalha Atual Barrel (Passo 26/50)
   ============================================================================ */

export type {
  BattleStatus,
  BATTLE_STATUSES,
  CombatantFaction,
  COMBATANT_FACTIONS,
  BattleDoorState,
  Combatant,
  BattleDoorStateDto,
  ActiveBattleState,
  Battle,
  WorldMap,
  GetActiveBattleStateCommand,
  GetActiveBattleStateResponse,
  MoveCombatantTokenCommand,
  MoveCombatantTokenResponse,
  ToggleBattleDoorCommand,
  ToggleBattleDoorResponse,
  AddCombatantToActiveBattleCommand,
  AddCombatantResponse,
  RemoveCombatantFromBattleCommand,
  RemoveCombatantResponse,
  CombatantDto,
  GridPosition,
  RangeMeasurement,
} from './types';

export {
  getActiveBattleState,
  moveCombatantToken,
  toggleBattleDoor,
  addCombatantToActiveBattle,
  removeCombatantFromBattle,
} from './ipc';

export { useBattleStore } from './store';

export { BattleTacticalCanvas } from './components';
