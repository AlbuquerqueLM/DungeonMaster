/* ============================================================================
   DungeonMaster — Tipos da Ficha Caçadores Caçados (Hunters Hunted V1–V3)
   Contratos TypeScript espelhando o sistema Storyteller (World of Darkness)
   para caçadores de vampiros e outras criaturas sobrenaturais.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Informações Identitárias
   -------------------------------------------------------------------------- */

export interface HuntersHuntedCharacterInfo {
  name: string;
  player: string;
  chronicle: string;
  nature: string;
  demeanor: string;
  concept: string;
  society: string;
  age: number;
  sanctuary: string;
}

/* --------------------------------------------------------------------------
   Atributos (Storyteller System)
   -------------------------------------------------------------------------- */

export type HuntersHuntedAttribute =
  | 'strength'
  | 'dexterity'
  | 'stamina'
  | 'charisma'
  | 'manipulation'
  | 'appearance'
  | 'perception'
  | 'intelligence'
  | 'wits';

export const HUNTERS_HUNTED_PHYSICAL_ATTRIBUTES: HuntersHuntedAttribute[] = [
  'strength',
  'dexterity',
  'stamina',
];

export const HUNTERS_HUNTED_SOCIAL_ATTRIBUTES: HuntersHuntedAttribute[] = [
  'charisma',
  'manipulation',
  'appearance',
];

export const HUNTERS_HUNTED_MENTAL_ATTRIBUTES: HuntersHuntedAttribute[] = [
  'perception',
  'intelligence',
  'wits',
];

export const HUNTERS_HUNTED_ALL_ATTRIBUTES: HuntersHuntedAttribute[] = [
  ...HUNTERS_HUNTED_PHYSICAL_ATTRIBUTES,
  ...HUNTERS_HUNTED_SOCIAL_ATTRIBUTES,
  ...HUNTERS_HUNTED_MENTAL_ATTRIBUTES,
];

export const HUNTERS_HUNTED_ATTRIBUTE_LABELS: Record<HuntersHuntedAttribute, string> = {
  strength: 'Força',
  dexterity: 'Destreza',
  stamina: 'Vigor',
  charisma: 'Carisma',
  manipulation: 'Manipulação',
  appearance: 'Aparência',
  perception: 'Percepção',
  intelligence: 'Inteligência',
  wits: 'Raciocínio',
};

export interface HuntersHuntedAttributeRating {
  value: number; // 1-5
  specialization: string | null;
}

/* --------------------------------------------------------------------------
   Habilidades (Storyteller System)
   -------------------------------------------------------------------------- */

export type HuntersHuntedSkill =
  | 'alertness'
  | 'athletics'
  | 'brawl'
  | 'dodge'
  | 'empathy'
  | 'expression'
  | 'intimidation'
  | 'leadership'
  | 'streetwise'
  | 'subterfuge'
  | 'animal_ken'
  | 'crafts'
  | 'drive'
  | 'etiquette'
  | 'firearms'
  | 'melee'
  | 'performance'
  | 'security'
  | 'stealth'
  | 'survival'
  | 'academics'
  | 'computer'
  | 'finance'
  | 'investigation'
  | 'law'
  | 'linguistics'
  | 'medicine'
  | 'occult'
  | 'politics'
  | 'science';

export const HUNTERS_HUNTED_TALENTS: HuntersHuntedSkill[] = [
  'alertness',
  'athletics',
  'brawl',
  'dodge',
  'empathy',
  'expression',
  'intimidation',
  'leadership',
  'streetwise',
  'subterfuge',
];

export const HUNTERS_HUNTED_SKILLS: HuntersHuntedSkill[] = [
  'animal_ken',
  'crafts',
  'drive',
  'etiquette',
  'firearms',
  'melee',
  'performance',
  'security',
  'stealth',
  'survival',
];

export const HUNTERS_HUNTED_KNOWLEDGES: HuntersHuntedSkill[] = [
  'academics',
  'computer',
  'finance',
  'investigation',
  'law',
  'linguistics',
  'medicine',
  'occult',
  'politics',
  'science',
];

export const HUNTERS_HUNTED_ALL_SKILLS: HuntersHuntedSkill[] = [
  ...HUNTERS_HUNTED_TALENTS,
  ...HUNTERS_HUNTED_SKILLS,
  ...HUNTERS_HUNTED_KNOWLEDGES,
];

export const HUNTERS_HUNTED_SKILL_LABELS: Record<HuntersHuntedSkill, string> = {
  alertness: 'Prontidão',
  athletics: 'Esportes',
  brawl: 'Briga',
  dodge: 'Esquiva',
  empathy: 'Empatia',
  expression: 'Expressão',
  intimidation: 'Intimidação',
  leadership: 'Liderança',
  streetwise: 'Manha',
  subterfuge: 'Lábia',
  animal_ken: 'Empatia com Animais',
  crafts: 'Ofícios',
  drive: 'Condução',
  etiquette: 'Etiqueta',
  firearms: 'Armas de Fogo',
  melee: 'Armas Brancas',
  performance: 'Performance',
  security: 'Segurança',
  stealth: 'Furtividade',
  survival: 'Sobrevivência',
  academics: 'Acadêmicos',
  computer: 'Computador',
  finance: 'Finanças',
  investigation: 'Investigação',
  law: 'Direito',
  linguistics: 'Linguística',
  medicine: 'Medicina',
  occult: 'Ocultismo',
  politics: 'Política',
  science: 'Ciência',
};

export interface HuntersHuntedSkillRating {
  value: number; // 0-5
  specialization: string | null;
}

/* --------------------------------------------------------------------------
   Vantagens, Virtudes & Poderes Sobrenaturais
   -------------------------------------------------------------------------- */

export type HuntersHuntedBackground =
  'allies' | 'contacts' | 'fame' | 'influence' | 'mentor' | 'resources' | 'retainers' | 'status';

export const HUNTERS_HUNTED_BACKGROUNDS: HuntersHuntedBackground[] = [
  'allies',
  'contacts',
  'fame',
  'influence',
  'mentor',
  'resources',
  'retainers',
  'status',
];

export const HUNTERS_HUNTED_BACKGROUND_LABELS: Record<HuntersHuntedBackground, string> = {
  allies: 'Aliados',
  contacts: 'Contatos',
  fame: 'Fama',
  influence: 'Influência',
  mentor: 'Mentor',
  resources: 'Recursos',
  retainers: 'Lacaios',
  status: 'Status',
};

export interface HuntersHuntedBackgroundRating {
  value: number; // 0-5
}

export type HuntersHuntedVirtue = 'conscience' | 'self_control' | 'courage';

export const HUNTERS_HUNTED_VIRTUES: HuntersHuntedVirtue[] = [
  'conscience',
  'self_control',
  'courage',
];

export const HUNTERS_HUNTED_VIRTUE_LABELS: Record<HuntersHuntedVirtue, string> = {
  conscience: 'Consciência',
  self_control: 'Autocontrole',
  courage: 'Coragem',
};

export interface HuntersHuntedVirtueRating {
  value: number; // 1-5
}

export type HuntersHuntedNumina =
  | 'true_faith'
  | 'telepathy'
  | 'pyrokinesis'
  | 'clairvoyance'
  | 'theurgia'
  | 'hedge_magic'
  | 'custom';

export interface HuntersHuntedNuminaPower {
  id: string;
  name: string;
  type: HuntersHuntedNumina;
  level: number; // 1-5
  activation_cost: string; // ex: "1 ponto de Fé"
  description: string;
}

export interface HuntersHuntedWillpower {
  permanent: number; // 1-10 (bolinhas)
  temporary: number; // 0-10 (quadrados clicáveis)
}

/* --------------------------------------------------------------------------
   Trilha de Vitalidade (7 níveis)
   -------------------------------------------------------------------------- */

export type HealthState =
  'bruised' | 'hurt' | 'injured' | 'wounded' | 'maimed' | 'crippled' | 'incapacitated';

export const HEALTH_STATES: HealthState[] = [
  'bruised',
  'hurt',
  'injured',
  'wounded',
  'maimed',
  'crippled',
  'incapacitated',
];

export const HEALTH_STATE_LABELS: Record<HealthState, { label: string; penalty: number }> = {
  bruised: { label: 'Escoriado', penalty: 0 },
  hurt: { label: 'Machucado', penalty: -1 },
  injured: { label: 'Ferido', penalty: -1 },
  wounded: { label: 'Ferido Gravemente', penalty: -2 },
  maimed: { label: 'Espancado', penalty: -2 },
  crippled: { label: 'Aleijado', penalty: -5 },
  incapacitated: { label: 'Incapacitado', penalty: 0 }, // incapaz de agir
};

export type HealthDamageType = 'none' | 'bashing' | 'lethal' | 'aggravated';

export const HEALTH_DAMAGE_LABELS: Record<HealthDamageType, string> = {
  none: 'Vazio',
  bashing: 'Contusivo (/)',
  lethal: 'Letal (X)',
  aggravated: 'Agravado (*)',
};

export interface HuntersHuntedHealthBox {
  index: number; // 0-6
  state: HealthState;
  damage: HealthDamageType;
}

/* --------------------------------------------------------------------------
   Armas e Equipamentos de Caça
   -------------------------------------------------------------------------- */

export interface HuntersHuntedWeapon {
  id: string;
  name: string;
  difficulty: number;
  damage: string; // ex: "Str+2"
  range: string;
  rate_of_fire: number;
  ammo: number;
  clip: number;
  description: string;
}

/* --------------------------------------------------------------------------
   Dados completos da ficha (armazenados em system_data_json)
   -------------------------------------------------------------------------- */

export interface HuntersHuntedSheetData {
  character_info: HuntersHuntedCharacterInfo;
  attributes: Record<HuntersHuntedAttribute, HuntersHuntedAttributeRating>;
  skills: Record<HuntersHuntedSkill, HuntersHuntedSkillRating>;
  backgrounds: Record<HuntersHuntedBackground, HuntersHuntedBackgroundRating>;
  virtues: Record<HuntersHuntedVirtue, HuntersHuntedVirtueRating>;
  humanity: number; // 1-10
  willpower: HuntersHuntedWillpower;
  health_boxes: HuntersHuntedHealthBox[];
  weapons: HuntersHuntedWeapon[];
  numina_powers: HuntersHuntedNuminaPower[];
  true_faith: number; // 0-5
  notes: string;
}

/* --------------------------------------------------------------------------
   Resultado do cálculo de penalidade de vitalidade
   -------------------------------------------------------------------------- */

export interface HuntersHuntedHealthPenalty {
  current_state: HealthState | null;
  penalty: number;
  is_incapacitated: boolean;
}

/* --------------------------------------------------------------------------
   Resultado de rolagem de dados para Hunters Hunted
   -------------------------------------------------------------------------- */

export type HuntersHuntedRollResult = 'Botch' | 'Failure' | { type: 'Success'; value: number };
