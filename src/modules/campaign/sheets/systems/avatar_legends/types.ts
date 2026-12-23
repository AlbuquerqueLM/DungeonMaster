/* ============================================================================
   DungeonMaster — Tipos da Ficha Avatar Legends: The Roleplaying Game
   Contratos TypeScript espelhando o sistema Powered by the Apocalypse (PbtA)
   oficial de Avatar Legends, com atributos elementares, trilha de Equilíbrio,
   Fadiga, Condições Emocionais, Movimentos e Técnicas de Combate.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Informações Identitárias
   -------------------------------------------------------------------------- */

export interface AvatarLegendsCharacterInfo {
  name: string;
  player: string;
  playbook: string; // Arquétipo: O Ousado, O Guardião, etc.
  nation: string; // Nação do Fogo, Reino da Terra, Tribos da Água, Nômades do Ar, Cidade República
  era: string;
  appearance: string;
  history: string;
}

/* --------------------------------------------------------------------------
   Treinamento e Estilo de Luta
   -------------------------------------------------------------------------- */

export type AvatarLegendsTraining =
  'water_bending' | 'earth_bending' | 'fire_bending' | 'air_bending' | 'weapons' | 'technology';

export const AVATAR_LEGENDS_TRAININGS: AvatarLegendsTraining[] = [
  'water_bending',
  'earth_bending',
  'fire_bending',
  'air_bending',
  'weapons',
  'technology',
];

export const AVATAR_LEGENDS_TRAINING_LABELS: Record<AvatarLegendsTraining, string> = {
  water_bending: 'Dobra de Água',
  earth_bending: 'Dobra de Terra',
  fire_bending: 'Dobra de Fogo',
  air_bending: 'Dobra de Ar',
  weapons: 'Armas',
  technology: 'Tecnologia',
};

export const AVATAR_LEGENDS_TRAINING_ICONS: Record<AvatarLegendsTraining, string> = {
  water_bending: 'game-icons:water-drop',
  earth_bending: 'game-icons:mountain',
  fire_bending: 'game-icons:fire',
  air_bending: 'game-icons:wind',
  weapons: 'game-icons:crossed-swords',
  technology: 'game-icons:cog',
};

export type AvatarLegendsFightingStyle = string;

export interface AvatarLegendsTrainingSelection {
  training: AvatarLegendsTraining;
  fighting_style: AvatarLegendsFightingStyle;
}

/* --------------------------------------------------------------------------
   Os 4 Atributos Fundamentais (PbtA)
   -------------------------------------------------------------------------- */

export type AvatarLegendsStat = 'creativity' | 'focus' | 'harmony' | 'passion';

export const AVATAR_LEGENDS_STATS: AvatarLegendsStat[] = [
  'creativity',
  'focus',
  'harmony',
  'passion',
];

export const AVATAR_LEGENDS_STAT_LABELS: Record<AvatarLegendsStat, string> = {
  creativity: 'Criatividade',
  focus: 'Foco',
  harmony: 'Harmonia',
  passion: 'Paixão',
};

export const AVATAR_LEGENDS_STAT_DESCRIPTIONS: Record<AvatarLegendsStat, string> = {
  creativity: 'Criar soluções inovadoras, improvisar, pensar fora da caixa',
  focus: 'Concentrar-se, analisar detalhes, manter a calma sob pressão',
  harmony: 'Conectar-se com os outros, mediar conflitos, trabalhar em equipe',
  passion: 'Agir com determinação, inspirar, enfrentar desafios de frente',
};

export interface AvatarLegendsStatRating {
  value: number; // -2 a +3
}

/* --------------------------------------------------------------------------
   Trilha de Fadiga (5 caixas)
   -------------------------------------------------------------------------- */

export interface AvatarLegendsFatigue {
  boxes: number; // 0-5
}

/* --------------------------------------------------------------------------
   Condições Emocionais (5 com penalidade mecânica)
   -------------------------------------------------------------------------- */

export type AvatarLegendsCondition = 'afraid' | 'angry' | 'guilty' | 'insecure' | 'troubled';

export const AVATAR_LEGENDS_CONDITIONS: AvatarLegendsCondition[] = [
  'afraid',
  'angry',
  'guilty',
  'insecure',
  'troubled',
];

export const AVATAR_LEGENDS_CONDITION_LABELS: Record<AvatarLegendsCondition, string> = {
  afraid: 'Com Medo',
  angry: 'Com Raiva',
  guilty: 'Culpado',
  insecure: 'Inseguro',
  troubled: 'Perturbado',
};

export const AVATAR_LEGENDS_CONDITION_PENALTIES: Record<AvatarLegendsCondition, string> = {
  afraid: '-2 para Intimidar ou Pedir Ajuda',
  angry: '-2 para Guiar/Confortar ou Avaliar a Situação',
  guilty: '-2 para Empurrar a Sorte ou Negar um Chamado',
  insecure: '-2 para Enganar ou Resistir a Mudança de Equilíbrio',
  troubled: '-2 para Contar com seu Treinamento ou Analisar',
};

export interface AvatarLegendsConditionState {
  active: boolean;
}

/* --------------------------------------------------------------------------
   Trilha de Equilíbrio (-3 a +3)
   -------------------------------------------------------------------------- */

export interface AvatarLegendsBalance {
  center: number; // 0 (marcador de centro)
  current: number; // -3 a +3
  principle_negative: string; // Princípio no lado negativo
  principle_positive: string; // Princípio no lado positivo
}

/* --------------------------------------------------------------------------
   Movimentos do Arquétipo
   -------------------------------------------------------------------------- */

export interface AvatarLegendsMove {
  id: string;
  name: string;
  description: string;
  stat_used: AvatarLegendsStat;
}

/* --------------------------------------------------------------------------
   Técnicas de Combate (3 posturas)
   -------------------------------------------------------------------------- */

export type AvatarLegendsStance =
  'defend_and_maneuver' | 'advance_and_attack' | 'evade_and_observe';

export const AVATAR_LEGENDS_STANCES: AvatarLegendsStance[] = [
  'defend_and_maneuver',
  'advance_and_attack',
  'evade_and_observe',
];

export const AVATAR_LEGENDS_STANCE_LABELS: Record<AvatarLegendsStance, string> = {
  defend_and_maneuver: 'Defender e Manobrar',
  advance_and_attack: 'Avançar e Atacar',
  evade_and_observe: 'Evadir e Observar',
};

export type AvatarLegendsMastery = 'aprendida' | 'praticada' | 'dominada';

export const AVATAR_LEGENDS_MASTERY_LABELS: Record<AvatarLegendsMastery, string> = {
  aprendida: 'Aprendida',
  praticada: 'Praticada',
  dominada: 'Dominada',
};

export interface AvatarLegendsCombatTechnique {
  id: string;
  name: string;
  stance: AvatarLegendsStance;
  mastery: AvatarLegendsMastery;
}

/* --------------------------------------------------------------------------
   Conexões com a Party
   -------------------------------------------------------------------------- */

export interface AvatarLegendsConnection {
  id: string;
  character_name: string;
  relationship: string;
  note: string;
}

/* --------------------------------------------------------------------------
   Dados completos da ficha (armazenados em system_data_json)
   -------------------------------------------------------------------------- */

export interface AvatarLegendsSheetData {
  character_info: AvatarLegendsCharacterInfo;
  training: AvatarLegendsTrainingSelection;
  stats: Record<AvatarLegendsStat, AvatarLegendsStatRating>;
  fatigue: AvatarLegendsFatigue;
  conditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState>;
  balance: AvatarLegendsBalance;
  moves: AvatarLegendsMove[];
  combat_techniques: AvatarLegendsCombatTechnique[];
  connections: AvatarLegendsConnection[];
  notes: string;
}

/* --------------------------------------------------------------------------
   Resultado de rolagem 2d6 para Avatar Legends (PbtA)
   -------------------------------------------------------------------------- */

export type AvatarLegendsRollOutcome = 'StrongHit' | 'WeakHit' | 'Miss';

export interface AvatarLegendsRollEvaluation {
  total: number;
  modifier: number;
  outcome: AvatarLegendsRollOutcome;
  outcomeLabel: string;
}
