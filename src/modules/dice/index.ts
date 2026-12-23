/* ============================================================================
   DungeonMaster — Módulo de Dados de Rolagem (Passo 40/50)
   ============================================================================ */

export type {
  DieRollResultDto,
  DiceRollResultDto,
  HuntersHuntedResultDto,
  AvatarLegendsResultDto,
  RuleSystemRollResultDto,
  DiceEvaluationResultDto,
  RollDiceCommandDto,
  RollDiceResponseDto,
  GetDiceHistoryCommandDto,
  GetDiceHistoryResponseDto,
  DiceRollHistoryEntryDto,
} from './types';

export { rollDice, getDiceHistory } from './ipc';

export { useDiceRollerStore } from './store';

export { GlobalDiceRollerWidget } from './components/GlobalDiceRollerWidget';
export { DiceRollerWidget } from './components/DiceRollerWidget';
