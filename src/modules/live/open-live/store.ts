/* ============================================================================
   DungeonMaster — Store de Live (Passo 32/50)
   Zustand store para estado reativo da sessão Live (servidor HTTP/WebSocket).
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  KickLiveClientCommand,
  LiveSessionStatusDto,
  StartLiveSessionCommand,
  StopLiveSessionCommand,
} from './types';
import { getLiveSessionStatus, kickLiveClient, startLiveSession, stopLiveSession } from './ipc';

export interface LiveStore {
  // Estado
  status: LiveSessionStatusDto | null;
  isLoading: boolean;
  error: string | null;

  // Ações
  setStatus: (status: LiveSessionStatusDto | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  startLiveSession: (input: StartLiveSessionCommand) => Promise<void>;
  stopLiveSession: (input: StopLiveSessionCommand) => Promise<void>;
  fetchLiveStatus: () => Promise<void>;
  kickLiveClient: (input: KickLiveClientCommand) => Promise<void>;
}

export const useLiveStore = create<LiveStore>()(
  immer((set, get) => ({
    status: null,
    isLoading: false,
    error: null,

    setStatus: (status) => set({ status }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    startLiveSession: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const response = await startLiveSession(input);
        if (response.success) {
          set({
            status: {
              status: response.status,
              local_url: response.local_url,
              lan_url: response.lan_url,
              public_url: response.public_url,
              session_code: response.session_code,
              session_token: response.session_token,
              clients: [],
              error_message: response.error_message,
            },
            isLoading: false,
          });
        } else {
          set({
            error: response.error_message || 'Erro ao iniciar sessão Live',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao iniciar sessão Live',
          isLoading: false,
        });
        throw err;
      }
    },

    stopLiveSession: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const response = await stopLiveSession(input);
        if (response.success) {
          set({
            status: null,
            isLoading: false,
          });
        } else {
          set({
            error: 'Erro ao encerrar sessão Live',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao encerrar sessão Live',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchLiveStatus: async () => {
      set({ isLoading: true, error: null });
      try {
        const response = await getLiveSessionStatus({});
        set({
          status: response.status,
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao obter status da Live',
          isLoading: false,
        });
      }
    },

    kickLiveClient: async (input) => {
      set({ error: null });
      try {
        const response = await kickLiveClient(input);
        if (response.success) {
          // Atualiza a lista de clientes removendo o kickado.
          set((state) => {
            if (state.status) {
              state.status.clients = state.status.clients.filter((c) => c.id !== input.client_id);
            }
          });
          // Recarrega o status após o kick.
          await get().fetchLiveStatus();
        } else {
          set({ error: 'Erro ao desconectar cliente' });
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao desconectar cliente' });
        throw err;
      }
    },
  }))
);
