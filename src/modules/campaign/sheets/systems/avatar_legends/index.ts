/* ============================================================================
   DungeonMaster — Avatar Legends Barrel (Passo 42/50)
   Exportacoes do template de ficha e motor de regras Avatar Legends: The
   Roleplaying Game (PbtA).
   ============================================================================ */

export type {
  AvatarLegendsCharacterInfo,
  AvatarLegendsTraining,
  AvatarLegendsTrainingSelection,
  AvatarLegendsStat,
  AvatarLegendsStatRating,
  AvatarLegendsFatigue,
  AvatarLegendsCondition,
  AvatarLegendsConditionState,
  AvatarLegendsBalance,
  AvatarLegendsMove,
  AvatarLegendsStance,
  AvatarLegendsMastery,
  AvatarLegendsCombatTechnique,
  AvatarLegendsConnection,
  AvatarLegendsSheetData,
  AvatarLegendsRollOutcome,
  AvatarLegendsRollEvaluation,
} from './types';

export {
  AVATAR_LEGENDS_TRAININGS,
  AVATAR_LEGENDS_TRAINING_LABELS,
  AVATAR_LEGENDS_TRAINING_ICONS,
  AVATAR_LEGENDS_STATS,
  AVATAR_LEGENDS_STAT_LABELS,
  AVATAR_LEGENDS_STAT_DESCRIPTIONS,
  AVATAR_LEGENDS_CONDITIONS,
  AVATAR_LEGENDS_CONDITION_LABELS,
  AVATAR_LEGENDS_CONDITION_PENALTIES,
  AVATAR_LEGENDS_STANCES,
  AVATAR_LEGENDS_STANCE_LABELS,
  AVATAR_LEGENDS_MASTERY_LABELS,
} from './types';

export {
  evaluateAvatarLegendsRoll,
  roll2d6,
  evaluateStatRoll,
  validateBalanceValue,
  validateFatigueValue,
  validateStatValue,
  isOutOfBalance,
  balanceDistanceFromCenter,
  countActiveConditions,
  hasAnyCondition,
  createDefaultAvatarLegendsSheetData,
  parseAvatarLegendsSheetData,
  type AvatarLegendsRollEvaluation as AvatarLegendsRollEvaluationExport,
} from './avatarLegendsRulesEngine';

export { AvatarLegendsSheet } from './AvatarLegendsSheet';
