/* ============================================================================
   DungeonMaster — Tipos da Ficha AD&D 2E (Passo 16/50)
   Contratos TypeScript espelhando o template de ficha do sistema ADD_2E.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Atributos
   -------------------------------------------------------------------------- */
export interface Add2eAttributes {
  strength: number; // 3-25
  exceptional_strength: number | null; // 1-100 (para 18/xx)
  dexterity: number; // 3-25
  constitution: number; // 3-25
  intelligence: number; // 3-25
  wisdom: number; // 3-25
  charisma: number; // 3-25
}

/* --------------------------------------------------------------------------  
   Combate
   -------------------------------------------------------------------------- */
export interface Add2eCombat {
  hp_current: number;
  hp_max: number;
  hp_temp: number;
  ac_base: number;
  ac_armor_bonus: number;
  ac_shield_bonus: number;
  ac_dex_adj: number; // calculado
  ac_magic_bonus: number;
  ac_final: number; // calculado
  ac_without_shield: number; // calculado
  ac_surprise: number; // calculado
  ac_touch: number; // calculado
  thac0_base: number;
  thac0_mod: number;
  thac0_effective: number; // calculado
}

/* --------------------------------------------------------------------------  
   Jogadas de Proteção
   -------------------------------------------------------------------------- */
export type SavingThrowKey =
  | 'paralyzation_poison_death'
  | 'rod_staff_wand'
  | 'petrification_polymorph'
  | 'dragon_breath'
  | 'spell_magic';

export interface Add2eSavingThrow {
  name?: string;
  key?: SavingThrowKey;
  base?: number;
  modifier?: number;
  final?: number; // calculado
}

export const SAVING_THROW_KEYS: SavingThrowKey[] = [
  'paralyzation_poison_death',
  'rod_staff_wand',
  'petrification_polymorph',
  'dragon_breath',
  'spell_magic',
];

export const SAVING_THROW_LABELS: Record<SavingThrowKey, string> = {
  paralyzation_poison_death: 'Paralisia, Veneno ou Morte Mágica',
  rod_staff_wand: 'Bastões, Cajados ou Varinhas',
  petrification_polymorph: 'Petrificação ou Polimorfismo',
  dragon_breath: 'Sopro de Dragão',
  spell_magic: 'Magia (Feitiços)',
};

/* --------------------------------------------------------------------------  
   Armas
   -------------------------------------------------------------------------- */
export type WeaponType = 'C' | 'P' | 'E'; // Contundente / Perfurocortante / Estocante

export interface Add2eWeapon {
  id?: string;
  name?: string;
  attacks_per_round?: number;
  to_hit_adj?: number;
  damage_vs_small?: string; // ex: "1d6"
  damage_vs_large?: string; // ex: "1d8"
  range?: string;
  type?: WeaponType;
  speed_factor?: number;
}

export const WEAPON_TYPES: Record<WeaponType, string> = {
  C: 'Contundente',
  P: 'Perfurocortante',
  E: 'Estocante',
};

/* --------------------------------------------------------------------------  
   Perícias
   -------------------------------------------------------------------------- */
export type ProficiencyType = 'weapon' | 'nonweapon';

export interface Add2eProficiency {
  id?: string;
  name?: string;
  type?: ProficiencyType;
  slots?: number; // arma: nível de proficiência; não-arma: slots gastos
  linked_attribute?: string; // não-arma: atributo vinculado
  modifier?: number; // modificador do atributo
  target?: number; // valor alvo calculado
}

/* --------------------------------------------------------------------------  
   Habilidades de Ladino
   -------------------------------------------------------------------------- */
export interface Add2eThiefSkills {
  pick_pockets: number;
  open_locks: number;
  find_remove_traps: number;
  move_silently: number;
  hide_in_shadows: number;
  hear_noise: number;
  climb_walls: number;
  read_languages: number;
}

export const THIEF_SKILL_LABELS: Record<keyof Add2eThiefSkills, string> = {
  pick_pockets: 'Furtar Bolsos',
  open_locks: 'Abrir Fechaduras',
  find_remove_traps: 'Achar / Desarmar Armadilhas',
  move_silently: 'Mover-se em Silêncio',
  hide_in_shadows: 'Esconder-se nas Sombras',
  hear_noise: 'Ouvir Ruídos',
  climb_walls: 'Escalar Muros',
  read_languages: 'Ler Línguas',
};

/* --------------------------------------------------------------------------  
   Magias
   -------------------------------------------------------------------------- */
export type SpellType = 'arcane' | 'divine';

export interface Add2eSpellSlot {
  level: number; // 1-9
  max: number;
  current: number;
}

export interface Add2eSpell {
  id?: string;
  name?: string;
  level?: number; // 1-9
  type?: SpellType;
  memorized?: boolean;
  cast?: boolean;
}

export interface Add2eSpellbook {
  slots: Add2eSpellSlot[];
  known: Add2eSpell[];
}

/* --------------------------------------------------------------------------  
   Inventário e Carga
   -------------------------------------------------------------------------- */
export interface Add2eCoinage {
  pp: number; // platina
  gp: number; // ouro
  ep: number; // eletrum
  sp: number; // prata
  cp: number; // cobre
}

export interface Add2eEquipment {
  id?: string;
  name?: string;
  weight?: number; // em "pesos de moeda" (10 moedas = 1 lb)
  quantity?: number;
}

export type EncumbranceState = 'unencumbered' | 'light' | 'moderate' | 'heavy' | 'severe';

export interface Add2eInventory {
  coins: Add2eCoinage;
  equipment: Add2eEquipment[];
  total_weight: number; // calculado (lb)
  encumbrance_state: EncumbranceState; // calculado
}

/* --------------------------------------------------------------------------  
   Informações Identitárias
   -------------------------------------------------------------------------- */
export interface Add2eCharacterInfo {
  race: string;
  class_primary: string;
  class_secondary: string | null;
  kit: string | null;
  level_primary: number;
  level_secondary: number | null;
  alignment: string;
  deity: string | null;
  age: number;
  height: string;
  weight: number;
  languages: string[];
}

/* --------------------------------------------------------------------------  
   Dados completos da ficha (armazenados em system_data_json)
   -------------------------------------------------------------------------- */
export interface Add2eSheetData {
  character_info: Add2eCharacterInfo;
  attributes: Add2eAttributes;
  combat: Add2eCombat;
  saving_throws: Add2eSavingThrow[];
  movement: { base_adnd_units: number };
  weapons: Add2eWeapon[];
  proficiencies: Add2eProficiency[];
  thief_skills: Add2eThiefSkills | null;
  turn_undead: number | null;
  spells: Add2eSpellbook;
  inventory: Add2eInventory;
  xp_log: unknown[];
  gm_secret_notes: string | null;
}

/* --------------------------------------------------------------------------  
   Resultado do motor de regras
   -------------------------------------------------------------------------- */
export interface StrengthAdjustments {
  hit_prob: number; // Ajuste de Acerto
  dmg_adj: number; // Ajuste de Dano
  weight_allow: number; // Peso Permitido (lb)
  max_press: number; // Carga Máxima (lb)
  open_door: number; // Abrir Portas (1-6)
  bend_bars: number; // Dobrar Barras / Levantar Portões (%)
}

export interface DexterityAdjustments {
  reaction_adj: number; // Ajuste de Reação
  missile_attack_adj: number; // Ajuste de Ataque à Distância
  defensive_adj: number; // Ajuste Defensivo de CA
}

export interface ConstitutionAdjustments {
  hp_per_hd: number; // Ajuste de PV por Dado de Vida
  system_shock: number; // Choque de Sistema (%)
  resurrection_survival: number; // Sobrevivência à Ressurreição (%)
  poison_save_adj: number; // Ajuste à Salvaguarda contra Veneno
  regeneration: string; // Regeneração (descricao)
}

export interface IntelligenceAdjustments {
  additional_languages: number; // Nº de Idiomas Adicionais
  max_spell_level: number; // Nível Máximo de Magia Arcana
  learn_spell_chance: number; // Chance de Aprender Magia (%)
  max_spells_per_level: number; // Máx. de Magias por Nível
  illusion_immunity: boolean; // Imunidade a Ilusões
}

export interface WisdomAdjustments {
  magical_defense_adj: number; // Ajuste de Defesa Mágica
  bonus_spells: number[]; // Magias Divinas Bônus (1º a 7º círculo)
  spell_failure_chance: number; // Chance de Falha de Magia (%)
  mental_spell_immunity: boolean; // Imunidade a Magias Mentais
}

export interface CharismaAdjustments {
  max_henchmen: number; // Máximo de Seguidores
  loyalty_base: number; // Base de Lealdade (%)
  reaction_adj: number; // Ajuste de Reação
}

export interface Add2eRulesCalculated {
  strength: StrengthAdjustments;
  dexterity: DexterityAdjustments;
  constitution: ConstitutionAdjustments;
  intelligence: IntelligenceAdjustments;
  wisdom: WisdomAdjustments;
  charisma: CharismaAdjustments;
}
