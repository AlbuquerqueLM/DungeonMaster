/* ============================================================================
   DungeonMaster — Store de Lugares (Passo 20/50)
   Zustand store para estado reativo da Wiki de Worldbuilding: árvore
   hierárquica, lugar selecionado, detalhes hidratados e filtros.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  Location,
  LocationDetails,
  LocationSummary,
  LocationTreeNode,
  LocationTab,
  CreateLocationCommand,
  UpdateLocationCommand,
  ListLocationsFilters,
  ResidentNpc,
} from './types';
import {
  createLocation as createLocationIpc,
  deleteLocation as deleteLocationIpc,
  getLocation,
  getLocationDetails,
  listLocationsFlat,
  listLocationsTree,
  updateLocation as updateLocationIpc,
} from './ipc';

export interface LocationStore {
  // Dados
  tree: LocationTreeNode[];
  flat: LocationSummary[];
  activeLocation: Location | null;
  details: LocationDetails | null;
  isLoading: boolean;
  error: string | null;

  // Filtros
  filters: ListLocationsFilters;
  activeTab: LocationTab;

  // Ações de dados
  setTree: (tree: LocationTreeNode[]) => void;
  setFlat: (flat: LocationSummary[]) => void;
  setActiveLocation: (location: Location | null) => void;
  setDetails: (details: LocationDetails | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setFilters: (filters: Partial<ListLocationsFilters>) => void;
  setActiveTab: (tab: LocationTab) => void;

  fetchTree: (campaignId: string) => Promise<void>;
  fetchFlat: (campaignId: string) => Promise<void>;
  selectLocation: (id: string) => Promise<void>;
  fetchDetails: (locationId: string) => Promise<void>;
  createLocation: (input: CreateLocationCommand) => Promise<Location>;
  updateLocation: (input: UpdateLocationCommand) => Promise<Location>;
  deleteLocation: (id: string) => Promise<void>;

  clear: () => void;
}

export const useLocationStore = create<LocationStore>()(
  immer((set, get) => ({
    tree: [],
    flat: [],
    activeLocation: null,
    details: null,
    isLoading: false,
    error: null,
    filters: {},
    activeTab: 'descricao',

    setTree: (tree) => set({ tree }),

    setFlat: (flat) => set({ flat }),

    setActiveLocation: (location) => set({ activeLocation: location }),

    setDetails: (details) => set({ details }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setFilters: (filters) =>
      set((state) => {
        state.filters = { ...state.filters, ...filters };
      }),

    setActiveTab: (tab) => set({ activeTab: tab }),

    fetchTree: async (campaignId) => {
      set({ isLoading: true, error: null });
      try {
        const { locations } = await listLocationsTree(campaignId);
        set({ tree: locations, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar árvore de lugares',
          isLoading: false,
        });
      }
    },

    fetchFlat: async (campaignId) => {
      set({ error: null });
      try {
        const { locations } = await listLocationsFlat(campaignId);
        set({ flat: locations });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar lista de lugares',
        });
      }
    },

    selectLocation: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { location } = await getLocation(id);
        set({ activeLocation: location, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar lugar',
          isLoading: false,
        });
      }
    },

    fetchDetails: async (locationId) => {
      set({ isLoading: true, error: null });
      try {
        const { details } = await getLocationDetails(locationId);
        set({
          details,
          activeLocation: details.location,
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar detalhes do lugar',
          isLoading: false,
        });
      }
    },

    createLocation: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { location } = await createLocationIpc(input);
        set((state) => ({
          flat: [...state.flat, location],
          activeLocation: location,
          isLoading: false,
        }));
        // Recarrega a árvore para refletir a nova hierarquia.
        if (location.campaign_id) {
          get().fetchTree(location.campaign_id);
        }
        return location;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar lugar',
          isLoading: false,
        });
        throw err;
      }
    },

    updateLocation: async (input) => {
      set({ error: null });
      try {
        const { location } = await updateLocationIpc(input);
        set((state) => ({
          activeLocation:
            state.activeLocation?.id === location.id ? location : state.activeLocation,
          flat: state.flat.map((l) => (l.id === location.id ? location : l)),
        }));
        if (location.campaign_id) {
          get().fetchTree(location.campaign_id);
        }
        return location;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar lugar',
        });
        throw err;
      }
    },

    deleteLocation: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteLocationIpc({ id });
        set((state) => ({
          flat: state.flat.filter((l) => l.id !== id),
          activeLocation: state.activeLocation?.id === id ? null : state.activeLocation,
          details: state.details?.location.id === id ? null : state.details,
          isLoading: false,
        }));
        const { activeLocation } = get();
        if (activeLocation?.campaign_id) {
          get().fetchTree(activeLocation.campaign_id);
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir lugar',
          isLoading: false,
        });
        throw err;
      }
    },

    clear: () =>
      set({
        tree: [],
        flat: [],
        activeLocation: null,
        details: null,
        isLoading: false,
        error: null,
        filters: {},
        activeTab: 'descricao',
      }),
  }))
);

/* --------------------------------------------------------------------------  
   Conversão do DTO do backend para o modelo do store.
   -------------------------------------------------------------------------- */

export function locationDtoToSummary(dto: LocationSummary): LocationSummary {
  return dto;
}

export function residentNpcDtoToNpc(dto: ResidentNpc): ResidentNpc {
  return dto;
}
