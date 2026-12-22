/* ============================================================================
   DungeonMaster — Sistema AD&D 2E Barrel (Passo 16/50)
   Exportacoes do template de ficha Advanced Dungeons & Dragons 2E.
   ============================================================================ */

export type {
  Add2eAttributes,
  Add2eCombat,
  Add2eSavingThrow,
  SavingThrowKey,
  WeaponType,
  Add2eWeapon,
  ProficiencyType,
  Add2eProficiency,
  Add2eThiefSkills,
  SpellType,
  Add2eSpellSlot,
  Add2eSpell,
  Add2eSpellbook,
  Add2eCoinage,
  Add2eEquipment,
  EncumbranceState,
  Add2eInventory,
  Add2eCharacterInfo,
  Add2eSheetData,
  StrengthAdjustments,
  DexterityAdjustments,
  ConstitutionAdjustments,
  IntelligenceAdjustments,
  WisdomAdjustments,
  CharismaAdjustments,
  Add2eRulesCalculated,
} from './types';

export { SAVING_THROW_KEYS, SAVING_THROW_LABELS, WEAPON_TYPES, THIEF_SKILL_LABELS } from './types';

export {
  calculateStrengthAdjustments,
  calculateDexterityAdjustments,
  calculateConstitutionAdjustments,
  calculateIntelligenceAdjustments,
  calculateWisdomAdjustments,
  calculateCharismaAdjustments,
  calculateAllAdjustments,
  calculateAC,
  calculateTHAC0,
  calculateEncumbrance,
  calculateInventoryWeight,
} from './add2eRulesEngine';

export { Add2eCharacterSheet } from './Add2eCharacterSheet';
