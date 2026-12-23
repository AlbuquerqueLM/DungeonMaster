/* ============================================================================
   DungeonMaster — Store de Visão do Espectador (Passo 34/50)
   Zustand store para o painel de controle do narrador.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  CloseSpectatorWindowCommand,
  LiveProjectionConfigDto,
  MonitorInfo,
  OpenSpectatorWindowCommand,
  SetLiveProjectionConfigCommand,
} from './types';
import {
  closeSpectatorWindow,
  getSpectatorWindowStatus,
  openSpectatorWindow,
  setLiveProjectionConfig,
} from './ipc';

export interface SpectatorStore {
  // Estado
  isOpen: boolean;
  monitorIndex: number | null;
  availableMonitors: MonitorInfo[];
  projectionConfig: LiveProjectionConfigDto;
  isLoading: boolean;
  error: string | null;

  // Ações
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setProjectionConfig: (config: LiveProjectionConfigDto) => void;

  openSpectatorWindow: (input: OpenSpectatorWindowCommand) => Promise<void>;
  closeSpectatorWindow: (input: CloseSpectatorWindowCommand) => Promise<void>;
  fetchSpectatorWindowStatus: () => Promise<void>;
  setLiveProjectionConfig: (input: SetLiveProjectionConfigCommand) => Promise<void>;
}

const DEFAULT_PROJECTION: LiveProjectionConfigDto = {
  active_scene: 'AUTO_FOLLOW_GM',
  sync_gm_camera: false,
  show_initiative_bar: true,
  enemy_hp_visibility: 'HEALTH_STATUS_BAR_ONLY',
};

export const useSpectatorStore = create<SpectatorStore>()(
  immer((set) => ({
    isOpen: false,
    monitorIndex: null,
    availableMonitors: [],
    projectionConfig: DEFAULT_PROJECTION,
    isLoading: false,
    error: null,

    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setProjectionConfig: (config) => set({ projectionConfig: config }),

    openSpectatorWindow: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const response = await openSpectatorWindow(input);
        if (response.success) {
          set({
            isOpen: true,
            monitorIndex: input.target_monitor_index ?? null,
            isLoading: false,
          });
        } else {
          set({
            error: response.message || 'Erro ao abrir janela do espectador',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao abrir janela do espectador',
          isLoading: false,
        });
        throw err;
      }
    },

    closeSpectatorWindow: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const response = await closeSpectatorWindow(input);
        if (response.success) {
          set({
            isOpen: false,
            monitorIndex: null,
            isLoading: false,
          });
        } else {
          set({
            error: 'Erro ao fechar janela do espectador',
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao fechar janela do espectador',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchSpectatorWindowStatus: async () => {
      set({ isLoading: true, error: null });
      try {
        const response = await getSpectatorWindowStatus({});
        set({
          isOpen: response.is_open,
          monitorIndex: response.monitor_index,
          availableMonitors: response.available_monitors.map((name, index) => ({
            index,
            name,
            is_primary: index === 0,
          })),
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao obter status da janela',
          isLoading: false,
        });
      }
    },

    setLiveProjectionConfig: async (input) => {
      set({ error: null });
      try {
        const response = await setLiveProjectionConfig(input);
        if (response.success) {
          set({ projectionConfig: input.projection_config });
        } else {
          set({ error: 'Erro ao aplicar configuração de projeção' });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao aplicar projeção',
        });
        throw err;
      }
    },
  }))
);
