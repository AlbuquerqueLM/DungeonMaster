/* ============================================================================
   DungeonMaster — Store de Configurar Jogadores (Passo 38/50)
   Zustand store para gerenciamento de papéis, fichas e permissões de
   movimento de jogadores durante a sessão Live.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  AssignLiveClientRoleCommand,
  ConnectedClientWithRole,
  GlobalMovementSettings,
} from './types';
import { assignLiveClientRole, resetCombatantTurnMovement } from './ipc';

export interface ConfigurePlayersStore {
  // Estado
  clients: ConnectedClientWithRole[];
  globalSettings: GlobalMovementSettings;
  isLoading: boolean;
  error: string | null;
  savingClientId: string | null;

  // Ações
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setClients: (clients: ConnectedClientWithRole[]) => void;
  setGlobalSettings: (settings: GlobalMovementSettings) => void;

  assignClientRole: (input: AssignLiveClientRoleCommand) => Promise<void>;
  resetCombatantMovement: (input: { battle_id: string; combatant_id: string }) => Promise<void>;
  fetchClients: () => Promise<void>;
  togglePlayerMovement: (enabled: boolean) => Promise<void>;
  setDefaultMovement: (value: number) => Promise<void>;
}

const DEFAULT_SETTINGS: GlobalMovementSettings = {
  default_max_movement_per_turn: 9,
  allow_player_movement: true,
};

export const useConfigurePlayersStore = create<ConfigurePlayersStore>()(
  immer((set) => ({
    clients: [],
    globalSettings: DEFAULT_SETTINGS,
    isLoading: false,
    error: null,
    savingClientId: null,

    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setClients: (clients) => set({ clients }),
    setGlobalSettings: (settings) => set({ globalSettings: settings }),

    fetchClients: async () => {
      // Em uma implementação completa, chamaria list_connected_clients via IPC.
      // Por enquanto, inicializa com estado vazio; o preenchimento ocorre via
      // eventos Tauri (live:role_assigned) ou polling.
      set({ isLoading: false });
    },

    assignClientRole: async (input) => {
      set({ savingClientId: input.client_id, error: null });
      try {
        const response = await assignLiveClientRole(input);
        if (response.success) {
          set((state) => {
            const idx = state.clients.findIndex((c) => c.client_id === input.client_id);
            if (idx !== -1) {
              const existing = state.clients[idx];
              if (existing) {
                state.clients[idx] = {
                  client_id: existing.client_id,
                  display_name: existing.display_name,
                  is_authenticated: existing.is_authenticated,
                  role: input.role as 'SPECTATOR' | 'PLAYER_OWNER',
                  assigned_sheet_id: input.assigned_sheet_id ?? null,
                  max_movement_override: existing.max_movement_override,
                };
              }
            }
            state.savingClientId = null;
          });
        } else {
          set({ error: response.message || 'Erro ao atribuir papel', savingClientId: null });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atribuir papel',
          savingClientId: null,
        });
        throw err;
      }
    },

    resetCombatantMovement: async (input) => {
      set({ error: null });
      try {
        const response = await resetCombatantTurnMovement(input);
        if (!response.success) {
          set({ error: response.message || 'Erro ao resetar movimento' });
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao resetar movimento' });
        throw err;
      }
    },

    togglePlayerMovement: async (enabled) => {
      set((state) => {
        state.globalSettings.allow_player_movement = enabled;
      });
    },

    setDefaultMovement: async (value) => {
      set((state) => {
        state.globalSettings.default_max_movement_per_turn = value;
      });
    },
  }))
);
