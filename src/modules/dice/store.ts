/* ============================================================================
   DungeonMaster — Store de Dados de Rolagem (Passo 40/50)
   Zustand store para estado de rolagem de dados, histórico e último resultado.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  DiceRollResultDto,
  RuleSystemRollResultDto,
  RollDiceCommandDto,
  DiceRollHistoryEntryDto,
} from './types';
import { rollDice, getDiceHistory } from './ipc';

export interface DiceRollerStore {
  // Estado
  lastRoll: DiceRollResultDto | null;
  lastRuleResult: RuleSystemRollResultDto | null;
  history: DiceRollHistoryEntryDto[];
  isRolling: boolean;
  error: string | null;

  // Ações
  setError: (error: string | null) => void;
  clearError: () => void;
  setLastRoll: (roll: DiceRollResultDto | null) => void;
  setLastRuleResult: (result: RuleSystemRollResultDto | null) => void;

  rollDice: (input: RollDiceCommandDto) => Promise<void>;
  fetchHistory: (limit?: number) => Promise<void>;
  clearHistory: () => void;
}

export const useDiceRollerStore = create<DiceRollerStore>()(
  immer((set, get) => ({
    lastRoll: null,
    lastRuleResult: null,
    history: [],
    isRolling: false,
    error: null,

    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setLastRoll: (roll) => set({ lastRoll: roll }),
    setLastRuleResult: (result) => set({ lastRuleResult: result }),

    rollDice: async (input) => {
      set({ isRolling: true, error: null });
      try {
        const response = await rollDice(input);
        if (response.success) {
          set({
            lastRoll: response.roll_result,
            lastRuleResult: response.rule_system_result ?? null,
            history: [
              {
                roller_name: input.roller_name,
                expression: input.expression,
                total: response.roll_result.total,
                timestamp: new Date().toISOString(),
                rule_system_result: response.rule_system_result,
              },
              ...get().history.slice(0, 49),
            ],
            isRolling: false,
          });
        } else {
          set({
            error: response.message || 'Erro ao rolar dados',
            isRolling: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao rolar dados',
          isRolling: false,
        });
        throw err;
      }
    },

    fetchHistory: async (limit) => {
      set({ isRolling: true, error: null });
      try {
        const response = await getDiceHistory({ limit });
        set({
          history: response.rolls,
          isRolling: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar histórico',
          isRolling: false,
        });
      }
    },

    clearHistory: () => set({ history: [] }),
  }))
);
