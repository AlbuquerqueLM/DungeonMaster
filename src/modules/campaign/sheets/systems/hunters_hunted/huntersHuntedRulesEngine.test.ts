/* ============================================================================
   DungeonMaster — Testes: Motor de Regras Caçadores Caçados (Passo 42/50)
   Valida o cálculo de penalidade de vitalidade da trilha de 7 níveis.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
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
  type HuntersHuntedHealthBox,
  type HealthState,
} from './index';

const HEALTH_STATES_ARRAY: HealthState[] = [
  'bruised',
  'hurt',
  'injured',
  'wounded',
  'maimed',
  'crippled',
  'incapacitated',
];

const makeBox = (
  index: number,
  damage: 'none' | 'bashing' | 'lethal' | 'aggravated' = 'none'
): HuntersHuntedHealthBox => ({
  index,
  state: HEALTH_STATES_ARRAY[index]!,
  damage,
});

describe('Caçadores Caçados — Penalidade de Vitalidade', () => {
  it('deve retornar penalidade zero quando nenhuma caixa está danificada', () => {
    const boxes = [0, 1, 2, 3, 4, 5, 6].map((i) => makeBox(i));
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBeNull();
    expect(result.penalty).toBe(0);
    expect(result.is_incapacitated).toBe(false);
  });

  it('deve retornar Escoriado (penalty 0) com 1 caixa contusiva', () => {
    const boxes = [makeBox(0, 'bashing'), ...[1, 2, 3, 4, 5, 6].map((i) => makeBox(i))];
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBe('bruised');
    expect(result.penalty).toBe(0);
  });

  it('deve retornar Machucado (penalty -1) com 2 caixas contusivas', () => {
    const boxes = [
      makeBox(0, 'bashing'),
      makeBox(1, 'bashing'),
      ...[2, 3, 4, 5, 6].map((i) => makeBox(i)),
    ];
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBe('hurt');
    expect(result.penalty).toBe(-1);
  });

  it('deve retornar Ferido Gravemente (penalty -2) com 4 caixas letais', () => {
    const boxes = [
      makeBox(0, 'lethal'),
      makeBox(1, 'lethal'),
      makeBox(2, 'lethal'),
      makeBox(3, 'lethal'),
      ...[4, 5, 6].map((i) => makeBox(i)),
    ];
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBe('wounded');
    expect(result.penalty).toBe(-2);
  });

  it('deve retornar Incapacitado com 7 caixas de qualquer dano', () => {
    const boxes = [0, 1, 2, 3, 4, 5, 6].map((i) => makeBox(i, 'aggravated'));
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBe('incapacitated');
    expect(result.penalty).toBe(0);
    expect(result.is_incapacitated).toBe(true);
  });

  it('deve priorizar dano Agravado sobre Letal e Contusivo', () => {
    const boxes = [
      makeBox(0, 'aggravated'),
      makeBox(1, 'lethal'),
      makeBox(2, 'bashing'),
      ...[3, 4, 5, 6].map((i) => makeBox(i)),
    ];
    const result = calculateHealthPenalty(boxes);
    expect(result.current_state).toBe('bruised');
    expect(result.penalty).toBe(0);
  });

  it('deve aceitar array vazio e retornar saudável', () => {
    const result = calculateHealthPenalty([]);
    expect(result.current_state).toBeNull();
    expect(result.penalty).toBe(0);
  });

  it('deve aceitar null/undefined e retornar array padrão de 7 caixas', () => {
    const result = validateHealthBoxes(null);
    expect(result).toHaveLength(7);
    expect(result[0]!).toEqual({ index: 0, state: 'bruised', damage: 'none' });
    expect(result[6]!).toEqual({ index: 6, state: 'incapacitated', damage: 'none' });
  });

  it('deve corrigir array com menos de 7 caixas preenchendo com none', () => {
    const result = validateHealthBoxes([makeBox(0, 'lethal')]);
    expect(result).toHaveLength(7);
    expect(result[0]!.damage).toBe('lethal');
    expect(result[1]!.damage).toBe('none');
  });
});

describe('Caçadores Caçados — Validação de Valores', () => {
  it('deve limitar atributo entre 1 e 5', () => {
    expect(validateAttributeValue(0)).toBe(1);
    expect(validateAttributeValue(1)).toBe(1);
    expect(validateAttributeValue(5)).toBe(5);
    expect(validateAttributeValue(6)).toBe(5);
    expect(validateAttributeValue(100)).toBe(5);
  });

  it('deve limitar habilidade entre 0 e 5', () => {
    expect(validateSkillValue(-1)).toBe(0);
    expect(validateSkillValue(0)).toBe(0);
    expect(validateSkillValue(5)).toBe(5);
    expect(validateSkillValue(6)).toBe(5);
  });

  it('deve limitar virtude entre 1 e 5', () => {
    expect(validateVirtueValue(0)).toBe(1);
    expect(validateVirtueValue(5)).toBe(5);
    expect(validateVirtueValue(10)).toBe(5);
  });

  it('deve limitar Humanidade entre 1 e 10', () => {
    expect(validateHumanityValue(0)).toBe(1);
    expect(validateHumanityValue(7)).toBe(7);
    expect(validateHumanityValue(10)).toBe(10);
    expect(validateHumanityValue(11)).toBe(10);
  });

  it('deve limitar Vontade Permanente entre 1 e 10', () => {
    expect(validateWillpowerPermanent(0)).toBe(1);
    expect(validateWillpowerPermanent(5)).toBe(5);
    expect(validateWillpowerPermanent(11)).toBe(10);
  });

  it('deve limitar Vontade Temporária entre 0 e 10', () => {
    expect(validateWillpowerTemporary(-1)).toBe(0);
    expect(validateWillpowerTemporary(5)).toBe(5);
    expect(validateWillpowerTemporary(11)).toBe(10);
  });

  it('deve limitar Fé Verdadeira entre 0 e 5', () => {
    expect(validateTrueFaithValue(-1)).toBe(0);
    expect(validateTrueFaithValue(3)).toBe(3);
    expect(validateTrueFaithValue(6)).toBe(5);
  });
});

describe('Caçadores Caçados — Ciclo de Dano da Caixa', () => {
  it('deve ciclar Vazio -> Contusivo -> Letal -> Agravado -> Vazio', () => {
    const box1 = cycleHealthBoxDamage(makeBox(0, 'none'));
    expect(box1.damage).toBe('bashing');

    const box2 = cycleHealthBoxDamage(box1);
    expect(box2.damage).toBe('lethal');

    const box3 = cycleHealthBoxDamage(box2);
    expect(box3.damage).toBe('aggravated');

    const box4 = cycleHealthBoxDamage(box3);
    expect(box4.damage).toBe('none');
  });
});
