/* ============================================================================
   DungeonMaster — Store de Ativos de Combate (Passo 24/50)
   Zustand store para estado reativo da Biblioteca de Ativos de Combate:
   catálogo, ativo selecionado, filtros e operações de CRUD.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  CombatAsset,
  CombatAssetSummary,
  CreateCombatAssetCommand,
  UpdateCombatAssetCommand,
  ListCombatAssetsFilters,
} from './types';
import {
  createCombatAsset as createCombatAssetIpc,
  deleteCombatAsset as deleteCombatAssetIpc,
  getCombatAsset,
  listCombatAssets,
  updateCombatAsset as updateCombatAssetIpc,
} from './ipc';

export interface CombatAssetStore {
  // Dados
  assets: CombatAssetSummary[];
  activeAsset: CombatAsset | null;
  isLoading: boolean;
  error: string | null;

  // Filtros
  filters: ListCombatAssetsFilters;

  // Ações de dados
  setAssets: (assets: CombatAssetSummary[]) => void;
  setActiveAsset: (asset: CombatAsset | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setFilters: (filters: Partial<ListCombatAssetsFilters>) => void;

  fetchAssets: (campaignId: string, filters?: ListCombatAssetsFilters) => Promise<void>;
  selectAsset: (id: string) => Promise<void>;
  createAsset: (input: CreateCombatAssetCommand) => Promise<CombatAsset>;
  updateAsset: (input: UpdateCombatAssetCommand) => Promise<CombatAsset>;
  deleteAsset: (id: string) => Promise<void>;

  clear: () => void;
}

export const useCombatAssetStore = create<CombatAssetStore>()(
  immer((set, get) => ({
    assets: [],
    activeAsset: null,
    isLoading: false,
    error: null,
    filters: {},

    setAssets: (assets) => set({ assets }),

    setActiveAsset: (asset) => set({ activeAsset: asset }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setFilters: (filters) =>
      set((state) => {
        state.filters = { ...state.filters, ...filters };
      }),

    fetchAssets: async (campaignId, filters) => {
      set({ isLoading: true, error: null });
      try {
        const { assets } = await listCombatAssets(campaignId, filters);
        set({ assets, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar ativos de combate',
          isLoading: false,
        });
      }
    },

    selectAsset: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { asset } = await getCombatAsset(id);
        set({ activeAsset: asset, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar ativo de combate',
          isLoading: false,
        });
      }
    },

    createAsset: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { asset } = await createCombatAssetIpc(input);
        set((state) => ({
          assets: [...state.assets, asset],
          activeAsset: asset,
          isLoading: false,
        }));
        if (asset.campaign_id) {
          get().fetchAssets(asset.campaign_id);
        }
        return asset;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar ativo de combate',
          isLoading: false,
        });
        throw err;
      }
    },

    updateAsset: async (input) => {
      set({ error: null });
      try {
        const { asset } = await updateCombatAssetIpc(input);
        set((state) => ({
          activeAsset: state.activeAsset?.id === asset.id ? asset : state.activeAsset,
          assets: state.assets.map((a) => (a.id === asset.id ? asset : a)),
        }));
        if (asset.campaign_id) {
          get().fetchAssets(asset.campaign_id);
        }
        return asset;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar ativo de combate',
        });
        throw err;
      }
    },

    deleteAsset: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteCombatAssetIpc({ id });
        set((state) => ({
          assets: state.assets.filter((a) => a.id !== id),
          activeAsset: state.activeAsset?.id === id ? null : state.activeAsset,
          isLoading: false,
        }));
        const { activeAsset } = get();
        if (activeAsset?.campaign_id) {
          get().fetchAssets(activeAsset.campaign_id);
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir ativo de combate',
          isLoading: false,
        });
        throw err;
      }
    },

    clear: () =>
      set({
        assets: [],
        activeAsset: null,
        isLoading: false,
        error: null,
        filters: {},
      }),
  }))
);

/* --------------------------------------------------------------------------  
   Conversão do DTO do backend para o modelo do store.
   -------------------------------------------------------------------------- */

export function combatAssetDtoToSummary(dto: CombatAssetSummary): CombatAssetSummary {
  return dto;
}
