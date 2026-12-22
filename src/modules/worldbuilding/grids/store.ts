/* ============================================================================
   DungeonMaster — Store de Grids Táticos (Passo 22/50)
   Zustand store para estado reativo de grids táticos: catálogo, grid ativo,
   configuração de malha e ferramenta de alinhamento.
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  WorldMap,
  WorldMapSummary,
  GridConfig,
  ListTacticalGridsFilters,
  UploadTacticalGridCommand,
  UpdateGridConfigCommand,
  DuplicateTacticalGridCommand,
  WallSegment,
  LightSource,
  FogOfWarConfig,
  CreateWallSegmentCommand,
  UpdateWallSegmentCommand,
  CreateLightSourceCommand,
  UpdateLightSourceCommand,
  UpdateGridFogAndLightingCommand,
} from './types';
import { DEFAULT_GRID_CONFIG } from './types';
import {
  createTacticalGrid,
  deleteTacticalGrid,
  duplicateTacticalGrid,
  getTacticalGrid,
  listAllMaps,
  listTacticalGrids,
  uploadTacticalGrid,
  updateTacticalGridConfig,
  listWallSegments,
  createWallSegment,
  updateWallSegment,
  deleteWallSegment,
  listLightSources,
  createLightSource,
  updateLightSource,
  deleteLightSource,
  updateGridFogAndLighting,
} from './ipc';

export interface GridStore {
  grids: WorldMapSummary[];
  activeGrid: WorldMap | null;
  isLoading: boolean;
  error: string | null;

  filters: ListTacticalGridsFilters;

  gridConfig: GridConfig;

  alignmentMode: boolean;
  alignmentCellSize: number;
  alignmentOffsetX: number;
  alignmentOffsetY: number;

  // Fog of War / paredes vetoriais / fontes de luz
  walls: WallSegment[];
  lights: LightSource[];
  fogConfig: FogOfWarConfig | null;
  playerVision: boolean;

  setGrids: (grids: WorldMapSummary[]) => void;
  setActiveGrid: (grid: WorldMap | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setFilters: (filters: Partial<ListTacticalGridsFilters>) => void;
  setGridConfig: (config: Partial<GridConfig>) => void;
  setAlignmentMode: (active: boolean) => void;
  setAlignmentValues: (
    values: Partial<{ cellSize: number; offsetX: number; offsetY: number }>
  ) => void;

  // Fog of War / paredes / luzes
  setWalls: (walls: WallSegment[]) => void;
  setLights: (lights: LightSource[]) => void;
  setFogConfig: (config: FogOfWarConfig | null) => void;
  setPlayerVision: (active: boolean) => void;
  addWall: (wall: WallSegment) => void;
  updateWall: (id: string, patch: Partial<WallSegment>) => void;
  removeWall: (id: string) => void;
  addLight: (light: LightSource) => void;
  updateLight: (id: string, patch: Partial<LightSource>) => void;
  removeLight: (id: string) => void;

  fetchGrids: (campaignId: string, filters?: ListTacticalGridsFilters) => Promise<void>;
  selectGrid: (id: string) => Promise<void>;
  fetchGrid: (id: string) => Promise<void>;
  uploadTacticalGrid: (input: UploadTacticalGridCommand) => Promise<WorldMap>;
  updateGridConfig: (input: UpdateGridConfigCommand) => Promise<WorldMap>;
  duplicateTacticalGrid: (input: DuplicateTacticalGridCommand) => Promise<WorldMap>;
  deleteTacticalGrid: (id: string) => Promise<void>;
  createTacticalGrid: (input: { campaignId: string; name: string }) => Promise<WorldMap>;

  fetchAllMaps: (campaignId: string) => Promise<void>;

  // Fog of War — operações de servidor
  fetchWalls: (mapId: string) => Promise<void>;
  createWall: (input: CreateWallSegmentCommand) => Promise<WallSegment>;
  saveWall: (id: string, patch: Partial<WallSegment>) => Promise<void>;
  removeWallServer: (id: string) => Promise<void>;
  fetchLights: (mapId: string) => Promise<void>;
  createLight: (input: CreateLightSourceCommand) => Promise<LightSource>;
  saveLight: (id: string, patch: Partial<LightSource>) => Promise<void>;
  removeLightServer: (id: string) => Promise<void>;
  updateFogAndLighting: (input: UpdateGridFogAndLightingCommand) => Promise<{ map_id: string }>;

  clear: () => void;
}

export const useGridStore = create<GridStore>()(
  immer((set) => ({
    grids: [],
    activeGrid: null,
    isLoading: false,
    error: null,
    filters: {},
    gridConfig: { ...DEFAULT_GRID_CONFIG },
    alignmentMode: false,
    alignmentCellSize: 70,
    alignmentOffsetX: 0,
    alignmentOffsetY: 0,

    // Fog of War / paredes / luzes
    walls: [],
    lights: [],
    fogConfig: null,
    playerVision: false,

    setGrids: (grids) => set({ grids }),

    setActiveGrid: (grid) => set({ activeGrid: grid }),

    setLoading: (loading) => set({ isLoading: loading }),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setFilters: (filters) =>
      set((state) => {
        state.filters = { ...state.filters, ...filters };
      }),

    setGridConfig: (config) =>
      set((state) => {
        state.gridConfig = { ...state.gridConfig, ...config };
      }),

    setAlignmentMode: (active) => set({ alignmentMode: active }),

    setAlignmentValues: (values) =>
      set((state) => {
        if (values.cellSize !== undefined) state.alignmentCellSize = values.cellSize;
        if (values.offsetX !== undefined) state.alignmentOffsetX = values.offsetX;
        if (values.offsetY !== undefined) state.alignmentOffsetY = values.offsetY;
      }),

    // Fog of War — ações locais (otimistas)
    setWalls: (walls) => set({ walls }),
    setLights: (lights) => set({ lights }),
    setFogConfig: (config) => set({ fogConfig: config }),
    setPlayerVision: (active) => set({ playerVision: active }),
    addWall: (wall) =>
      set((state) => {
        state.walls.push(wall);
      }),
    updateWall: (id, patch) =>
      set((state) => {
        const w = state.walls.find((x) => x.id === id);
        if (w) Object.assign(w, patch);
      }),
    removeWall: (id) =>
      set((state) => {
        state.walls = state.walls.filter((x) => x.id !== id);
      }),
    addLight: (light) =>
      set((state) => {
        state.lights.push(light);
      }),
    updateLight: (id, patch) =>
      set((state) => {
        const l = state.lights.find((x) => x.id === id);
        if (l) Object.assign(l, patch);
      }),
    removeLight: (id) =>
      set((state) => {
        state.lights = state.lights.filter((x) => x.id !== id);
      }),

    fetchGrids: async (campaignId, filters) => {
      set({ isLoading: true, error: null });
      try {
        const { maps } = await listTacticalGrids(campaignId, filters);
        set({ grids: maps, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar grids táticos',
          isLoading: false,
        });
      }
    },

    selectGrid: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await getTacticalGrid(id);
        set({ activeGrid: map, isLoading: false });
        try {
          const gc = JSON.parse(map.grid_config_json) as Partial<GridConfig>;
          set({ gridConfig: { ...DEFAULT_GRID_CONFIG, ...gc } });
        } catch {
          // mantém default
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar grid',
          isLoading: false,
        });
      }
    },

    fetchGrid: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await getTacticalGrid(id);
        set({ activeGrid: map, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar grid',
          isLoading: false,
        });
      }
    },

    uploadTacticalGrid: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await uploadTacticalGrid(input);
        set((state) => ({
          grids: [...state.grids, map],
          activeGrid: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao fazer upload do grid',
          isLoading: false,
        });
        throw err;
      }
    },

    updateGridConfig: async (input) => {
      set({ error: null });
      try {
        const { map } = await updateTacticalGridConfig(input);
        set((state) => ({
          activeGrid: state.activeGrid?.id === map.id ? map : state.activeGrid,
          grids: state.grids.map((g) => (g.id === map.id ? map : g)),
        }));
        try {
          const gc = JSON.parse(map.grid_config_json) as Partial<GridConfig>;
          set({ gridConfig: { ...DEFAULT_GRID_CONFIG, ...gc } });
        } catch {
          // mantém default
        }
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao atualizar configuração do grid',
        });
        throw err;
      }
    },

    duplicateTacticalGrid: async (input) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await duplicateTacticalGrid(input);
        set((state) => ({
          grids: [...state.grids, map],
          activeGrid: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao duplicar grid',
          isLoading: false,
        });
        throw err;
      }
    },

    deleteTacticalGrid: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteTacticalGrid({ id });
        set((state) => ({
          grids: state.grids.filter((g) => g.id !== id),
          activeGrid: state.activeGrid?.id === id ? null : state.activeGrid,
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir grid',
          isLoading: false,
        });
        throw err;
      }
    },

    createTacticalGrid: async ({ campaignId, name }) => {
      set({ isLoading: true, error: null });
      try {
        const { map } = await createTacticalGrid({
          campaign_id: campaignId,
          name,
          map_type: 'TACTICAL_GRID',
          image_path: '',
          width_px: 0,
          height_px: 0,
        });
        set((state) => ({
          grids: [...state.grids, map],
          activeGrid: map,
          isLoading: false,
        }));
        return map;
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao criar grid',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchAllMaps: async (campaignId: string) => {
      set({ isLoading: true, error: null });
      try {
        const { maps } = await listAllMaps(campaignId);
        const tacticalGrids = maps.filter((m) => m.map_type === 'TACTICAL_GRID');
        set({ grids: tacticalGrids, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar mapas',
          isLoading: false,
        });
      }
    },

    // Fog of War — operações de servidor
    fetchWalls: async (mapId) => {
      set({ isLoading: true, error: null });
      try {
        const { walls } = await listWallSegments({ map_id: mapId });
        set({ walls, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar paredes',
          isLoading: false,
        });
      }
    },

    createWall: async (input) => {
      set({ error: null });
      try {
        const { wall } = await createWallSegment(input);
        set((state) => ({ walls: [...state.walls, wall] }));
        return wall;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao criar parede' });
        throw err;
      }
    },

    saveWall: async (id, patch) => {
      set({ error: null });
      try {
        const { wall } = await updateWallSegment({
          id,
          ...patch,
        } as UpdateWallSegmentCommand);
        set((state) => ({
          walls: state.walls.map((w) => (w.id === id ? wall : w)),
        }));
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao atualizar parede' });
        throw err;
      }
    },

    removeWallServer: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteWallSegment({ id });
        set((state) => ({
          walls: state.walls.filter((w) => w.id !== id),
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir parede',
          isLoading: false,
        });
        throw err;
      }
    },

    fetchLights: async (mapId) => {
      set({ isLoading: true, error: null });
      try {
        const { lights } = await listLightSources({ map_id: mapId });
        set({ lights, isLoading: false });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao carregar luzes',
          isLoading: false,
        });
      }
    },

    createLight: async (input) => {
      set({ error: null });
      try {
        const { light } = await createLightSource(input);
        set((state) => ({ lights: [...state.lights, light] }));
        return light;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao criar luz' });
        throw err;
      }
    },

    saveLight: async (id, patch) => {
      set({ error: null });
      try {
        const { light } = await updateLightSource({
          id,
          ...patch,
        } as UpdateLightSourceCommand);
        set((state) => ({
          lights: state.lights.map((l) => (l.id === id ? light : l)),
        }));
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao atualizar luz' });
        throw err;
      }
    },

    removeLightServer: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await deleteLightSource({ id });
        set((state) => ({
          lights: state.lights.filter((l) => l.id !== id),
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Erro ao excluir luz',
          isLoading: false,
        });
        throw err;
      }
    },

    updateFogAndLighting: async (input) => {
      set({ error: null });
      try {
        const res = await updateGridFogAndLighting(input);
        return res;
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'Erro ao atualizar névoa de guerra' });
        throw err;
      }
    },

    clear: () =>
      set({
        grids: [],
        activeGrid: null,
        isLoading: false,
        error: null,
        filters: {},
        gridConfig: { ...DEFAULT_GRID_CONFIG },
        alignmentMode: false,
        alignmentCellSize: 70,
        alignmentOffsetX: 0,
        alignmentOffsetY: 0,

        // Fog of War / paredes / luzes
        walls: [],
        lights: [],
        fogConfig: null,
        playerVision: false,
      }),
  }))
);
