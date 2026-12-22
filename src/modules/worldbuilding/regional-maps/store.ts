/* ============================================================================
   DungeonMaster — Store de Mapas Regionais (Passo 19/50)
   Zustand store para estado reativo de mapas regionais, vínculo com
   locations e anotações do GM.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  RegionalMap,
  RegionalMapSummary,
  CreateRegionalMapCommand,
  LinkMapToLocationCommand,
  UpdateMapMetadataCommand,
  ListRegionalMapsFilters,
  RegionalMapTab,
  LocationSummary,
} from './types';
import { createRegionalMap, linkMapToLocation, listRegionalMaps, updateMapMetadata } from './ipc';
import type { SaveMapAnnotationsCommand } from './types';
import { saveMapAnnotations } from '../world-map/ipc';

export interface RegionalMapStore {
  // Mapas
  maps: RegionalMapSummary[];
  activeMap: RegionalMap | null;
  locations: LocationSummary[];
  isLoading: boolean;
  error: string | null;

  // Sub-aba ativa
  activeTab: RegionalMapTab;

  // Ações de mapa
  setMaps: (maps: RegionalMapSummary[]) => void;
  setActiveMap: (map: RegionalMap | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setActiveTab: (tab: RegionalMapTab) => void;

  fetchMaps: (campaignId: string, filters?: ListRegionalMapsFilters) => Promise<void>;
  selectMap: (id: string) => Promise<void>;
  createRegionalMap: (input: CreateRegionalMapCommand) => Promise<RegionalMap>;
  updateMapMetadata: (input: UpdateMapMetadataCommand) => Promise<RegionalMap>;
  deleteMap: (id: string) => Promise<void>;

  // Vínculo com location
  fetchLocations: (campaignId: string) => Promise<void>;
  linkMapToLocation: (input: LinkMapToLocationCommand) => Promise<RegionalMap>;
  unlinkMapFromLocation: (mapId: string) => Promise<RegionalMap>;

  // Anotações
  saveMapAnnotations: (
    input: SaveMapAnnotationsCommand
  ) => Promise<{ map_id: string; success: boolean }>;

  clear: () => void;
}

export const useRegionalMapStore = create<RegionalMapStore>()(
  immer((set, get) => ({
    maps: [],
    activeMap: null,
    locations: [],
    isLoading: false,
    error: null,
    activeTab: 'mapa',

    setMaps: (maps) => set({ maps }),

    setActiveMap: (map) => set({ activeMap: map }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setActiveTab: (tab) => set({ activeTab: tab }),

    fetchMaps: async (campaignId) => {
      set({ isLoading: true, error: null });
      try {
        // Usa list_regional_maps do backend (map_type = REGIONAL).
        // O filtro de map_type já é aplicado no backend via list_regional_maps.
        const { maps } = await listRegionalMaps(campaignId);
        set({ maps, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar mapas regionais',
          isLoading: false,
        });
      }
    },

    selectMap: async (id) => {
      set({ isLoading: true, error: null });
      try {
        // O mapa já deve estar na lista de summaries; busca o detalhe completo via get_map
        // (reutiliza do world-map).
        const { getMap } = await import('../world-map/ipc');
        const { map } = await getMap(id);
        set({ activeMap: map, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao abrir mapa regional',
          isLoading: false,
        });
      }
    },

    createRegionalMap: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await createRegionalMap(input);
        set((state) => ({
          maps: [...state.maps, map],
          activeMap: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar mapa regional',
          isLoading: false,
        });
        throw err;
      }
    },

    updateMapMetadata: async (input) => {
      set({ error: null });
      try {
        const { map } = await updateMapMetadata(input);
        set((state) => ({
          activeMap: state.activeMap?.id === map.id ? map : state.activeMap,
          maps: state.maps.map((m) => (m.id === map.id ? map : m)),
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar metadados do mapa',
        });
        throw err;
      }
    },

    deleteMap: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { deleteMap: deleteMapIpc } = await import('../world-map/ipc');
        await deleteMapIpc({ id });
        set((state) => ({
          maps: state.maps.filter((m) => m.id !== id),
          activeMap: state.activeMap?.id === id ? null : state.activeMap,
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir mapa regional',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchLocations: async (campaignId) => {
      set({ error: null });
      try {
        // Tenta buscar locations via global_search ou via um comando dedicado.
        // Como não existe um comando list_locations dedicado, usamos global_search
        // para filtrar locations da campanha.
        const { globalSearch } = await import('@core/search');
        const { results } = await globalSearch({
          campaign_id: campaignId,
          query: '',
          entity_filters: ['LOCATION'],
          limit: 100,
        });
        const locs: LocationSummary[] = results
          .filter((r) => r.content_type === 'location')
          .map((r) => ({
            id: r.entity_id,
            campaign_id: campaignId,
            name: r.title,
            description: r.snippet ?? null,
            type: null,
            linked_regional_map_id: null,
            created_at: '',
            updated_at: '',
          }));
        set({ locations: locs });
      } catch {
        // Se falhar, deixa locations vazio; o usuário ainda pode criar mapas sem vínculo.
        set({ locations: [] });
      }
    },

    linkMapToLocation: async (input) => {
      set({ error: null });
      try {
        const { map } = await linkMapToLocation(input);
        set((state) => ({
          activeMap: state.activeMap?.id === map.id ? map : state.activeMap,
          maps: state.maps.map((m) => (m.id === map.id ? map : m)),
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao vincular mapa à localização',
        });
        throw err;
      }
    },

    unlinkMapFromLocation: async (mapId) => {
      return get().linkMapToLocation({ map_id: mapId, location_id: null });
    },

    saveMapAnnotations: async (input) => {
      set({ error: null });
      try {
        const res = await saveMapAnnotations(input);
        return res;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao salvar anotações do mapa',
        });
        throw err;
      }
    },

    clear: () =>
      set({
        maps: [],
        activeMap: null,
        locations: [],
        isLoading: false,
        error: null,
        activeTab: 'mapa',
      }),
  }))
);
