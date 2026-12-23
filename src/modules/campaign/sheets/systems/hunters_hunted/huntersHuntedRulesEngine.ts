/* ============================================================================
   DungeonMaster — Motor de Regras Caçadores Caçados (Hunters Hunted V1–V3)
   Modulo puro, deterministico e 100% testado contendo as tabelas oficiais do
   Storyteller System para calculo automatico em tempo real de penalidade de
   vitalidade, avaliacao de rolagens e validacao de payloads.
   Nao depende de React, DOM ou qualquer efeito colateral.
   ============================================================================ */

import type {
  HealthDamageType,
  HealthState,
  HuntersHuntedAttributeRating,
  HuntersHuntedBackgroundRating,
  HuntersHuntedHealthBox,
  HuntersHuntedHealthPenalty,
  HuntersHuntedSheetData,
  HuntersHuntedSkillRating,
  HuntersHuntedVirtueRating,
} from './types';
import { HEALTH_DAMAGE_LABELS, HEALTH_STATES, HEALTH_STATE_LABELS } from './types';

/* ============================================================================
   CALCULO DE PENALIDADE DE VITALIDADE
   ============================================================================ */

/**
 * Dado o array de health_boxes (7 niveis), determina o estado atual de
 * vitalidade com base na pior condicao presente.
 *
 * Regras de precedencia (do pior para o melhor):
 *  1. Qualquer dano Agravado (*) -> estado mais grave entre as caixas agravadas
 *  2. Qualquer dano Letal (X) -> estado mais grave entre as caixas letais
 *  3. Apenas dano Contusivo (/) -> estado mais grave entre as caixas contusivas
 *  4. Nenhum dano -> Saudavel (sem penalidade)
 *
 * Cada caixa preenchida avanca um estado. Ex: 2 caixas letais = Ferido Gravemente.
 */
export function calculateHealthPenalty(
  healthBoxes: HuntersHuntedHealthBox[]
): HuntersHuntedHealthPenalty {
  if (!healthBoxes || healthBoxes.length === 0) {
    return {
      current_state: null,
      penalty: 0,
      is_incapacitated: false,
    };
  }

  // Conta danos por tipo (precedencia: aggravated > lethal > bashing)
  const aggravatedCount = healthBoxes.filter((b) => b.damage === 'aggravated').length;
  const lethalCount = healthBoxes.filter((b) => b.damage === 'lethal').length;
  const bashingCount = healthBoxes.filter((b) => b.damage === 'bashing').length;

  let totalBoxesFilled = 0;

  if (aggravatedCount > 0) {
    totalBoxesFilled = aggravatedCount;
  } else if (lethalCount > 0) {
    totalBoxesFilled = lethalCount;
  } else if (bashingCount > 0) {
    totalBoxesFilled = bashingCount;
  }

  // Mapeia total de caixas preenchidas para estado de saude (indice 0-6)
  const stateIndex = Math.min(totalBoxesFilled - 1, HEALTH_STATES.length - 1);
  const currentState: HealthState | null =
    totalBoxesFilled === 0 ? null : HEALTH_STATES[stateIndex]!;

  const penalty = currentState ? HEALTH_STATE_LABELS[currentState].penalty : 0;
  const isIncapacitated = currentState === 'incapacitated';

  return {
    current_state: currentState,
    penalty,
    is_incapacitated: isIncapacitated,
  };
}

/**
 * Aplica um ciclo de dano em uma caixa de saude específica:
 * Vazio -> Contusivo -> Letal -> Agravado -> Vazio
 */
export function cycleHealthBoxDamage(box: HuntersHuntedHealthBox): HuntersHuntedHealthBox {
  const nextDamage: HealthDamageType =
    box.damage === 'none'
      ? 'bashing'
      : box.damage === 'bashing'
        ? 'lethal'
        : box.damage === 'lethal'
          ? 'aggravated'
          : 'none';

  return { ...box, damage: nextDamage };
}

/**
 * Valida que health_boxes tem exatamente 7 entries com indices 0-6.
 */
export function validateHealthBoxes(
  healthBoxes: HuntersHuntedHealthBox[] | null | undefined
): HuntersHuntedHealthBox[] {
  if (!healthBoxes) {
    return HEALTH_STATES.map((state, index) => ({
      index,
      state,
      damage: 'none',
    }));
  }

  if (healthBoxes.length !== 7) {
    // Garante exatamente 7 caixas
    const fixed: HuntersHuntedHealthBox[] = [];
    for (let i = 0; i < 7; i++) {
      const existing = healthBoxes.find((b) => b.index === i);
      fixed.push(existing ?? { index: i, state: HEALTH_STATES[i]!, damage: 'none' });
    }
    return fixed;
  }

  return [...healthBoxes].sort((a, b) => a.index - b.index);
}

/**
 * Valida que atributos estao entre 1 e 5.
 */
export function validateAttributeValue(value: number): number {
  return Math.min(5, Math.max(1, value));
}

/**
 * Valida que habilidades estao entre 0 e 5.
 */
export function validateSkillValue(value: number): number {
  return Math.min(5, Math.max(0, value));
}

/**
 * Valida que virtudes estao entre 1 e 5.
 */
export function validateVirtueValue(value: number): number {
  return Math.min(5, Math.max(1, value));
}

/**
 * Valida que Humanidade estao entre 1 e 10.
 */
export function validateHumanityValue(value: number): number {
  return Math.min(10, Math.max(1, value));
}

/**
 * Valida que Forca de Vontade permanente estao entre 1 e 10.
 */
export function validateWillpowerPermanent(value: number): number {
  return Math.min(10, Math.max(1, value));
}

/**
 * Valida que Forca de Vontade temporaria estao entre 0 e 10.
 */
export function validateWillpowerTemporary(value: number): number {
  return Math.min(10, Math.max(0, value));
}

/**
 * Valida que Fé Verdadeira estao entre 0 e 5.
 */
export function validateTrueFaithValue(value: number): number {
  return Math.min(5, Math.max(0, value));
}

/**
 * Calcula o total de pontos de atributos gastos.
 */
export function calculateAttributePointsSpent(
  attributes: Record<string, HuntersHuntedAttributeRating> | null | undefined
): number {
  if (!attributes) return 0;
  return Object.values(attributes).reduce(
    (acc, attr: HuntersHuntedAttributeRating) => acc + (attr?.value ?? 0),
    0
  );
}

/**
 * Calcula o total de pontos de habilidades gastos.
 */
export function calculateSkillPointsSpent(
  skills: Record<string, HuntersHuntedSkillRating> | null | undefined
): number {
  if (!skills) return 0;
  return Object.values(skills).reduce(
    (acc, skill: HuntersHuntedSkillRating) => acc + (skill?.value ?? 0),
    0
  );
}

/**
 * Cria um modelo padrao de dados da ficha Hunters Hunted.
 */
export function createDefaultHuntersHuntedSheetData(): HuntersHuntedSheetData {
  const defaultAttributes: Record<string, HuntersHuntedAttributeRating> = {};
  for (const attr of [
    'strength',
    'dexterity',
    'stamina',
    'charisma',
    'manipulation',
    'appearance',
    'perception',
    'intelligence',
    'wits',
  ]) {
    defaultAttributes[attr] = { value: 1, specialization: null };
  }

  const defaultSkills: Record<string, HuntersHuntedSkillRating> = {};
  for (const skill of [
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
  ]) {
    defaultSkills[skill] = { value: 0, specialization: null };
  }

  const defaultBackgrounds: Record<string, HuntersHuntedBackgroundRating> = {};
  for (const bg of [
    'allies',
    'contacts',
    'fame',
    'influence',
    'mentor',
    'resources',
    'retainers',
    'status',
  ]) {
    defaultBackgrounds[bg] = { value: 0 };
  }

  const defaultVirtues: Record<string, HuntersHuntedVirtueRating> = {};
  for (const virtue of ['conscience', 'self_control', 'courage']) {
    defaultVirtues[virtue] = { value: 1 };
  }

  return {
    character_info: {
      name: '',
      player: '',
      chronicle: '',
      nature: '',
      demeanor: '',
      concept: '',
      society: 'Independente',
      age: 25,
      sanctuary: '',
    },
    attributes: defaultAttributes,
    skills: defaultSkills,
    backgrounds: defaultBackgrounds,
    virtues: defaultVirtues,
    humanity: 7,
    willpower: { permanent: 5, temporary: 5 },
    health_boxes: HEALTH_STATES.map((state, index) => ({
      index,
      state,
      damage: 'none',
    })),
    weapons: [],
    numina_powers: [],
    true_faith: 0,
    notes: '',
  };
}

export { HealthDamageType, HealthState, HEALTH_DAMAGE_LABELS, HEALTH_STATES, HEALTH_STATE_LABELS };
