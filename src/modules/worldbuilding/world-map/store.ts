/* ============================================================================
   DungeonMaster — Store de Mapas (Passo 17/50)
   Zustand store para estado reativo de mapas, marcador da party e camera.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  DEFAULT_CAMERA,
  DEFAULT_LAYER_VISIBILITY,
  TRANSPORT_MODES,
  TERRAIN_MODIFIERS,
} from './types';
import type {
  CameraState,
  LayerVisibility,
  Map,
  MapSummary,
  MapAnnotationsDto,
  SaveMapAnnotationsCommand,
  TravelRulerState,
  TerritoryToolState,
  MapLayer,
} from './types';
import {
  createMap,
  deleteMap,
  getMap,
  listMaps,
  saveMapAnnotations,
  uploadWorldMap,
  updateMapScaleConfig,
  updatePartyPosition,
} from './ipc';
import type {
  CreateMapCommand,
  UpdatePartyPositionCommand,
  UpdateMapScaleConfigCommand,
  UploadWorldMapCommand,
  UpdatePartyPositionResponse,
} from './types';
import type { SaveMapAnnotationsResponse } from './types';

export interface WorldMapStore {
  // Mapas
  maps: MapSummary[];
  activeMap: Map | null;
  annotations: MapAnnotationsDto | null;
  isLoading: boolean;
  error: string | null;

  // Camera
  camera: CameraState;

  // Controle de camadas
  layerVisibility: LayerVisibility;

  // Ferramenta de régua de viagem
  travelRuler: TravelRulerState;

  // Ferramenta de demarcação de território
  territoryTool: TerritoryToolState;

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
  updatePartyPosition: (input: UpdatePartyPositionCommand) => Promise<UpdatePartyPositionResponse>;
  saveMapAnnotations: (input: SaveMapAnnotationsCommand) => Promise<SaveMapAnnotationsResponse>;
  deleteMap: (id: string) => Promise<void>;

  // Camera
  setCamera: (camera: Partial<CameraState>) => void;
  panTo: (x: number, y: number) => void;
  zoomTo: (zoom: number) => void;
  centerOnParty: () => void;
  fitToScreen: (
    mapWidth: number,
    mapHeight: number,
    containerW: number,
    containerH: number
  ) => void;

  // Camadas
  setLayerVisibility: (visibility: Partial<LayerVisibility>) => void;
  toggleLayer: (layer: MapLayer) => void;

  // Régua de viagem
  setTravelRuler: (ruler: Partial<TravelRulerState>) => void;
  addWaypoint: (x: number, y: number) => void;
  clearWaypoints: () => void;
  calculateTravel: () => void;

  // Território
  setTerritoryTool: (tool: Partial<TerritoryToolState>) => void;
  addTerritoryVertex: (x: number, y: number) => void;
  clearTerritory: () => void;

  clear: () => void;
}

export const useWorldMapStore = create<WorldMapStore>()(
  immer((set, get) => ({
    maps: [],
    activeMap: null,
    annotations: null,
    isLoading: false,
    error: null,
    camera: { ...DEFAULT_CAMERA },
    layerVisibility: { ...DEFAULT_LAYER_VISIBILITY },
    travelRuler: {
      active: false,
      waypoints: [],
      totalDistance: 0,
      estimatedHours: 0,
      transportMode: 'foot',
      terrainModifier: 'open_field',
      customSpeed: 5,
      customTerrainMultiplier: 1,
    },
    territoryTool: {
      active: false,
      vertices: [],
      territoryName: '',
      factionName: '',
    },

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
          activeMap: state.activeMap?.id === map.id ? map : state.activeMap,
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

    saveMapAnnotations: async (input) => {
      set({ error: null });
      try {
        const res = await saveMapAnnotations(input);
        set({
          annotations: {
            pins: input.pins,
            territories: input.territories,
            saved_routes: input.saved_routes,
          },
        });
        return res;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao salvar anotações',
        });
        throw err;
      }
    },

    setLayerVisibility: (visibility) =>
      set((state) => {
        state.layerVisibility = { ...state.layerVisibility, ...visibility };
      }),

    toggleLayer: (layer) =>
      set((state) => {
        state.layerVisibility[layer] = !state.layerVisibility[layer];
      }),

    setTravelRuler: (ruler) =>
      set((state) => {
        state.travelRuler = { ...state.travelRuler, ...ruler };
      }),

    addWaypoint: (x, y) =>
      set((state) => {
        state.travelRuler.waypoints.push({ x, y });
      }),

    clearWaypoints: () =>
      set((state) => {
        state.travelRuler.waypoints = [];
        state.travelRuler.totalDistance = 0;
        state.travelRuler.estimatedHours = 0;
      }),

    calculateTravel: () => {
      const { travelRuler } = get();
      const { waypoints, transportMode, terrainModifier, customSpeed, customTerrainMultiplier } =
        travelRuler;

      if (waypoints.length < 2) {
        set((state) => {
          state.travelRuler.totalDistance = 0;
          state.travelRuler.estimatedHours = 0;
        });
        return;
      }

      let totalDistance = 0;
      for (let i = 1; i < waypoints.length; i++) {
        const wp = waypoints[i];
        const wpPrev = waypoints[i - 1];
        if (!wp || !wpPrev) continue;
        const dx = wp.x - wpPrev.x;
        const dy = wp.y - wpPrev.y;
        totalDistance += Math.sqrt(dx * dx + dy * dy);
      }

      // Converte pixels para unidades do mundo usando pixels_per_unit do mapa ativo
      const { activeMap } = get();
      let pixelsPerUnit = 10;
      if (activeMap) {
        try {
          const sc = JSON.parse(activeMap.scale_config_json) as {
            pixels_per_unit?: number;
          };
          if (sc.pixels_per_unit) pixelsPerUnit = sc.pixels_per_unit;
        } catch {
          // usa padrão
        }
      }
      const distanceWorld = totalDistance / pixelsPerUnit;

      const modeCfg = TRANSPORT_MODES[transportMode];
      const terrainCfg = TERRAIN_MODIFIERS[terrainModifier];
      const speed = customSpeed > 0 ? customSpeed : modeCfg.baseSpeed;
      const multiplier =
        customTerrainMultiplier > 0 ? customTerrainMultiplier : terrainCfg.multiplier;
      const effectiveSpeed = speed * multiplier;
      const estimatedHours = distanceWorld / effectiveSpeed;

      set((state) => {
        state.travelRuler.totalDistance = distanceWorld;
        state.travelRuler.estimatedHours = estimatedHours;
      });
    },

    setTerritoryTool: (tool) =>
      set((state) => {
        state.territoryTool = { ...state.territoryTool, ...tool };
      }),

    addTerritoryVertex: (x, y) =>
      set((state) => {
        state.territoryTool.vertices.push({ x, y });
      }),

    clearTerritory: () =>
      set((state) => {
        state.territoryTool.vertices = [];
        state.territoryTool.territoryName = '';
        state.territoryTool.factionName = '';
      }),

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
      const { activeMap } = get();
      if (!activeMap) return;
      const markers: { x: number; y: number; marker_type: string }[] = (() => {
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
      const scale = Math.min(containerW / mapWidth, containerH / mapHeight, 1);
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
