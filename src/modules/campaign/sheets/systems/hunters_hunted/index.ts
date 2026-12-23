/* ============================================================================
   DungeonMaster — Caçadores Caçados Barrel (Passo 42/50)
   Exportacoes do template de ficha e motor de regras Hunters Hunted V1–V3.
   ============================================================================ */

export type {
  HuntersHuntedCharacterInfo,
  HuntersHuntedAttribute,
  HuntersHuntedAttributeRating,
  HuntersHuntedSkill,
  HuntersHuntedSkillRating,
  HuntersHuntedBackground,
  HuntersHuntedBackgroundRating,
  HuntersHuntedVirtue,
  HuntersHuntedVirtueRating,
  HuntersHuntedNumina,
  HuntersHuntedNuminaPower,
  HuntersHuntedWillpower,
  HealthState,
  HealthDamageType,
  HuntersHuntedHealthBox,
  HuntersHuntedWeapon,
  HuntersHuntedSheetData,
  HuntersHuntedHealthPenalty,
  HuntersHuntedRollResult,
} from './types';

export {
  HUNTERS_HUNTED_ALL_ATTRIBUTES,
  HUNTERS_HUNTED_PHYSICAL_ATTRIBUTES,
  HUNTERS_HUNTED_SOCIAL_ATTRIBUTES,
  HUNTERS_HUNTED_MENTAL_ATTRIBUTES,
  HUNTERS_HUNTED_ATTRIBUTE_LABELS,
  HUNTERS_HUNTED_ALL_SKILLS,
  HUNTERS_HUNTED_TALENTS,
  HUNTERS_HUNTED_SKILLS,
  HUNTERS_HUNTED_KNOWLEDGES,
  HUNTERS_HUNTED_SKILL_LABELS,
  HUNTERS_HUNTED_BACKGROUNDS,
  HUNTERS_HUNTED_BACKGROUND_LABELS,
  HUNTERS_HUNTED_VIRTUES,
  HUNTERS_HUNTED_VIRTUE_LABELS,
  HEALTH_STATES,
  HEALTH_STATE_LABELS,
  HEALTH_DAMAGE_LABELS,
} from './types';

export {
  calculateHealthPenalty,
  cycleHealthBoxDamage,
  validateHealthBoxes,
  validateAttributeValue,
  validateSkillValue,
  validateVirtueValue,
  validateHumanityValue,
  validateWillpowerPermanent,
  validateWillpowerTemporary,
  validateTrueFaithValue,
  calculateAttributePointsSpent,
  calculateSkillPointsSpent,
  createDefaultHuntersHuntedSheetData,
  type HealthDamageType as HealthDamageTypeExport,
  type HealthState as HealthStateExport,
} from './huntersHuntedRulesEngine';

export { HuntersHuntedSheet } from './HuntersHuntedSheet';
