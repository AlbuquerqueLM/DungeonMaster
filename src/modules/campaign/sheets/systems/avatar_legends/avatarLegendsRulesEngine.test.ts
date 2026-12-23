/* ============================================================================
   DungeonMaster — Testes: Motor de Regras Avatar Legends (Passo 42/50)
   Valida rolagens 2d6 (PbtA), limites de Equilíbrio (-3 a +3) e Fadiga (0-5).
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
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
  type AvatarLegendsCondition,
  type AvatarLegendsConditionState,
} from './index';

describe('Avatar Legends — Rolagem 2d6 (PbtA)', () => {
  it('deve classificar 10+ como Strong Hit', () => {
    const result = evaluateAvatarLegendsRoll(0, 10);
    expect(result.outcome).toBe('StrongHit');
    expect(result.outcomeLabel).toBe('Acerto Total (10+)');
    expect(result.total).toBe(10);
  });

  it('deve classificar 11 com modificador +2 como Strong Hit', () => {
    const result = evaluateAvatarLegendsRoll(2, 9);
    expect(result.outcome).toBe('StrongHit');
    expect(result.total).toBe(11);
  });

  it('deve classificar 7-9 como Weak Hit', () => {
    const result = evaluateAvatarLegendsRoll(0, 7);
    expect(result.outcome).toBe('WeakHit');
    expect(result.outcomeLabel).toBe('Acerto Parcial (7-9)');
    expect(result.total).toBe(7);

    const result2 = evaluateAvatarLegendsRoll(0, 9);
    expect(result2.outcome).toBe('WeakHit');
    expect(result2.total).toBe(9);
  });

  it('deve classificar 6- como Miss', () => {
    const result = evaluateAvatarLegendsRoll(0, 6);
    expect(result.outcome).toBe('Miss');
    expect(result.outcomeLabel).toBe('Falha (6-)');
    expect(result.total).toBe(6);

    const result2 = evaluateAvatarLegendsRoll(-2, 5);
    expect(result2.outcome).toBe('Miss');
    expect(result2.total).toBe(3);
  });

  it('deve rolar 2d6 com valores entre 2 e 12', () => {
    for (let i = 0; i < 100; i++) {
      const { die1, die2, total } = roll2d6();
      expect(die1).toBeGreaterThanOrEqual(1);
      expect(die1).toBeLessThanOrEqual(6);
      expect(die2).toBeGreaterThanOrEqual(1);
      expect(die2).toBeLessThanOrEqual(6);
      expect(total).toBe(die1 + die2);
      expect(total).toBeGreaterThanOrEqual(2);
      expect(total).toBeLessThanOrEqual(12);
    }
  });

  it('deve avaliar rolagem completa com atributo', () => {
    const result = evaluateStatRoll(2);
    expect(result.total).toBeGreaterThanOrEqual(2);
    expect(result.total).toBeLessThanOrEqual(14);
    expect(result.evaluation.modifier).toBe(2);
    expect(['StrongHit', 'WeakHit', 'Miss']).toContain(result.evaluation.outcome);
  });
});

describe('Avatar Legends — Trilha de Equilíbrio (-3 a +3)', () => {
  it('deve validar valor entre -3 e +3', () => {
    expect(validateBalanceValue(-5)).toBe(-3);
    expect(validateBalanceValue(-3)).toBe(-3);
    expect(validateBalanceValue(0)).toBe(0);
    expect(validateBalanceValue(3)).toBe(3);
    expect(validateBalanceValue(5)).toBe(3);
  });

  it('deve identificar quando está fora de equilíbrio', () => {
    expect(
      isOutOfBalance({ center: 0, current: 0, principle_negative: '', principle_positive: '' })
    ).toBe(false);
    expect(
      isOutOfBalance({ center: 0, current: 1, principle_negative: '', principle_positive: '' })
    ).toBe(true);
    expect(
      isOutOfBalance({ center: 0, current: -2, principle_negative: '', principle_positive: '' })
    ).toBe(true);
  });

  it('deve calcular distância do centro', () => {
    expect(
      balanceDistanceFromCenter({
        center: 0,
        current: 0,
        principle_negative: '',
        principle_positive: '',
      })
    ).toBe(0);
    expect(
      balanceDistanceFromCenter({
        center: 0,
        current: 3,
        principle_negative: '',
        principle_positive: '',
      })
    ).toBe(3);
    expect(
      balanceDistanceFromCenter({
        center: 0,
        current: -3,
        principle_negative: '',
        principle_positive: '',
      })
    ).toBe(3);
    expect(
      balanceDistanceFromCenter({
        center: 2,
        current: -1,
        principle_negative: '',
        principle_positive: '',
      })
    ).toBe(3);
  });
});

describe('Avatar Legends — Fadiga (0-5)', () => {
  it('deve validar fadiga entre 0 e 5', () => {
    expect(validateFatigueValue(-1)).toBe(0);
    expect(validateFatigueValue(0)).toBe(0);
    expect(validateFatigueValue(3)).toBe(3);
    expect(validateFatigueValue(5)).toBe(5);
    expect(validateFatigueValue(10)).toBe(5);
  });
});

describe('Avatar Legends — Condições Emocionais', () => {
  it('deve contar condições ativas', () => {
    const conditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState> = {
      afraid: { active: true },
      angry: { active: false },
      guilty: { active: true },
      insecure: { active: false },
      troubled: { active: false },
    };
    expect(countActiveConditions(conditions)).toBe(2);
    expect(hasAnyCondition(conditions)).toBe(true);
  });

  it('deve retornar false quando nenhuma condição está ativa', () => {
    const conditions: Record<AvatarLegendsCondition, AvatarLegendsConditionState> = {
      afraid: { active: false },
      angry: { active: false },
      guilty: { active: false },
      insecure: { active: false },
      troubled: { active: false },
    };
    expect(countActiveConditions(conditions)).toBe(0);
    expect(hasAnyCondition(conditions)).toBe(false);
  });
});

describe('Avatar Legends — Dados Padrão', () => {
  it('deve criar dados padrão com estatísticas em 0', () => {
    const data = createDefaultAvatarLegendsSheetData();
    expect(data.stats.creativity.value).toBe(0);
    expect(data.stats.focus.value).toBe(0);
    expect(data.stats.harmony.value).toBe(0);
    expect(data.stats.passion.value).toBe(0);
    expect(data.fatigue.boxes).toBe(0);
    expect(data.balance.current).toBe(0);
    expect(data.balance.center).toBe(0);
    expect(Object.values(data.conditions).every((c) => !c.active)).toBe(true);
  });

  it('deve validar atributos entre -2 e +3', () => {
    expect(validateStatValue(-3)).toBe(-2);
    expect(validateStatValue(-2)).toBe(-2);
    expect(validateStatValue(0)).toBe(0);
    expect(validateStatValue(3)).toBe(3);
    expect(validateStatValue(4)).toBe(3);
  });
});
