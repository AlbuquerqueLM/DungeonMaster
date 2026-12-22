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
  Battle,
  Combatant,
  CombatantFaction,
  GridPosition,
  MoveCombatantTokenCommand,
  RangeMeasurement,
  ToggleBattleDoorCommand,
  WorldMap,
} from './types';
import {
  addCombatantToActiveBattle,
  getActiveBattleState,
  moveCombatantToken,
  removeCombatantFromBattle,
  toggleBattleDoor,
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

  // Operações de batalha
  fetchActiveBattle: (campaignId: string) => Promise<void>;
  moveCombatant: (input: MoveCombatantTokenCommand) => Promise<void>;
  toggleDoor: (input: ToggleBattleDoorCommand) => Promise<void>;
  addCombatant: (input: AddCombatantToActiveBattleCommand) => Promise<Combatant>;
  removeCombatant: (input: { battleId: string; combatantId: string }) => Promise<void>;

  // Utilitários
  getCombatantById: (id: string) => Combatant | undefined;
  getFactionColor: (faction: CombatantFaction) => string;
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
        set({
          activeBattle: state.battle,
          activeState: state,
          gridMap: state.grid_map ?? null,
          combatants: state.combatants,
          isLoading: false,
        });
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
