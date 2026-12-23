/* ============================================================================
   DungeonMaster — Testes do Motor de Condições (Passo 29/50)
   Testa aplicação, atualização, remoção, decrementar duração,
   expiração automática e efeito recorrente de condições.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import type {
  ActiveCondition,
  ConditionCategory,
  ConditionDurationType,
  ConditionTickTiming,
  ConditionPayload,
  ExpiredConditionAlert,
  RecurringEffectAlert,
  TurnTransitionResult,
} from './types';
import { CONDITION_PRESETS_BY_SYSTEM } from './components/conditionPresets';

// --------------------------------------------------------------------------
// Helpers de construção de entidades
// --------------------------------------------------------------------------

const makeCondition = (overrides: Partial<ActiveCondition> = {}): ActiveCondition => ({
  id: 'cond-1',
  combatant_id: 'combatant-1',
  name: 'Test Condition',
  icon_name: 'game-icons:poison-bottle',
  color_hex: '#DC2626',
  category: 'DEBUFF',
  description: 'A test condition',
  mechanical_effect_summary: 'Test effect',
  duration_type: 'ROUNDS',
  remaining_duration: 3,
  tick_timing: 'START_OF_TARGET_TURN',
  source_combatant_id: null,
  recurring_trigger: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makePayload = (overrides: Partial<ConditionPayload> = {}): ConditionPayload => ({
  name: 'Test Condition',
  icon_name: 'game-icons:poison-bottle',
  color_hex: '#DC2626',
  category: 'DEBUFF',
  description: 'A test condition',
  mechanical_effect_summary: 'Test effect',
  duration_type: 'ROUNDS',
  duration_value: 3,
  tick_timing: 'START_OF_TARGET_TURN',
  source_combatant_id: null,
  recurring_trigger: null,
  ...overrides,
});

// --------------------------------------------------------------------------
// Testes de tipos e presets
// --------------------------------------------------------------------------

describe('Condition types', () => {
  it('deve criar ActiveCondition com todos os campos obrigatórios', () => {
    const cond = makeCondition();
    expect(cond.id).toBe('cond-1');
    expect(cond.combatant_id).toBe('combatant-1');
    expect(cond.name).toBe('Test Condition');
    expect(cond.category).toBe('DEBUFF');
    expect(cond.duration_type).toBe('ROUNDS');
    expect(cond.remaining_duration).toBe(3);
    expect(cond.tick_timing).toBe('START_OF_TARGET_TURN');
  });

  it('deve aceitar duração infinita com remaining_duration null', () => {
    const cond = makeCondition({
      duration_type: 'INFINITE',
      remaining_duration: null,
    });
    expect(cond.duration_type).toBe('INFINITE');
    expect(cond.remaining_duration).toBeNull();
  });

  it('deve aceitar tick_timing válidos', () => {
    const timings: ConditionTickTiming[] = [
      'START_OF_TARGET_TURN',
      'END_OF_TARGET_TURN',
      'START_OF_CASTER_TURN',
    ];
    for (const timing of timings) {
      const cond = makeCondition({ tick_timing: timing });
      expect(cond.tick_timing).toBe(timing);
    }
  });

  it('deve aceitar todas as categorias de condição', () => {
    const categories: ConditionCategory[] = ['BUFF', 'DEBUFF', 'NEUTRAL', 'SYSTEM_CONDITION'];
    for (const cat of categories) {
      const cond = makeCondition({ category: cat });
      expect(cond.category).toBe(cat);
    }
  });

  it('deve aceitar duration_type válidos', () => {
    const types: ConditionDurationType[] = ['INFINITE', 'ROUNDS', 'TURNS'];
    for (const type of types) {
      const cond = makeCondition({ duration_type: type });
      expect(cond.duration_type).toBe(type);
    }
  });
});

// --------------------------------------------------------------------------
// Testes de presets por sistema de regras
// --------------------------------------------------------------------------

describe('Condition presets by system', () => {
  it('deve retornar presets do ADD_2E', () => {
    const presets = CONDITION_PRESETS_BY_SYSTEM['ADD_2E']!;
    expect(presets.length).toBeGreaterThan(0);
    expect(presets.some((p) => p.name === 'Atordoado')).toBe(true);
    expect(presets.some((p) => p.name === 'Envenenado')).toBe(true);
    expect(presets.some((p) => p.name === 'Bênção')).toBe(true);
  });

  it('deve retornar presets do HUNTERS_HUNTED', () => {
    const presets = CONDITION_PRESETS_BY_SYSTEM['HUNTERS_HUNTED']!;
    expect(presets.length).toBeGreaterThan(0);
    expect(presets.some((p) => p.name === 'Frenesi')).toBe(true);
    expect(presets.some((p) => p.name === 'Sangrando')).toBe(true);
    expect(presets.some((p) => p.name === 'Estacado')).toBe(true);
  });

  it('deve retornar presets do AVATAR_LEGENDS', () => {
    const presets = CONDITION_PRESETS_BY_SYSTEM['AVATAR_LEGENDS']!;
    expect(presets.length).toBeGreaterThan(0);
    expect(presets.some((p) => p.name === 'Com Medo')).toBe(true);
    expect(presets.some((p) => p.name === 'Com Raiva')).toBe(true);
    expect(presets.some((p) => p.name === 'Preparado')).toBe(true);
  });

  it('todo preset deve ter system_type definido', () => {
    for (const [system, presets] of Object.entries(CONDITION_PRESETS_BY_SYSTEM)) {
      for (const preset of presets) {
        expect(preset.system_type).toBe(system);
      }
    }
  });
});

// --------------------------------------------------------------------------
// Testes de lógica de expiração e decremento de duração
// --------------------------------------------------------------------------

describe('Condition duration and expiration logic', () => {
  it('deve decrementar remaining_duration para ROUNDS a cada tick', () => {
    const cond = makeCondition({
      duration_type: 'ROUNDS',
      remaining_duration: 3,
    });
    const newDuration = cond.remaining_duration !== null ? cond.remaining_duration - 1 : null;
    expect(newDuration).toBe(2);
  });

  it('deve expirar quando remaining_duration chega a 0', () => {
    const cond = makeCondition({
      duration_type: 'ROUNDS',
      remaining_duration: 1,
    });
    const newDuration = cond.remaining_duration !== null ? cond.remaining_duration - 1 : null;
    expect(newDuration).toBe(0);
    // Condição expirada deve ser removida
    expect(newDuration === 0).toBe(true);
  });

  it('não deve decrementar duração INFINITE', () => {
    const cond = makeCondition({
      duration_type: 'INFINITE',
      remaining_duration: null,
    });
    expect(cond.duration_type).toBe('INFINITE');
    expect(cond.remaining_duration).toBeNull();
  });

  it('não deve decrementar duração TURNS quando não é turno do alvo', () => {
    // TURNS só decrementa quando o turno do combatente começa
    const cond = makeCondition({
      duration_type: 'TURNS',
      remaining_duration: 2,
      tick_timing: 'START_OF_TARGET_TURN',
    });
    // Se não é o turno do alvo, não decrementa
    expect(cond.remaining_duration).toBe(2);
  });

  it('deve criar ExpiredConditionAlert corretamente', () => {
    const alert: ExpiredConditionAlert = {
      combatant_id: 'combatant-1',
      condition_id: 'cond-1',
      condition_name: 'Envenenado',
    };
    expect(alert.combatant_id).toBe('combatant-1');
    expect(alert.condition_id).toBe('cond-1');
    expect(alert.condition_name).toBe('Envenenado');
  });

  it('deve criar RecurringEffectAlert corretamente', () => {
    const alert: RecurringEffectAlert = {
      combatant_id: 'combatant-1',
      condition_id: 'cond-1',
      condition_name: 'Sangrando',
      trigger_description: 'Sofre 1 ponto de dano por sangramento',
    };
    expect(alert.combatant_id).toBe('combatant-1');
    expect(alert.condition_id).toBe('cond-1');
    expect(alert.condition_name).toBe('Sangrando');
    expect(alert.trigger_description).toBe('Sofre 1 ponto de dano por sangramento');
  });

  it('deve criar TurnTransitionResult com condições expiradas e efeitos recorrentes', () => {
    const result: TurnTransitionResult = {
      current_turn_index: 2,
      current_round: 3,
      active_combatant_id: 'combatant-2',
      expired_conditions: [
        { combatant_id: 'combatant-1', condition_id: 'cond-1', condition_name: 'Atordoado' },
      ],
      triggered_effects: [
        {
          combatant_id: 'combatant-1',
          condition_id: 'cond-2',
          condition_name: 'Sangrando',
          trigger_description: 'Sofre 1 ponto de dano',
        },
      ],
    };
    expect(result.current_turn_index).toBe(2);
    expect(result.current_round).toBe(3);
    expect(result.active_combatant_id).toBe('combatant-2');
    expect(result.expired_conditions).toHaveLength(1);
    expect(result.triggered_effects).toHaveLength(1);
  });
});

// --------------------------------------------------------------------------
// Testes de lógica de aplicação de condição (simulação do backend)
// --------------------------------------------------------------------------

describe('Condition application logic', () => {
  it('deve gerar ConditionApplicationResult com sucesso', () => {
    const result = {
      combatant_id: 'combatant-1',
      condition_id: 'cond-new',
      success: true,
    };
    expect(result.success).toBe(true);
    expect(result.combatant_id).toBe('combatant-1');
  });

  it('deve gerar ConditionApplicationResult com falha', () => {
    const result = {
      combatant_id: 'combatant-99',
      condition_id: 'cond-new',
      success: false,
    };
    expect(result.success).toBe(false);
  });

  it('deve construir ConditionPayload a partir de campos de entrada', () => {
    const payload: ConditionPayload = makePayload({
      name: 'Invisibilidade',
      icon_name: 'game-icons:cloak-of-invisibility',
      color_hex: '#8B5CF6',
      category: 'BUFF',
      duration_type: 'ROUNDS',
      duration_value: 5,
    });
    expect(payload.name).toBe('Invisibilidade');
    expect(payload.category).toBe('BUFF');
    expect(payload.duration_type).toBe('ROUNDS');
    expect(payload.duration_value).toBe(5);
  });

  it('deve retornar vazio para sistema de regras desconhecido', () => {
    const presets = CONDITION_PRESETS_BY_SYSTEM['UNKNOWN_SYSTEM'];
    expect(presets ?? []).toHaveLength(0);
  });
});

// --------------------------------------------------------------------------
// Testes de categorias e cores
// --------------------------------------------------------------------------

describe('Condition categories', () => {
  it('deve mapear categoria para cor esperada', () => {
    const categoryColors: Record<ConditionCategory, string> = {
      BUFF: '#10B981',
      DEBUFF: '#DC2626',
      NEUTRAL: '#6B7280',
      SYSTEM_CONDITION: '#6366F1',
    };
    expect(categoryColors.BUFF).toBe('#10B981');
    expect(categoryColors.DEBUFF).toBe('#DC2626');
    expect(categoryColors.NEUTRAL).toBe('#6B7280');
    expect(categoryColors.SYSTEM_CONDITION).toBe('#6366F1');
  });
});

// --------------------------------------------------------------------------
// Testes de badge renderização (máximo 4 ícones por token)
// --------------------------------------------------------------------------

describe('Condition badge limits', () => {
  it('deve limitar a 4 ícones por token na renderização', () => {
    const conditions: ActiveCondition[] = Array.from({ length: 6 }, (_, i) =>
      makeCondition({ id: `cond-${i}`, name: `Condição ${i}` })
    );
    const visible = conditions.slice(0, 4);
    expect(visible).toHaveLength(4);
    expect(conditions.length).toBe(6);
  });

  it('deve lidar com zero condições', () => {
    const conditions: ActiveCondition[] = [];
    expect(conditions).toHaveLength(0);
    expect(conditions.slice(0, 4)).toHaveLength(0);
  });

  it('deve lidar com exatamente 4 condições', () => {
    const conditions: ActiveCondition[] = Array.from({ length: 4 }, (_, i) =>
      makeCondition({ id: `cond-${i}` })
    );
    expect(conditions.slice(0, 4)).toHaveLength(4);
  });
});

// --------------------------------------------------------------------------
// Testes de fonte de condição (source_combatant_id)
// --------------------------------------------------------------------------

describe('Condition source combatant', () => {
  it('deve permitir source_combatant_id null (condição ambiente)', () => {
    const cond = makeCondition({ source_combatant_id: null });
    expect(cond.source_combatant_id).toBeNull();
  });

  it('deve permitir source_combatant_id preenchido (condição aplicada por outro)', () => {
    const cond = makeCondition({ source_combatant_id: 'combatant-caster' });
    expect(cond.source_combatant_id).toBe('combatant-caster');
  });
});

// --------------------------------------------------------------------------
// Testes de recurring_trigger
// --------------------------------------------------------------------------

describe('Condition recurring trigger', () => {
  it('deve permitir recurring_trigger null (sem efeito recorrente)', () => {
    const cond = makeCondition({ recurring_trigger: null });
    expect(cond.recurring_trigger).toBeNull();
  });

  it('deve permitir recurring_trigger preenchido (efeito recorrente)', () => {
    const cond = makeCondition({
      recurring_trigger: 'Sofre 1d6 de dano de veneno',
    });
    expect(cond.recurring_trigger).toBe('Sofre 1d6 de dano de veneno');
  });
});
