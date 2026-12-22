/* ============================================================================
   DungeonMaster — Motor de Regras AD&D 2E (Passo 16/50)
   Modulo puro, deterministico e 100% testado contendo as tabelas oficiais do
   Player's Handbook (2nd Edition) para calculo automatico em tempo real.
   Nao depende de React, DOM ou qualquer efeito colateral.
   ============================================================================ */

import type {
  Add2eAttributes,
  Add2eCombat,
  Add2eRulesCalculated,
  StrengthAdjustments,
  DexterityAdjustments,
  ConstitutionAdjustments,
  IntelligenceAdjustments,
  WisdomAdjustments,
  CharismaAdjustments,
} from './types';

/* ============================================================================
   TABELAS DE FORCA (Strength 3-25 + Forca Excepcional 18/01 a 18/00)
   Colunas: score | hit_prob | dmg_adj | weight_allow | max_press | open_door | bend_bars
   Fonte: PHB 2e, Tabela de Forca
   ============================================================================ */

const STRENGTH_TABLE: Array<{
  score: number | '18/01-50' | '18/51-75' | '18/76-90' | '18/91-99' | '18/00';
  hit_prob: number;
  dmg_adj: number;
  weight_allow: number;
  max_press: number;
  open_door: number;
  bend_bars: number;
}> = [
  {
    score: 3,
    hit_prob: -3,
    dmg_adj: -1,
    weight_allow: 50,
    max_press: 25,
    open_door: 1,
    bend_bars: 1,
  },
  {
    score: 4,
    hit_prob: -2,
    dmg_adj: -1,
    weight_allow: 60,
    max_press: 30,
    open_door: 1,
    bend_bars: 2,
  },
  {
    score: 5,
    hit_prob: -2,
    dmg_adj: -1,
    weight_allow: 70,
    max_press: 35,
    open_door: 1,
    bend_bars: 3,
  },
  {
    score: 6,
    hit_prob: -1,
    dmg_adj: 0,
    weight_allow: 85,
    max_press: 45,
    open_door: 1,
    bend_bars: 5,
  },
  {
    score: 7,
    hit_prob: -1,
    dmg_adj: 0,
    weight_allow: 100,
    max_press: 55,
    open_door: 1,
    bend_bars: 7,
  },
  {
    score: 8,
    hit_prob: 0,
    dmg_adj: 0,
    weight_allow: 115,
    max_press: 70,
    open_door: 1,
    bend_bars: 10,
  },
  {
    score: 9,
    hit_prob: 0,
    dmg_adj: 0,
    weight_allow: 130,
    max_press: 85,
    open_door: 1,
    bend_bars: 15,
  },
  {
    score: 10,
    hit_prob: 0,
    dmg_adj: 0,
    weight_allow: 150,
    max_press: 100,
    open_door: 1,
    bend_bars: 20,
  },
  {
    score: 11,
    hit_prob: 0,
    dmg_adj: 0,
    weight_allow: 175,
    max_press: 115,
    open_door: 1,
    bend_bars: 25,
  },
  {
    score: 12,
    hit_prob: 0,
    dmg_adj: 0,
    weight_allow: 200,
    max_press: 135,
    open_door: 1,
    bend_bars: 30,
  },
  {
    score: 13,
    hit_prob: 1,
    dmg_adj: 0,
    weight_allow: 230,
    max_press: 160,
    open_door: 2,
    bend_bars: 35,
  },
  {
    score: 14,
    hit_prob: 1,
    dmg_adj: 0,
    weight_allow: 260,
    max_press: 180,
    open_door: 2,
    bend_bars: 40,
  },
  {
    score: 15,
    hit_prob: 1,
    dmg_adj: 0,
    weight_allow: 300,
    max_press: 205,
    open_door: 2,
    bend_bars: 50,
  },
  {
    score: 16,
    hit_prob: 1,
    dmg_adj: 0,
    weight_allow: 350,
    max_press: 255,
    open_door: 2,
    bend_bars: 60,
  },
  {
    score: 17,
    hit_prob: 1,
    dmg_adj: 1,
    weight_allow: 400,
    max_press: 330,
    open_door: 3,
    bend_bars: 75,
  },
  {
    score: 18,
    hit_prob: 2,
    dmg_adj: 1,
    weight_allow: 450,
    max_press: 440,
    open_door: 3,
    bend_bars: 90,
  },
  {
    score: '18/01-50',
    hit_prob: 2,
    dmg_adj: 1,
    weight_allow: 500,
    max_press: 530,
    open_door: 4,
    bend_bars: 95,
  },
  {
    score: '18/51-75',
    hit_prob: 2,
    dmg_adj: 2,
    weight_allow: 550,
    max_press: 660,
    open_door: 4,
    bend_bars: 97,
  },
  {
    score: '18/76-90',
    hit_prob: 3,
    dmg_adj: 2,
    weight_allow: 600,
    max_press: 770,
    open_door: 5,
    bend_bars: 99,
  },
  {
    score: '18/91-99',
    hit_prob: 3,
    dmg_adj: 3,
    weight_allow: 650,
    max_press: 880,
    open_door: 6,
    bend_bars: 100,
  },
  {
    score: '18/00',
    hit_prob: 3,
    dmg_adj: 3,
    weight_allow: 700,
    max_press: 1000,
    open_door: 6,
    bend_bars: 100,
  },
];

function getStrengthRow(
  strength: number,
  exceptional: number | null
): (typeof STRENGTH_TABLE)[number] {
  if (strength === 18 && exceptional != null) {
    if (exceptional >= 1 && exceptional <= 50) return STRENGTH_TABLE[16]!; // 18/01-50
    if (exceptional >= 51 && exceptional <= 75) return STRENGTH_TABLE[17]!; // 18/51-75
    if (exceptional >= 76 && exceptional <= 90) return STRENGTH_TABLE[18]!; // 18/76-90
    if (exceptional >= 91 && exceptional <= 99) return STRENGTH_TABLE[19]!; // 18/91-99
    if (exceptional === 100) return STRENGTH_TABLE[20]!; // 18/00
  }
  const idx = Math.max(0, Math.min(strength - 3, 15)); // scores 3-18 -> indices 0-15
  return STRENGTH_TABLE[idx]!;
}

export function calculateStrengthAdjustments(attributes: Add2eAttributes): StrengthAdjustments {
  const row = getStrengthRow(attributes.strength, attributes.exceptional_strength);
  return {
    hit_prob: row.hit_prob,
    dmg_adj: row.dmg_adj,
    weight_allow: row.weight_allow,
    max_press: row.max_press,
    open_door: row.open_door,
    bend_bars: row.bend_bars,
  };
}

/* ============================================================================
   TABELAS DE DESTREZA (Dexterity 3-25)
   Colunas: score | reaction_adj | missile_attack_adj | defensive_adj
   Fonte: PHB 2e, Tabela de Destreza
   ============================================================================ */

const DEXTERITY_TABLE: Array<{
  score: number;
  reaction_adj: number;
  missile_attack_adj: number;
  defensive_adj: number;
}> = [
  { score: 3, reaction_adj: -4, missile_attack_adj: -2, defensive_adj: 4 },
  { score: 4, reaction_adj: -3, missile_attack_adj: -1, defensive_adj: 3 },
  { score: 5, reaction_adj: -2, missile_attack_adj: -1, defensive_adj: 2 },
  { score: 6, reaction_adj: -1, missile_attack_adj: 0, defensive_adj: 1 },
  { score: 7, reaction_adj: -1, missile_attack_adj: 0, defensive_adj: 1 },
  { score: 8, reaction_adj: 0, missile_attack_adj: 0, defensive_adj: 0 },
  { score: 9, reaction_adj: 0, missile_attack_adj: 0, defensive_adj: 0 },
  { score: 10, reaction_adj: 0, missile_attack_adj: 0, defensive_adj: 0 },
  { score: 11, reaction_adj: 0, missile_attack_adj: 0, defensive_adj: 0 },
  { score: 12, reaction_adj: 0, missile_attack_adj: 0, defensive_adj: -1 },
  { score: 13, reaction_adj: 1, missile_attack_adj: 0, defensive_adj: -1 },
  { score: 14, reaction_adj: 1, missile_attack_adj: 0, defensive_adj: -2 },
  { score: 15, reaction_adj: 1, missile_attack_adj: 1, defensive_adj: -2 },
  { score: 16, reaction_adj: 2, missile_attack_adj: 1, defensive_adj: -3 },
  { score: 17, reaction_adj: 2, missile_attack_adj: 2, defensive_adj: -3 },
  { score: 18, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 19, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 20, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 21, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 22, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 23, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 24, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
  { score: 25, reaction_adj: 3, missile_attack_adj: 3, defensive_adj: -4 },
];

function getDexterityRow(dexterity: number): (typeof DEXTERITY_TABLE)[number] {
  const clamped = Math.max(3, Math.min(dexterity, 25));
  const idx = clamped - 3;
  return DEXTERITY_TABLE[idx]!;
}

export function calculateDexterityAdjustments(attributes: Add2eAttributes): DexterityAdjustments {
  const row = getDexterityRow(attributes.dexterity);
  return {
    reaction_adj: row.reaction_adj,
    missile_attack_adj: row.missile_attack_adj,
    defensive_adj: row.defensive_adj,
  };
}

/* ============================================================================
   TABELAS DE CONSTITUICAO (Constitution 3-25)
   Colunas: score | hp_per_hd | system_shock | resurrection_survival | poison_save_adj | regeneration
   Fonte: PHB 2e, Tabela de Constituicao
   Guerreiro recebe bonus maximo +3 (CON 17-18), nao-guerreiro limitado a +2.
   ============================================================================ */

const CONSTITUTION_TABLE: Array<{
  score: number;
  hp_per_hd: number;
  system_shock: number;
  resurrection_survival: number;
  poison_save_adj: number;
  regeneration: string;
}> = [
  {
    score: 3,
    hp_per_hd: -2,
    system_shock: 35,
    resurrection_survival: 30,
    poison_save_adj: -2,
    regeneration: '-',
  },
  {
    score: 4,
    hp_per_hd: -2,
    system_shock: 40,
    resurrection_survival: 35,
    poison_save_adj: -1,
    regeneration: '-',
  },
  {
    score: 5,
    hp_per_hd: -2,
    system_shock: 45,
    resurrection_survival: 40,
    poison_save_adj: -1,
    regeneration: '-',
  },
  {
    score: 6,
    hp_per_hd: -1,
    system_shock: 50,
    resurrection_survival: 45,
    poison_save_adj: -1,
    regeneration: '-',
  },
  {
    score: 7,
    hp_per_hd: -1,
    system_shock: 55,
    resurrection_survival: 50,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 8,
    hp_per_hd: 0,
    system_shock: 60,
    resurrection_survival: 55,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 9,
    hp_per_hd: 0,
    system_shock: 65,
    resurrection_survival: 60,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 10,
    hp_per_hd: 0,
    system_shock: 70,
    resurrection_survival: 65,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 11,
    hp_per_hd: 0,
    system_shock: 75,
    resurrection_survival: 70,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 12,
    hp_per_hd: 0,
    system_shock: 80,
    resurrection_survival: 75,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 13,
    hp_per_hd: 1,
    system_shock: 85,
    resurrection_survival: 78,
    poison_save_adj: 0,
    regeneration: '-',
  },
  {
    score: 14,
    hp_per_hd: 1,
    system_shock: 88,
    resurrection_survival: 80,
    poison_save_adj: 1,
    regeneration: '-',
  },
  {
    score: 15,
    hp_per_hd: 1,
    system_shock: 90,
    resurrection_survival: 85,
    poison_save_adj: 1,
    regeneration: '-',
  },
  {
    score: 16,
    hp_per_hd: 2,
    system_shock: 95,
    resurrection_survival: 88,
    poison_save_adj: 2,
    regeneration: '-',
  },
  {
    score: 17,
    hp_per_hd: 3,
    system_shock: 97,
    resurrection_survival: 92,
    poison_save_adj: 2,
    regeneration: '1 turno/semana (3 dias/mes)',
  },
  {
    score: 18,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 19,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 20,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 21,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 22,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 23,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 24,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
  {
    score: 25,
    hp_per_hd: 3,
    system_shock: 99,
    resurrection_survival: 100,
    poison_save_adj: 3,
    regeneration: '3 turnos/semana (1 dia/semana)',
  },
];

const WARRIOR_CLASSES = ['guerreiro', 'fighter', 'paladino', 'paladin', 'ranger', 'patrulheiro'];

function isWarriorClass(classPrimary: string): boolean {
  const c = classPrimary.toLowerCase();
  return WARRIOR_CLASSES.some((w) => c.includes(w));
}

function getConstitutionRow(constitution: number): (typeof CONSTITUTION_TABLE)[number] {
  const clamped = Math.max(3, Math.min(constitution, 25));
  const idx = clamped - 3;
  return CONSTITUTION_TABLE[idx]!;
}

export function calculateConstitutionAdjustments(
  attributes: Add2eAttributes,
  classPrimary: string
): ConstitutionAdjustments {
  const row = getConstitutionRow(attributes.constitution);
  const warrior = isWarriorClass(classPrimary);

  // Guerreiro: bonus de PV por HD limitado a +3 (CON 17-18), nao-guerreiro limitado a +2
  let hpPerHd = row.hp_per_hd;
  if (!warrior && hpPerHd > 2) hpPerHd = 2;

  return {
    hp_per_hd: hpPerHd,
    system_shock: row.system_shock,
    resurrection_survival: row.resurrection_survival,
    poison_save_adj: row.poison_save_adj,
    regeneration: row.regeneration,
  };
}

/* ============================================================================
   TABELAS DE INTELIGENCIA (Intelligence 3-25)
   Colunas: score | additional_languages | max_spell_level | learn_spell_chance | max_spells_per_level | illusion_immunity
   Fonte: PHB 2e, Tabela de Inteligencia
   ============================================================================ */

const INTELLIGENCE_TABLE: Array<{
  score: number;
  additional_languages: number;
  max_spell_level: number;
  learn_spell_chance: number;
  max_spells_per_level: number;
  illusion_immunity: boolean;
}> = [
  {
    score: 3,
    additional_languages: 0,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 4,
    additional_languages: 0,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 5,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 6,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 7,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 8,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 9,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 10,
    additional_languages: 1,
    max_spell_level: 0,
    learn_spell_chance: 35,
    max_spells_per_level: 0,
    illusion_immunity: false,
  },
  {
    score: 11,
    additional_languages: 1,
    max_spell_level: 4,
    learn_spell_chance: 40,
    max_spells_per_level: 2,
    illusion_immunity: false,
  },
  {
    score: 12,
    additional_languages: 1,
    max_spell_level: 5,
    learn_spell_chance: 45,
    max_spells_per_level: 2,
    illusion_immunity: false,
  },
  {
    score: 13,
    additional_languages: 1,
    max_spell_level: 6,
    learn_spell_chance: 50,
    max_spells_per_level: 3,
    illusion_immunity: false,
  },
  {
    score: 14,
    additional_languages: 1,
    max_spell_level: 7,
    learn_spell_chance: 55,
    max_spells_per_level: 3,
    illusion_immunity: false,
  },
  {
    score: 15,
    additional_languages: 2,
    max_spell_level: 8,
    learn_spell_chance: 60,
    max_spells_per_level: 4,
    illusion_immunity: false,
  },
  {
    score: 16,
    additional_languages: 2,
    max_spell_level: 9,
    learn_spell_chance: 65,
    max_spells_per_level: 4,
    illusion_immunity: false,
  },
  {
    score: 17,
    additional_languages: 3,
    max_spell_level: 9,
    learn_spell_chance: 70,
    max_spells_per_level: 5,
    illusion_immunity: false,
  },
  {
    score: 18,
    additional_languages: 4,
    max_spell_level: 9,
    learn_spell_chance: 75,
    max_spells_per_level: 6,
    illusion_immunity: false,
  },
  {
    score: 19,
    additional_languages: 5,
    max_spell_level: 9,
    learn_spell_chance: 85,
    max_spells_per_level: 7,
    illusion_immunity: false,
  },
  {
    score: 20,
    additional_languages: 6,
    max_spell_level: 9,
    learn_spell_chance: 95,
    max_spells_per_level: 8,
    illusion_immunity: false,
  },
  {
    score: 21,
    additional_languages: 7,
    max_spell_level: 9,
    learn_spell_chance: 100,
    max_spells_per_level: 9,
    illusion_immunity: false,
  },
  {
    score: 22,
    additional_languages: 7,
    max_spell_level: 9,
    learn_spell_chance: 100,
    max_spells_per_level: 9,
    illusion_immunity: false,
  },
  {
    score: 23,
    additional_languages: 7,
    max_spell_level: 9,
    learn_spell_chance: 100,
    max_spells_per_level: 9,
    illusion_immunity: false,
  },
  {
    score: 24,
    additional_languages: 7,
    max_spell_level: 9,
    learn_spell_chance: 100,
    max_spells_per_level: 9,
    illusion_immunity: false,
  },
  {
    score: 25,
    additional_languages: 7,
    max_spell_level: 9,
    learn_spell_chance: 100,
    max_spells_per_level: 9,
    illusion_immunity: false,
  },
];

function getIntelligenceRow(intelligence: number): (typeof INTELLIGENCE_TABLE)[number] {
  const clamped = Math.max(3, Math.min(intelligence, 25));
  const idx = clamped - 3;
  return INTELLIGENCE_TABLE[idx]!;
}

export function calculateIntelligenceAdjustments(
  attributes: Add2eAttributes
): IntelligenceAdjustments {
  const row = getIntelligenceRow(attributes.intelligence);
  return {
    additional_languages: row.additional_languages,
    max_spell_level: row.max_spell_level,
    learn_spell_chance: row.learn_spell_chance,
    max_spells_per_level: row.max_spells_per_level,
    illusion_immunity: row.illusion_immunity,
  };
}

/* ============================================================================
   TABELAS DE SABEDORIA (Wisdom 3-25)
   Colunas: score | magical_defense_adj | bonus_spells_1..7 | spell_failure_chance | mental_spell_immunity
   Fonte: PHB 2e, Tabela de Sabedoria
   ============================================================================ */

const WISDOM_TABLE: Array<{
  score: number;
  magical_defense_adj: number;
  bonus_spells: number[];
  spell_failure_chance: number;
  mental_spell_immunity: boolean;
}> = [
  {
    score: 3,
    magical_defense_adj: -3,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 30,
    mental_spell_immunity: false,
  },
  {
    score: 4,
    magical_defense_adj: -2,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 25,
    mental_spell_immunity: false,
  },
  {
    score: 5,
    magical_defense_adj: -1,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 20,
    mental_spell_immunity: false,
  },
  {
    score: 6,
    magical_defense_adj: -1,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 15,
    mental_spell_immunity: false,
  },
  {
    score: 7,
    magical_defense_adj: -1,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 10,
    mental_spell_immunity: false,
  },
  {
    score: 8,
    magical_defense_adj: 0,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 5,
    mental_spell_immunity: false,
  },
  {
    score: 9,
    magical_defense_adj: 0,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 10,
    magical_defense_adj: 0,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 11,
    magical_defense_adj: 0,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 12,
    magical_defense_adj: 0,
    bonus_spells: [0, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 13,
    magical_defense_adj: 1,
    bonus_spells: [1, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 14,
    magical_defense_adj: 1,
    bonus_spells: [1, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 15,
    magical_defense_adj: 1,
    bonus_spells: [2, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 16,
    magical_defense_adj: 2,
    bonus_spells: [2, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 17,
    magical_defense_adj: 2,
    bonus_spells: [3, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 18,
    magical_defense_adj: 3,
    bonus_spells: [4, 0, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: false,
  },
  {
    score: 19,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 0, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 20,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 0, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 21,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 1, 0, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 22,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 1, 1, 0, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 23,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 1, 1, 1, 0],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 24,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 1, 1, 1, 1],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
  {
    score: 25,
    magical_defense_adj: 3,
    bonus_spells: [4, 1, 1, 1, 1, 1, 1],
    spell_failure_chance: 0,
    mental_spell_immunity: true,
  },
];

function getWisdomRow(wisdom: number): (typeof WISDOM_TABLE)[number] {
  const clamped = Math.max(3, Math.min(wisdom, 25));
  const idx = clamped - 3;
  return WISDOM_TABLE[idx]!;
}

export function calculateWisdomAdjustments(attributes: Add2eAttributes): WisdomAdjustments {
  const row = getWisdomRow(attributes.wisdom);
  return {
    magical_defense_adj: row.magical_defense_adj,
    bonus_spells: row.bonus_spells,
    spell_failure_chance: row.spell_failure_chance,
    mental_spell_immunity: row.mental_spell_immunity,
  };
}

/* ============================================================================
   TABELAS DE CARISMA (Charisma 3-25)
   Colunas: score | max_henchmen | loyalty_base | reaction_adj
   Fonte: PHB 2e, Tabela de Carisma
   ============================================================================ */

const CHARISMA_TABLE: Array<{
  score: number;
  max_henchmen: number;
  loyalty_base: number;
  reaction_adj: number;
}> = [
  { score: 3, max_henchmen: 1, loyalty_base: 25, reaction_adj: -4 },
  { score: 4, max_henchmen: 1, loyalty_base: 30, reaction_adj: -3 },
  { score: 5, max_henchmen: 1, loyalty_base: 35, reaction_adj: -2 },
  { score: 6, max_henchmen: 1, loyalty_base: 40, reaction_adj: -1 },
  { score: 7, max_henchmen: 1, loyalty_base: 45, reaction_adj: -1 },
  { score: 8, max_henchmen: 2, loyalty_base: 50, reaction_adj: 0 },
  { score: 9, max_henchmen: 2, loyalty_base: 55, reaction_adj: 0 },
  { score: 10, max_henchmen: 2, loyalty_base: 60, reaction_adj: 0 },
  { score: 11, max_henchmen: 2, loyalty_base: 65, reaction_adj: 0 },
  { score: 12, max_henchmen: 2, loyalty_base: 70, reaction_adj: 0 },
  { score: 13, max_henchmen: 3, loyalty_base: 75, reaction_adj: 1 },
  { score: 14, max_henchmen: 3, loyalty_base: 80, reaction_adj: 1 },
  { score: 15, max_henchmen: 4, loyalty_base: 85, reaction_adj: 1 },
  { score: 16, max_henchmen: 5, loyalty_base: 90, reaction_adj: 2 },
  { score: 17, max_henchmen: 6, loyalty_base: 95, reaction_adj: 2 },
  { score: 18, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 19, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 20, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 21, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 22, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 23, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 24, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
  { score: 25, max_henchmen: 7, loyalty_base: 100, reaction_adj: 3 },
];

function getCharismaRow(charisma: number): (typeof CHARISMA_TABLE)[number] {
  const clamped = Math.max(3, Math.min(charisma, 25));
  const idx = clamped - 3;
  return CHARISMA_TABLE[idx]!;
}

export function calculateCharismaAdjustments(attributes: Add2eAttributes): CharismaAdjustments {
  const row = getCharismaRow(attributes.charisma);
  return {
    max_henchmen: row.max_henchmen,
    loyalty_base: row.loyalty_base,
    reaction_adj: row.reaction_adj,
  };
}

/* ============================================================================
   CALCULO COMPLETO DE TODOS OS AJUSTES
   ============================================================================ */

export function calculateAllAdjustments(
  attributes: Add2eAttributes,
  classPrimary: string
): Add2eRulesCalculated {
  return {
    strength: calculateStrengthAdjustments(attributes),
    dexterity: calculateDexterityAdjustments(attributes),
    constitution: calculateConstitutionAdjustments(attributes, classPrimary),
    intelligence: calculateIntelligenceAdjustments(attributes),
    wisdom: calculateWisdomAdjustments(attributes),
    charisma: calculateCharismaAdjustments(attributes),
  };
}

/* ============================================================================
   CALCULO DE CLASSE DE ARMADURA (CA Descendente -10 a 10)
   CA Final = CA Base (10) + Armadura + Escudo + Destreza + Magico
   Valores mais baixos = melhor defesa
   ============================================================================ */

export function calculateAC(combat: Add2eCombat, dexAdj: number): Add2eCombat {
  const acFinal =
    combat.ac_base +
    combat.ac_armor_bonus +
    combat.ac_shield_bonus +
    dexAdj +
    combat.ac_magic_bonus;

  const acWithoutShield = combat.ac_base + combat.ac_armor_bonus + dexAdj + combat.ac_magic_bonus;

  // CA surpresa: CA final sem ajuste de destreza (surpreso nao pode reagir)
  const acSurprise =
    combat.ac_base + combat.ac_armor_bonus + combat.ac_shield_bonus + combat.ac_magic_bonus;

  // CA de toque/magia: ignora armadura fisica e escudo
  const acTouch = combat.ac_base + dexAdj + combat.ac_magic_bonus;

  return {
    ...combat,
    ac_dex_adj: dexAdj,
    ac_final: acFinal,
    ac_without_shield: acWithoutShield,
    ac_surprise: acSurprise,
    ac_touch: acTouch,
  };
}

/* ============================================================================
   CALCULO DE THAC0 EFETIVO
   THAC0 Efetivo = THAC0 Base + Modificadores
   ============================================================================ */

export function calculateTHAC0(combat: Add2eCombat): Add2eCombat {
  return {
    ...combat,
    thac0_effective: combat.thac0_base + combat.thac0_mod,
  };
}

/* ============================================================================
   CALCULO DE ENCUMBERANCE (Carga)
   Com base no Weight Allow da Forca.
   Unencumbered: 0 - weight_allow
   Light: weight_allow - 1.5 * weight_allow
   Moderate: 1.5 * weight_allow - 2 * weight_allow
   Heavy: 2 * weight_allow - 3 * weight_allow
   Severe: 3 * weight_allow - 4 * weight_allow
   ============================================================================ */

export function calculateEncumbrance(
  totalWeight: number,
  weightAllow: number
): { state: EncumbranceState; ratio: number } {
  const ratio = weightAllow > 0 ? totalWeight / weightAllow : 0;
  let state: EncumbranceState = 'unencumbered';
  if (ratio > 3) state = 'severe';
  else if (ratio > 2) state = 'heavy';
  else if (ratio > 1.5) state = 'moderate';
  else if (ratio > 1) state = 'light';
  return { state, ratio };
}

export type EncumbranceState = 'unencumbered' | 'light' | 'moderate' | 'heavy' | 'severe';

/* ============================================================================
   CALCULO DE PESO TOTAL DO INVENTARIO
   Peso em libras: 10 moedas = 1 lb
   ============================================================================ */

export function calculateInventoryWeight(
  coins: { pp: number; gp: number; ep: number; sp: number; cp: number },
  equipment: { weight?: number; quantity?: number }[]
): number {
  const coinWeight = (coins.pp + coins.gp + coins.ep + coins.sp + coins.cp) / 10;
  const equipWeight = equipment.reduce(
    (sum, item) => sum + (item.weight ?? 0) * (item.quantity ?? 1),
    0
  );
  return coinWeight + equipWeight;
}
