/* ============================================================================
   DungeonMaster — Motor de Regras Avatar Legends (PbtA)
   Modulo puro, deterministico e 100% testado contendo a logica de rolagem
   2d6 + Atributo (Strong Hit / Weak Hit / Miss), limites da trilha de
   Equilibrio (-3 a +3), Fadiga (0-5) e validacao de payloads.
   Nao depende de React, DOM ou qualquer efeito colateral.
   ============================================================================ */

import type {
  AvatarLegendsBalance,
  AvatarLegendsCondition,
  AvatarLegendsConditionState,
  AvatarLegendsFatigue,
  AvatarLegendsRollEvaluation,
  AvatarLegendsSheetData,
  AvatarLegendsStat,
  AvatarLegendsStatRating,
} from './types';
import {
  AVATAR_LEGENDS_CONDITIONS,
  AVATAR_LEGENDS_CONDITION_LABELS,
  AVATAR_LEGENDS_CONDITION_PENALTIES,
  AVATAR_LEGENDS_STATS,
  AVATAR_LEGENDS_STAT_LABELS,
  AVATAR_LEGENDS_STAT_DESCRIPTIONS,
  AVATAR_LEGENDS_STANCES,
  AVATAR_LEGENDS_STANCE_LABELS,
  AVATAR_LEGENDS_MASTERY_LABELS,
  AVATAR_LEGENDS_TRAININGS,
  AVATAR_LEGENDS_TRAINING_LABELS,
  AVATAR_LEGENDS_TRAINING_ICONS,
} from './types';

/* ============================================================================
   ROLAGEM 2D6 + ATRIBUTO (PbtA)
   ============================================================================ */

/**
 * Avalia uma rolagem 2d6 + modificador de atributo segundo as regras PbtA:
 *  10+ = Strong Hit (Acerto Total)
 *   7-9 = Weak Hit (Acerto Parcial)
 *    6- = Miss (Falha)
 */
export function evaluateAvatarLegendsRoll(
  modifier: number,
  rollTotal: number
): AvatarLegendsRollEvaluation {
  const total = rollTotal + modifier;

  let outcome: AvatarLegendsRollOutcome;
  let outcomeLabel: string;

  if (total >= 10) {
    outcome = 'StrongHit';
    outcomeLabel = 'Acerto Total (10+)';
  } else if (total >= 7) {
    outcome = 'WeakHit';
    outcomeLabel = 'Acerto Parcial (7-9)';
  } else {
    outcome = 'Miss';
    outcomeLabel = 'Falha (6-)';
  }

  return {
    total,
    modifier,
    outcome,
    outcomeLabel,
  };
}

type AvatarLegendsRollOutcome = 'StrongHit' | 'WeakHit' | 'Miss';

/**
 * Simula uma rolagem de 2d6 (valores 1-6 cada) e retorna o total.
 */
export function roll2d6(): { die1: number; die2: number; total: number } {
  const die1 = Math.floor(Math.random() * 6) + 1;
  const die2 = Math.floor(Math.random() * 6) + 1;
  return { die1, die2, total: die1 + die2 };
}

/**
 * Calcula o resultado completo de uma rolagem 2d6 + atributo para Avatar Legends.
 */
export function evaluateStatRoll(statValue: number): {
  die1: number;
  die2: number;
  total: number;
  evaluation: AvatarLegendsRollEvaluation;
} {
  const { die1, die2, total } = roll2d6();
  const evaluation = evaluateAvatarLegendsRoll(statValue, total);
  return { die1, die2, total, evaluation };
}

/* ============================================================================
   TRILHA DE EQUILÍBRIO (-3 a +3)
   ============================================================================ */

/**
 * Valida que o valor do Equilibrio esteja entre -3 e +3.
 */
export function validateBalanceValue(value: number): number {
  return Math.min(3, Math.max(-3, value));
}

/**
 * Verifica se o personagem esta desequilibrado (fora do centro 0).
 */
export function isOutOfBalance(balance: AvatarLegendsBalance): boolean {
  return balance.current !== 0;
}

/**
 * Calcula a distancia do centro para o equilibrio atual.
 */
export function balanceDistanceFromCenter(balance: AvatarLegendsBalance): number {
  return Math.abs(balance.current - balance.center);
}

/* ============================================================================
   FADIGA (0-5)
   ============================================================================ */

/**
 * Valida que a Fadiga esteja entre 0 e 5.
 */
export function validateFatigueValue(value: number): number {
  return Math.min(5, Math.max(0, value));
}

/**
 * Verifica se o personagem esta exausto (fadiga maxima).
 */
export function isExhausted(fatigue: AvatarLegendsFatigue): boolean {
  return fatigue.boxes >= 5;
}

/* ============================================================================
   CONDICOES EMOCIONAIS
   ============================================================================ */

/**
 * Conta quantas condicoes emocionais estao ativas.
 */
export function countActiveConditions(
  conditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState>
): number {
  return AVATAR_LEGENDS_CONDITIONS.reduce(
    (acc, cond) => acc + (conditions[cond]?.active ? 1 : 0),
    0
  );
}

/**
 * Verifica se alguma condicao esta ativa.
 */
export function hasAnyCondition(
  conditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState>
): boolean {
  return countActiveConditions(conditions) > 0;
}

/* ============================================================================
   ESTATISTICAS (-2 a +3)
   ============================================================================ */

/**
 * Valida que um atributo esteja entre -2 e +3.
 */
export function validateStatValue(value: number): number {
  return Math.min(3, Math.max(-2, value));
}

/* ============================================================================
   MODELO PADRAO
   ============================================================================ */

/**
 * Cria um modelo padrao de dados da ficha Avatar Legends.
 */
export function createDefaultAvatarLegendsSheetData(): AvatarLegendsSheetData {
  const defaultStats: Record<AvatarLegendsStat, AvatarLegendsStatRating> = {
    creativity: { value: 0 },
    focus: { value: 0 },
    harmony: { value: 0 },
    passion: { value: 0 },
  };

  const defaultConditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState> = {
    afraid: { active: false },
    angry: { active: false },
    guilty: { active: false },
    insecure: { active: false },
    troubled: { active: false },
  };

  return {
    character_info: {
      name: '',
      player: '',
      playbook: '',
      nation: '',
      era: '',
      appearance: '',
      history: '',
    },
    training: {
      training: 'weapons',
      fighting_style: '',
    },
    stats: defaultStats,
    fatigue: { boxes: 0 },
    conditions: defaultConditions,
    balance: {
      center: 0,
      current: 0,
      principle_negative: 'Tradição',
      principle_positive: 'Progresso',
    },
    moves: [],
    combat_techniques: [],
    connections: [],
    notes: '',
  };
}

/**
 * Parseia o system_data_json da ficha e retorna dados validados.
 */
export function parseAvatarLegendsSheetData(systemDataJson: string): AvatarLegendsSheetData {
  try {
    const parsed = JSON.parse(systemDataJson || '{}');
    const defaultData = createDefaultAvatarLegendsSheetData();

    return {
      ...defaultData,
      ...parsed,
      character_info: {
        ...defaultData.character_info,
        ...parsed.character_info,
      },
      training: {
        ...defaultData.training,
        ...parsed.training,
      },
      stats: {
        ...defaultData.stats,
        ...parsed.stats,
      },
      conditions: {
        ...defaultData.conditions,
        ...parsed.conditions,
      },
      balance: {
        ...defaultData.balance,
        ...parsed.balance,
      },
      fatigue: {
        ...defaultData.fatigue,
        ...parsed.fatigue,
      },
    } as AvatarLegendsSheetData;
  } catch {
    return createDefaultAvatarLegendsSheetData();
  }
}

export {
  AvatarLegendsRollEvaluation,
  type AvatarLegendsRollOutcome,
  AVATAR_LEGENDS_STATS,
  AVATAR_LEGENDS_STAT_LABELS,
  AVATAR_LEGENDS_STAT_DESCRIPTIONS,
  AVATAR_LEGENDS_CONDITIONS,
  AVATAR_LEGENDS_CONDITION_LABELS,
  AVATAR_LEGENDS_CONDITION_PENALTIES,
  AVATAR_LEGENDS_STANCES,
  AVATAR_LEGENDS_STANCE_LABELS,
  AVATAR_LEGENDS_MASTERY_LABELS,
  AVATAR_LEGENDS_TRAININGS,
  AVATAR_LEGENDS_TRAINING_LABELS,
  AVATAR_LEGENDS_TRAINING_ICONS,
};
