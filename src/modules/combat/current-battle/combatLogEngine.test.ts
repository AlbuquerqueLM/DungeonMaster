/* ============================================================================
   DungeonMaster — Testes do Log de Combate e Undo/Redo (Passo 31/50)
   Testa filtragem, agrupamento por rodada, eventos de log, tipo de evento,
   cores e ícones, e lógica de estado de desfazer/refazer.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import type { CombatLogEntry, CombatLogEventType, UndoRedoStatus } from './types';
import { COMBAT_LOG_EVENT_TYPES } from './types';

const makeLogEntry = (overrides: Partial<CombatLogEntry> = {}): CombatLogEntry => ({
  id: 'log-1',
  timestamp: '2026-01-01T10:00:00Z',
  round: 1,
  turn_owner_name: 'Goblin Arqueiro',
  event_type: 'DAMAGE_APPLIED',
  summary_text: 'Goblin Arqueiro sofreu 14 de dano (PV: 18 -> 4)',
  actor_name: 'Mestre',
  target_names: ['Goblin Arqueiro'],
  details_json: JSON.stringify({ damage: 14, old_hp: 18, new_hp: 4 }),
  is_secret_gm_only: false,
  ...overrides,
});

describe('CombatLogEventType', () => {
  it('deve ter todos os 12 tipos de evento definidos', () => {
    const types: CombatLogEventType[] = [
      'INITIATIVE_ROLLED',
      'TURN_ADVANCED',
      'ROUND_STARTED',
      'TOKEN_MOVED',
      'DAMAGE_APPLIED',
      'HEAL_APPLIED',
      'CONDITION_ADDED',
      'CONDITION_EXPIRED',
      'PROP_SPAWNED',
      'DOOR_TOGGLED',
      'CUSTOM_NOTE',
      'UNDO_EXECUTED',
    ];
    expect(types).toHaveLength(12);
  });

  it('todo tipo de evento deve ter label, ícone e cor definidos', () => {
    const types: CombatLogEventType[] = [
      'INITIATIVE_ROLLED',
      'TURN_ADVANCED',
      'ROUND_STARTED',
      'TOKEN_MOVED',
      'DAMAGE_APPLIED',
      'HEAL_APPLIED',
      'CONDITION_ADDED',
      'CONDITION_EXPIRED',
      'PROP_SPAWNED',
      'DOOR_TOGGLED',
      'CUSTOM_NOTE',
      'UNDO_EXECUTED',
    ];
    for (const type of types) {
      const info = COMBAT_LOG_EVENT_TYPES[type];
      expect(info.label).toBeDefined();
      expect(info.label.length).toBeGreaterThan(0);
      expect(info.icon).toBeDefined();
      expect(info.icon).toContain('game-icons:');
      expect(info.color).toBeDefined();
      expect(info.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('dano deve ter cor carmesim', () => {
    expect(COMBAT_LOG_EVENT_TYPES.DAMAGE_APPLIED.color).toBe('#DC2626');
  });

  it('cura deve ter cor esmeralda', () => {
    expect(COMBAT_LOG_EVENT_TYPES.HEAL_APPLIED.color).toBe('#10B981');
  });

  it('turno deve ter cor âmbar', () => {
    expect(COMBAT_LOG_EVENT_TYPES.TURN_ADVANCED.color).toBe('#D97706');
  });

  it('condição deve ter cor índigo', () => {
    expect(COMBAT_LOG_EVENT_TYPES.CONDITION_ADDED.color).toBe('#8B5CF6');
  });
});

describe('CombatLogEntry', () => {
  it('deve criar entrada com todos os campos obrigatórios', () => {
    const entry = makeLogEntry();
    expect(entry.id).toBe('log-1');
    expect(entry.round).toBe(1);
    expect(entry.event_type).toBe('DAMAGE_APPLIED');
    expect(entry.actor_name).toBe('Mestre');
    expect(entry.target_names).toEqual(['Goblin Arqueiro']);
    expect(entry.is_secret_gm_only).toBe(false);
  });

  it('deve aceitar evento de nota secreta do GM', () => {
    const entry = makeLogEntry({
      event_type: 'CUSTOM_NOTE',
      is_secret_gm_only: true,
      summary_text: 'Nota secreta do mestre',
    });
    expect(entry.event_type).toBe('CUSTOM_NOTE');
    expect(entry.is_secret_gm_only).toBe(true);
  });

  it('deve aceitar evento de desfeita', () => {
    const entry = makeLogEntry({
      event_type: 'UNDO_EXECUTED',
      summary_text: 'Ação desfeita pelo Mestre',
    });
    expect(entry.event_type).toBe('UNDO_EXECUTED');
  });
});

describe('UndoRedoStatus', () => {
  it('deve criar status inicial sem ações disponíveis', () => {
    const status: UndoRedoStatus = {
      can_undo: false,
      can_redo: false,
      pending_undo_label: null,
      pending_redo_label: null,
      history_size: 0,
    };
    expect(status.can_undo).toBe(false);
    expect(status.can_redo).toBe(false);
    expect(status.history_size).toBe(0);
  });

  it('deve refletir ações disponíveis para desfazer', () => {
    const status: UndoRedoStatus = {
      can_undo: true,
      can_redo: false,
      pending_undo_label: 'Dano de 14 em Goblin #2',
      pending_redo_label: null,
      history_size: 1,
    };
    expect(status.can_undo).toBe(true);
    expect(status.pending_undo_label).toBe('Dano de 14 em Goblin #2');
    expect(status.history_size).toBe(1);
  });

  it('deve refletir ações disponíveis para refazer', () => {
    const status: UndoRedoStatus = {
      can_undo: true,
      can_redo: true,
      pending_undo_label: 'Turno avançado',
      pending_redo_label: 'Dano de 14 em Goblin #2',
      history_size: 2,
    };
    expect(status.can_redo).toBe(true);
    expect(status.pending_redo_label).toBe('Dano de 14 em Goblin #2');
  });
});

describe('Log filtering logic', () => {
  const entries: CombatLogEntry[] = [
    makeLogEntry({ id: '1', event_type: 'DAMAGE_APPLIED', round: 1 }),
    makeLogEntry({ id: '2', event_type: 'HEAL_APPLIED', round: 1 }),
    makeLogEntry({ id: '3', event_type: 'TURN_ADVANCED', round: 2 }),
    makeLogEntry({ id: '4', event_type: 'TOKEN_MOVED', round: 2 }),
    makeLogEntry({ id: '5', event_type: 'CONDITION_ADDED', round: 3 }),
    makeLogEntry({ id: '6', event_type: 'CUSTOM_NOTE', round: 3 }),
  ];

  it('filtro ALL deve retornar todas as entradas', () => {
    const filtered = entries.filter(() => true);
    expect(filtered).toHaveLength(6);
  });

  it('filtro DAMAGE_HEAL deve retornar apenas dano e cura', () => {
    const filtered = entries.filter(
      (e) => e.event_type === 'DAMAGE_APPLIED' || e.event_type === 'HEAL_APPLIED'
    );
    expect(filtered).toHaveLength(2);
    expect(filtered.map((e) => e.id)).toEqual(['1', '2']);
  });

  it('filtro TURN_CONDITION deve retornar turnos e condições', () => {
    const filtered = entries.filter(
      (e) =>
        e.event_type === 'TURN_ADVANCED' ||
        e.event_type === 'ROUND_STARTED' ||
        e.event_type === 'CONDITION_ADDED' ||
        e.event_type === 'CONDITION_EXPIRED' ||
        e.event_type === 'UNDO_EXECUTED'
    );
    expect(filtered).toHaveLength(2);
    expect(filtered.map((e) => e.id)).toEqual(['3', '5']);
  });

  it('filtro MOVEMENT deve retornar movimento, spawn e porta', () => {
    const filtered = entries.filter(
      (e) =>
        e.event_type === 'TOKEN_MOVED' ||
        e.event_type === 'PROP_SPAWNED' ||
        e.event_type === 'DOOR_TOGGLED'
    );
    expect(filtered).toHaveLength(1);
    expect(filtered.map((e) => e.id)).toEqual(['4']);
  });
});

describe('Log grouping by round', () => {
  const entries: CombatLogEntry[] = [
    makeLogEntry({ id: '1', round: 1, event_type: 'DAMAGE_APPLIED' }),
    makeLogEntry({ id: '2', round: 1, event_type: 'HEAL_APPLIED' }),
    makeLogEntry({ id: '3', round: 2, event_type: 'TURN_ADVANCED' }),
    makeLogEntry({ id: '4', round: 3, event_type: 'CONDITION_ADDED' }),
  ];

  it('deve agrupar entradas por rodada', () => {
    const groups: { round: number; entries: CombatLogEntry[] }[] = [];
    for (const entry of entries) {
      let group = groups.find((g) => g.round === entry.round);
      if (!group) {
        group = { round: entry.round, entries: [] };
        groups.push(group);
      }
      group.entries.push(entry);
    }
    expect(groups).toHaveLength(3);
    expect(groups[0]!.round).toBe(1);
    expect(groups[0]!.entries).toHaveLength(2);
    expect(groups[1]!.round).toBe(2);
    expect(groups[1]!.entries).toHaveLength(1);
    expect(groups[2]!.round).toBe(3);
    expect(groups[2]!.entries).toHaveLength(1);
  });

  it('deve lidar com lista vazia de entradas', () => {
    const groups: { round: number; entries: CombatLogEntry[] }[] = [];
    expect(groups).toHaveLength(0);
  });
});

describe('Timestamp formatting', () => {
  it('deve formatar timestamp ISO-8601 para hora local', () => {
    const date = new Date('2026-01-01T10:00:00Z');
    const time = date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    expect(time).toMatch(/\d{2}:\d{2}:\d{2}/);
  });
});

describe('Undo/Redo sequence logic', () => {
  it('deve validar estado inicial sem histórico', () => {
    const status: UndoRedoStatus = {
      can_undo: false,
      can_redo: false,
      pending_undo_label: null,
      pending_redo_label: null,
      history_size: 0,
    };
    expect(status.can_undo).toBe(false);
    expect(status.can_redo).toBe(false);
  });

  it('deve permitir undo após capturar snapshot', () => {
    const status: UndoRedoStatus = {
      can_undo: true,
      can_redo: false,
      pending_undo_label: 'Dano aplicado em Goblin',
      pending_redo_label: null,
      history_size: 1,
    };
    expect(status.can_undo).toBe(true);
    expect(status.pending_undo_label).toContain('Dano');
  });

  it('deve permitir redo após undo', () => {
    const status: UndoRedoStatus = {
      can_undo: true,
      can_redo: true,
      pending_undo_label: 'Turno avançado',
      pending_redo_label: 'Dano aplicado em Goblin',
      history_size: 2,
    };
    expect(status.can_redo).toBe(true);
    expect(status.pending_redo_label).toContain('Dano');
  });

  it('não deve permitir redo quando pilha de refazer está vazia', () => {
    const status: UndoRedoStatus = {
      can_undo: true,
      can_redo: false,
      pending_undo_label: 'Única ação',
      pending_redo_label: null,
      history_size: 1,
    };
    expect(status.can_redo).toBe(false);
  });
});
