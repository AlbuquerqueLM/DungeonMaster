/* ============================================================================
   DungeonMaster — Store de Mapas (Passo 17/50)
   Zustand store para estado reativo de mapas, marcador da party e camera.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  CameraState,
  Map,
  MapSummary,
  CreateMapCommand,
  UpdatePartyPositionCommand,
  UpdateMapScaleConfigCommand,
  UploadWorldMapCommand,
  UpdatePartyPositionResponse,
} from './types';
import { DEFAULT_CAMERA } from './types';
import {
  createMap,
  deleteMap,
  getMap,
  listMaps,
  uploadWorldMap,
  updateMapScaleConfig,
  updatePartyPosition,
} from './ipc';

export interface WorldMapStore {
  // Mapas
  maps: MapSummary[];
  activeMap: Map | null;
  isLoading: boolean;
  error: string | null;

  // Camera
  camera: CameraState;

  // Acoes de mapa
  setMaps: (maps: MapSummary[]) => void;
  setActiveMap: (map: Map | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;

  fetchMaps: (campaignId: string, mapType?: string) => Promise<void>;
  selectMap: (id: string) => Promise<void>;
  createMap: (input: CreateMapCommand) => Promise<Map>;
  uploadWorldMap: (input: UploadWorldMapCommand) => Promise<Map>;
  updateScaleConfig: (input: UpdateMapScaleConfigCommand) => Promise<Map>;
  updatePartyPosition: (
    input: UpdatePartyPositionCommand,
  ) => Promise<UpdatePartyPositionResponse>;
  deleteMap: (id: string) => Promise<void>;

  // Camera
  setCamera: (camera: Partial<CameraState>) => void;
  panTo: (x: number, y: number) => void;
  zoomTo: (zoom: number) => void;
  centerOnParty: () => void;
  fitToScreen: (mapWidth: number, mapHeight: number, containerW: number, containerH: number) => void;

  clear: () => void;
}

export const useWorldMapStore = create<WorldMapStore>()(
  immer((set, get) => ({
    maps: [],
    activeMap: null,
    isLoading: false,
    error: null,
    camera: { ...DEFAULT_CAMERA },

    setMaps: (maps) => set({ maps }),

    setActiveMap: (map) => set({ activeMap: map }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    fetchMaps: async (campaignId, mapType) => {
      set({ isLoading: true, error: null });
      try {
        const { maps } = await listMaps(campaignId, mapType);
        set({ maps, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar mapas',
          isLoading: false,
        });
      }
    },

    selectMap: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await getMap(id);
        set({ activeMap: map, isLoading: false });
        // Posiciona a camera no centro do mapa ao abrir.
        const { panTo } = get();
        panTo(map.width_px / 2, map.height_px / 2);
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao abrir mapa',
          isLoading: false,
        });
      }
    },

    createMap: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await createMap(input);
        set((state) => ({
          maps: [...state.maps, map],
          activeMap: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar mapa',
          isLoading: false,
        });
        throw err;
      }
    },

    uploadWorldMap: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await uploadWorldMap(input);
        set((state) => ({
          maps: [...state.maps, map],
          activeMap: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao enviar mapa',
          isLoading: false,
        });
        throw err;
      }
    },

    updateScaleConfig: async (input) => {
      set({ error: null });
      try {
        const { map } = await updateMapScaleConfig(input);
        set((state) => ({
          activeMap:
            state.activeMap?.id === map.id ? map : state.activeMap,
          maps: state.maps.map((m) => (m.id === map.id ? map : m)),
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar escala',
        });
        throw err;
      }
    },

    updatePartyPosition: async (input) => {
      set({ error: null });
      try {
        const res = await updatePartyPosition(input);
        return res;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao mover a party',
        });
        throw err;
      }
    },

    deleteMap: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteMap({ id });
        set((state) => ({
          maps: state.maps.filter((m) => m.id !== id),
          activeMap: state.activeMap?.id === id ? null : state.activeMap,
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir mapa',
          isLoading: false,
        });
        throw err;
      }
    },

    setCamera: (camera) =>
      set((state) => {
        state.camera = { ...state.camera, ...camera };
      }),

    panTo: (x, y) =>
      set((state) => {
        state.camera.targetX = x;
        state.camera.targetY = y;
      }),

    zoomTo: (zoom) =>
      set((state) => {
        state.camera.targetZoom = Math.max(0.1, Math.min(5, zoom));
      }),

    centerOnParty: () => {
      const { activeMap, camera } = get();
      if (!activeMap) return;
      const markers: { x: number; y: number; marker_type: string }[] =
        (() => {
          try {
            return JSON.parse(activeMap.markers_json);
          } catch {
            return [];
          }
        })();
      const party = markers.find((m) => m.marker_type === 'party');
      if (party) {
        set((state) => {
          state.camera.targetX = party.x;
          state.camera.targetY = party.y;
        });
      } else {
        set((state) => {
          state.camera.targetX = activeMap.width_px / 2;
          state.camera.targetY = activeMap.height_px / 2;
        });
      }
    },

    fitToScreen: (mapWidth, mapHeight, containerW, containerH) => {
      const scale = Math.min(
        containerW / mapWidth,
        containerH / mapHeight,
        1,
      );
      set((state) => {
        state.camera.targetZoom = scale;
        state.camera.targetX = (containerW / 2 - (mapWidth * scale) / 2) / scale;
        state.camera.targetY = (containerH / 2 - (mapHeight * scale) / 2) / scale;
      });
    },

    clear: () =>
      set({
        maps: [],
        activeMap: null,
        isLoading: false,
        error: null,
        camera: { ...DEFAULT_CAMERA },
      }),
  }))
);
