/* ============================================================================
   DungeonMaster — Store de Batalha Atual (Passo 26/50)
   Zustand store para estado reativo da batalha ativa: combatentes, grid,
   portas, efeitos, posição selecionada e ferramentas táticas.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  ActiveBattleState,
  AddCombatantToActiveBattleCommand,
  AdvanceCombatTurnCommand,
  AppendCustomLogNoteCommand,
  ApplyCombatantHealthDeltaCommand,
  ApplyConditionToCombatantsCommand,
  ActiveCondition,
  Battle,
  Combatant,
  CombatantFaction,
  CombatLogEntry,
  CombatTurnState,
  ExportCombatLogMarkdownCommand,
  ExpiredConditionAlert,
  GridPosition,
  InitiativeQueueEntryDto,
  MoveCombatantTokenCommand,
  PreviousCombatTurnCommand,
  RangeMeasurement,
  RecurringEffectAlert,
  ReorderInitiativeQueueCommand,
  RemoveCombatantConditionCommand,
  RollBattleInitiativeCommand,
  SetCombatantInitiativeManualCommand,
  SetCombatantTurnActionStateCommand,
  ToggleBattleDoorCommand,
  TurnActionState,
  UndoRedoStatus,
  UpdateCombatantConditionCommand,
  WorldMap,
} from './types';
import {
  addCombatantToActiveBattle,
  advanceCombatTurn,
  applyCombatantHealthDelta,
  applyConditionToCombatants,
  appendCustomCombatLogNote,
  exportCombatLogMarkdown,
  getActiveBattleState,
  getInitiativeQueue,
  getUndoRedoStatus,
  moveCombatantToken,
  previousCombatTurn,
  redoBattleAction,
  reorderInitiativeQueue,
  removeCombatantCondition,
  removeCombatantFromBattle,
  rollBattleInitiative,
  setCombatantInitiativeManual,
  setCombatantTurnActionState,
  toggleBattleDoor,
  undoLastBattleAction,
  updateCombatantCondition,
} from './ipc';

export interface BattleStore {
  // Estado
  activeBattle: Battle | null;
  activeState: ActiveBattleState | null;
  gridMap: WorldMap | null;
  combatants: Combatant[];
  isLoading: boolean;
  error: string | null;

  // Seleção e ferramentas
  selectedCombatantId: string | null;
  hoverPosition: GridPosition | null;
  tool: 'select' | 'ruler' | 'area' | 'fog';
  rulerStart: GridPosition | null;
  rulerEnd: GridPosition | null;

  // Iniciativa e turnos
  initiativeQueue: InitiativeQueueEntryDto[];
  turnState: CombatTurnState | null;
  activeTurnCombatantId: string | null;
  autoFocusCamera: boolean;

  // Condições ativas por combatente
  conditions: Map<string, ActiveCondition[]>;
  conditionAlerts: {
    expired: ExpiredConditionAlert[];
    triggered: RecurringEffectAlert[];
  };

  // Log de combate e Undo/Redo
  combatLog: CombatLogEntry[];
  undoRedoStatus: UndoRedoStatus;

  // Ações de estado
  setActiveBattle: (battle: Battle | null) => void;
  setActiveState: (state: ActiveBattleState | null) => void;
  setGridMap: (map: WorldMap | null) => void;
  setCombatants: (combatants: Combatant[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  // Seleção
  selectCombatant: (id: string | null) => void;
  setHoverPosition: (pos: GridPosition | null) => void;
  setTool: (tool: BattleStore['tool']) => void;
  setRulerStart: (pos: GridPosition | null) => void;
  setRulerEnd: (pos: GridPosition | null) => void;
  clearRuler: () => void;

  // Iniciativa
  setInitiativeQueue: (queue: InitiativeQueueEntryDto[]) => void;
  setTurnState: (state: CombatTurnState | null) => void;
  setActiveTurnCombatantId: (id: string | null) => void;
  setAutoFocusCamera: (enabled: boolean) => void;

  // Operações de batalha
  fetchActiveBattle: (campaignId: string) => Promise<void>;
  moveCombatant: (input: MoveCombatantTokenCommand) => Promise<void>;
  toggleDoor: (input: ToggleBattleDoorCommand) => Promise<void>;
  addCombatant: (input: AddCombatantToActiveBattleCommand) => Promise<Combatant>;
  removeCombatant: (input: { battleId: string; combatantId: string }) => Promise<void>;

  // Operações de iniciativa
  rollInitiative: (input: RollBattleInitiativeCommand) => Promise<void>;
  advanceTurn: (input: AdvanceCombatTurnCommand) => Promise<void>;
  previousTurn: (input: PreviousCombatTurnCommand) => Promise<void>;
  setInitiativeManual: (input: SetCombatantInitiativeManualCommand) => Promise<void>;
  reorderQueue: (input: ReorderInitiativeQueueCommand) => Promise<void>;
  setTurnActionState: (input: SetCombatantTurnActionStateCommand) => Promise<void>;

  // Operações de saúde/dano/cura
  applyHealthDelta: (input: ApplyCombatantHealthDeltaCommand) => Promise<void>;

  // Operações de log de combate e Undo/Redo
  setCombatLog: (log: CombatLogEntry[]) => void;
  setUndoRedoStatus: (status: UndoRedoStatus) => void;
  getUndoRedoStatus: (battleId: string) => Promise<UndoRedoStatus>;
  undoLastBattleAction: (battleId: string) => Promise<void>;
  redoBattleAction: (battleId: string) => Promise<void>;
  appendCustomCombatLogNote: (input: AppendCustomLogNoteCommand) => Promise<void>;
  exportCombatLogMarkdown: (input: ExportCombatLogMarkdownCommand) => Promise<string>;

  fetchInitiativeQueue: (battleId: string) => Promise<void>;

  // Utilitários
  getCombatantById: (id: string) => Combatant | undefined;
  getFactionColor: (faction: CombatantFaction) => string;
  getTurnActionColor: (state: TurnActionState) => string;
  calculateRange: (
    from: GridPosition,
    to: GridPosition,
    cellSize: number,
    maxMoveCells: number,
    unitLabel: string
  ) => RangeMeasurement;

  clear: () => void;
}

export const useBattleStore = create<BattleStore>()(
  immer((set, get) => ({
    activeBattle: null,
    activeState: null,
    gridMap: null,
    combatants: [],
    isLoading: false,
    error: null,

    selectedCombatantId: null,
    hoverPosition: null,
    tool: 'select',
    rulerStart: null,
    rulerEnd: null,

    // Iniciativa e turnos
    initiativeQueue: [],
    turnState: null,
    activeTurnCombatantId: null,
    autoFocusCamera: true,

    // Condições ativas por combatente
    conditions: new Map(),
    conditionAlerts: {
      expired: [],
      triggered: [],
    },

    // Log de combate e Undo/Redo
    combatLog: [],
    undoRedoStatus: {
      can_undo: false,
      can_redo: false,
      pending_undo_label: null,
      pending_redo_label: null,
      history_size: 0,
    },

    setActiveBattle: (battle) => set({ activeBattle: battle }),
    setActiveState: (state) => set({ activeState: state }),
    setGridMap: (map) => set({ gridMap: map }),
    setCombatants: (combatants) => set({ combatants }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    selectCombatant: (id) => set({ selectedCombatantId: id }),
    setHoverPosition: (pos) => set({ hoverPosition: pos }),
    setTool: (tool) => set({ tool }),
    setRulerStart: (pos) => set({ rulerStart: pos }),
    setRulerEnd: (pos) => set({ rulerEnd: pos }),
    clearRuler: () => set({ rulerStart: null, rulerEnd: null }),

    fetchActiveBattle: async (campaignId) => {
      set({ isLoading: true, error: null });
      try {
        const { state } = await getActiveBattleState(campaignId);
        const combatLog: CombatLogEntry[] = state.battle.combat_log_json
          ? JSON.parse(state.battle.combat_log_json)
          : [];
        set({
          activeBattle: state.battle,
          activeState: state,
          gridMap: state.grid_map ?? null,
          combatants: state.combatants,
          conditions: new Map(state.combatants.map((c) => [c.id, c.conditions || []])),
          conditionAlerts: {
            expired: [],
            triggered: [],
          },
          combatLog,
          undoRedoStatus: {
            can_undo: false,
            can_redo: false,
            pending_undo_label: null,
            pending_redo_label: null,
            history_size: 0,
          },
          isLoading: false,
        });
        // Carrega o status de Undo/Redo.
        if (state.battle.id) {
          const status = await getUndoRedoStatus(state.battle.id);
          set({ undoRedoStatus: status });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar batalha ativa',
          isLoading: false,
        });
      }
    },

    moveCombatant: async (input) => {
      set({ error: null });
      try {
        const response = await moveCombatantToken(input);
        set((state) => {
          const c = state.combatants.find((x) => x.id === input.combatant_id);
          if (c) {
            c.grid_x = response.grid_x;
            c.grid_y = response.grid_y;
            c.updated_at = new Date().toISOString();
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao mover token' });
        throw err;
      }
    },

    toggleDoor: async (input) => {
      set({ error: null });
      try {
        const response = await toggleBattleDoor(input);
        set((state) => {
          const ds = state.activeState?.door_states.find((d) => d.wall_id === response.wall_id);
          if (ds) ds.state = response.state;
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao alternar porta' });
        throw err;
      }
    },

    addCombatant: async (input) => {
      set({ error: null });
      try {
        const { combatant } = await addCombatantToActiveBattle(input);
        set((state) => {
          state.combatants.push(combatant);
        });
        return combatant;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao adicionar combatente' });
        throw err;
      }
    },

    removeCombatant: async ({ battleId, combatantId }) => {
      set({ error: null });
      try {
        await removeCombatantFromBattle({ battle_id: battleId, combatant_id: combatantId });
        set((state) => {
          state.combatants = state.combatants.filter((c) => c.id !== combatantId);
          if (state.selectedCombatantId === combatantId) {
            state.selectedCombatantId = null;
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao remover combatente' });
        throw err;
      }
    },

    // Iniciativa e turnos
    setInitiativeQueue: (queue) => set({ initiativeQueue: queue }),
    setTurnState: (state) => set({ turnState: state }),
    setActiveTurnCombatantId: (id) => set({ activeTurnCombatantId: id }),
    setAutoFocusCamera: (enabled) => set({ autoFocusCamera: enabled }),

    rollInitiative: async (input) => {
      set({ error: null });
      try {
        const response = await rollBattleInitiative(input);
        set((state) => {
          state.turnState = {
            current_turn_index: response.current_turn_index,
            current_round: response.current_round,
            initiative_mode: input.mode,
            round_started_at: new Date().toISOString(),
          };
          state.activeTurnCombatantId =
            response.results.length > 0 ? response.results[0]!.combatant_id : null;
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao rolar iniciativa' });
        throw err;
      }
    },

    advanceTurn: async (input) => {
      set({ error: null });
      try {
        const response = await advanceCombatTurn(input);
        set((state) => {
          state.turnState = {
            current_turn_index: response.current_turn_index,
            current_round: response.current_round,
            initiative_mode: state.turnState?.initiative_mode ?? 'ALL',
            round_started_at: new Date().toISOString(),
          };
          state.activeTurnCombatantId = response.active_combatant_id ?? null;
        });
        // Recarrega o estado completo para incluir mudanças de condições após a virada.
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          await getActiveBattleState(activeBattle!.id);
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao avançar turno' });
        throw err;
      }
    },

    previousTurn: async (input) => {
      set({ error: null });
      try {
        const response = await previousCombatTurn(input);
        set((state) => {
          state.turnState = {
            current_turn_index: response.current_turn_index,
            current_round: response.current_round,
            initiative_mode: state.turnState?.initiative_mode ?? 'ALL',
            round_started_at: state.turnState?.round_started_at ?? null,
          };
          state.activeTurnCombatantId = response.active_combatant_id ?? null;
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao voltar turno' });
        throw err;
      }
    },

    setInitiativeManual: async (input) => {
      set({ error: null });
      try {
        await setCombatantInitiativeManual(input);
        set((state) => {
          const c = state.combatants.find((x) => x.id === input.combatant_id);
          if (c) {
            c.initiative = input.new_initiative;
            c.turn_action_state = 'NORMAL';
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao definir iniciativa' });
        throw err;
      }
    },

    reorderQueue: async (input) => {
      set({ error: null });
      try {
        await reorderInitiativeQueue(input);
        set((state) => {
          const orderMap = new Map(input.ordered_combatant_ids.map((id, idx) => [id, idx]));
          state.combatants.sort(
            (a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999)
          );
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao reordenar fila' });
        throw err;
      }
    },

    setTurnActionState: async (input) => {
      set({ error: null });
      try {
        await setCombatantTurnActionState(input);
        set((state) => {
          const c = state.combatants.find((x) => x.id === input.combatant_id);
          if (c) {
            c.turn_action_state = input.state;
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao definir estado de ação' });
        throw err;
      }
    },

    applyHealthDelta: async (input) => {
      set({ error: null });
      try {
        const response = await applyCombatantHealthDelta(input);
        set((state) => {
          for (const result of response.results) {
            const c = state.combatants.find((x) => x.id === result.combatant_id);
            if (c) {
              c.hp = result.new_hp;
              c.hp_temp = result.hp_temp;
              c.max_hp = result.new_max_hp;
              c.is_alive = !result.is_defeated;
              if (result.is_defeated) {
                c.turn_action_state = 'DEFEATED';
              }
              c.updated_at = new Date().toISOString();
            }
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao aplicar dano/cura' });
        throw err;
      }
    },

    applyConditionToCombatants: async (input: ApplyConditionToCombatantsCommand) => {
      set({ error: null });
      try {
        const response = await applyConditionToCombatants(input);
        set((state) => {
          for (const result of response.results) {
            if (!result.success) continue;
            // O ativo já vem do backend; vamos buscar o estado atualizado
            // para refletir imediatamente. Como não temos o ativo completo,
            // apenas garantimos que o combatente exista.
            const c = state.combatants.find((x) => x.id === result.combatant_id);
            if (!c) {
              console.warn(`Combatente ${result.combatant_id} não encontrado`);
            }
          }
        });
        // Recarrega o estado completo para incluir as novas condições
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          await getActiveBattleState(activeBattle.id);
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao aplicar condição' });
        throw err;
      }
    },

    updateCombatantCondition: async (input: UpdateCombatantConditionCommand) => {
      set({ error: null });
      try {
        await updateCombatantCondition(input);
        set((state) => {
          const c = state.combatants.find((x) => x.id === input.combatant_id);
          if (c) {
            const cond = c.conditions.find((x) => x.id === input.condition_id);
            if (cond && input.new_duration !== undefined) {
              cond.remaining_duration = input.new_duration;
            }
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao atualizar condição' });
        throw err;
      }
    },

    removeCombatantCondition: async (input: RemoveCombatantConditionCommand) => {
      set({ error: null });
      try {
        await removeCombatantCondition(input);
        set((state) => {
          const c = state.combatants.find((x) => x.id === input.combatant_id);
          if (c) {
            c.conditions = c.conditions.filter((x) => x.id !== input.condition_id);
          }
        });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao remover condição' });
        throw err;
      }
    },

    processConditionTicks: async () => {
      set({ error: null });
      try {
        // O backend processa os ticks durante advance_combat_turn.
        // Este método é um placeholder para futuras melhorias.
        // Por enquanto, apenas recarregamos o estado.
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          await getActiveBattleState(activeBattle.id);
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao processar ticks de condição' });
        throw err;
      }
    },

    setCombatLog: (log) => set({ combatLog: log }),
    setUndoRedoStatus: (status) => set({ undoRedoStatus: status }),
    getUndoRedoStatus: async (battleId: string) => {
      const status = await getUndoRedoStatus(battleId);
      set({ undoRedoStatus: status });
      return status;
    },

    undoLastBattleAction: async (battleId) => {
      set({ error: null });
      try {
        const response = await undoLastBattleAction({ battle_id: battleId });
        set((state) => {
          state.undoRedoStatus = {
            can_undo: response.can_undo,
            can_redo: response.can_redo,
            pending_undo_label: null,
            pending_redo_label: response.undone_action_label ?? null,
            history_size: 0,
          };
        });
        // Recarrega o estado completo para refletir a reversão.
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          await getActiveBattleState(activeBattle.id);
          const status = await getUndoRedoStatus(activeBattle.id);
          set({ undoRedoStatus: status });
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao desfazer ação' });
        throw err;
      }
    },

    redoBattleAction: async (battleId) => {
      set({ error: null });
      try {
        const response = await redoBattleAction({ battle_id: battleId });
        set((state) => {
          state.undoRedoStatus = {
            can_undo: response.can_undo,
            can_redo: response.can_redo,
            pending_undo_label: response.redone_action_label ?? null,
            pending_redo_label: null,
            history_size: 0,
          };
        });
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          await getActiveBattleState(activeBattle.id);
          const status = await getUndoRedoStatus(activeBattle.id);
          set({ undoRedoStatus: status });
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao refazer ação' });
        throw err;
      }
    },

    appendCustomCombatLogNote: async (input) => {
      set({ error: null });
      try {
        await appendCustomCombatLogNote(input);
        const activeBattle = get().activeBattle;
        if (activeBattle?.id) {
          const status = await getUndoRedoStatus(activeBattle.id);
          set({ undoRedoStatus: status });
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao adicionar nota ao log' });
        throw err;
      }
    },

    exportCombatLogMarkdown: async (input) => {
      set({ error: null });
      try {
        const response = await exportCombatLogMarkdown(input);
        return response.markdown;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao exportar log' });
        throw err;
      }
    },

    fetchInitiativeQueue: async (battleId) => {
      set({ error: null });
      try {
        const queue = await getInitiativeQueue(battleId);
        set({ initiativeQueue: queue });
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao carregar fila de iniciativa' });
      }
    },

    getCombatantById: (id) => {
      return get().combatants.find((c) => c.id === id);
    },

    getFactionColor: (faction) => {
      const FACTION_COLORS: Record<CombatantFaction, string> = {
        PARTY: '#D4AF37',
        ALLY: '#4A90E2',
        ENEMY: '#DC2626',
        NEUTRAL: '#D97706',
      };
      return FACTION_COLORS[faction];
    },

    getTurnActionColor: (state) => {
      const TURN_ACTION_COLORS: Record<TurnActionState, string> = {
        NORMAL: '#D4AF37',
        DELAYED: '#D97706',
        READY_ACTION: '#4A90E2',
        DEFEATED: '#DC2626',
      };
      return TURN_ACTION_COLORS[state];
    },

    calculateRange: (from, to, cellSize, maxMoveCells, unitLabel): RangeMeasurement => {
      const dx = Math.abs(to.x - from.x);
      const dy = Math.abs(to.y - from.y);
      // Distância Chebyshev para grid quadrado (movimento em 8 direções)
      // Para grid hex, usaria distância hexagonal diferente
      const cells = Math.max(dx, dy);
      const distance_px = cells * cellSize;
      const within_max_move = cells <= maxMoveCells;

      return {
        from,
        to,
        cells,
        distance_px,
        distance_units: unitLabel,
        within_max_move,
        max_move_cells: maxMoveCells,
        color: within_max_move ? 'green' : 'red',
      };
    },

    clear: () =>
      set({
        activeBattle: null,
        activeState: null,
        gridMap: null,
        combatants: [],
        conditions: new Map(),
        conditionAlerts: {
          expired: [],
          triggered: [],
        },
        combatLog: [],
        undoRedoStatus: {
          can_undo: false,
          can_redo: false,
          pending_undo_label: null,
          pending_redo_label: null,
          history_size: 0,
        },
        isLoading: false,
        error: null,
        selectedCombatantId: null,
        hoverPosition: null,
        tool: 'select',
        rulerStart: null,
        rulerEnd: null,
      }),
  }))
);
