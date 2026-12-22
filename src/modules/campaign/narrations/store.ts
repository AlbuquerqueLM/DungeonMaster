/* ============================================================================
   DungeonMaster — Narration Store (Passo 10/50)
   Zustand store para estado do canvas de narração (nós, arestas, viewport).
   ============================================================================ */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
  EntityRef,
  HydratedEntitySummary,
  NarrationCanvas,
  NarrationCanvasNode,
  NarrationCanvasEdge,
  NarrationCanvasViewport,
  NarrationCanvasState,
} from './types';

export interface NarrationStore {
  // Canvas atual
  currentCanvas: NarrationCanvas | null;
  nodes: NarrationCanvasNode[];
  edges: NarrationCanvasEdge[];
  viewport: NarrationCanvasViewport;
  isLoading: boolean;
  isSaving: boolean;

  // Seleção
  selectedNodeIds: string[];

  // Entidades hidratadas (cache de dados vivos)
  hydratedEntities: Map<string, HydratedEntitySummary>;
  isHydrating: boolean;

  // Ações
  setCanvas: (canvas: NarrationCanvas | null) => void;
  setNodes: (nodes: NarrationCanvasNode[]) => void;
  setEdges: (edges: NarrationCanvasEdge[]) => void;
  setViewport: (viewport: NarrationCanvasViewport) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setSelectedNodeIds: (ids: string[]) => void;
  addNode: (node: NarrationCanvasNode) => void;
  updateNode: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  removeNode: (id: string) => void;
  addEdge: (edge: NarrationCanvasEdge) => void;
  updateEdge: (id: string, updates: Partial<NarrationCanvasEdge>) => void;
  removeEdge: (id: string) => void;
  loadFromCanvas: (canvas: NarrationCanvas) => void;
  saveToState: () => NarrationCanvasState;
  clear: () => void;
  hydrateEntities: (refs: EntityRef[]) => Promise<void>;
  setHydratedEntities: (entities: HydratedEntitySummary[]) => void;
}

const DEFAULT_VIEWPORT: NarrationCanvasViewport = { x: 0, y: 0, zoom: 1 };

export const useNarrationStore = create<NarrationStore>()(
  immer((set, get) => ({
    currentCanvas: null,
    nodes: [],
    edges: [],
    viewport: DEFAULT_VIEWPORT,
    isLoading: false,
    isSaving: false,
    selectedNodeIds: [],
    hydratedEntities: new Map(),
    isHydrating: false,

    setCanvas: (canvas) => set({ currentCanvas: canvas }),

    setNodes: (nodes) => set({ nodes }),

    setEdges: (edges) => set({ edges }),

    setViewport: (viewport) => set({ viewport }),

    setLoading: (loading) => set({ isLoading: loading }),

    setSaving: (saving) => set({ isSaving: saving }),

    setSelectedNodeIds: (ids) => set({ selectedNodeIds: ids }),

    setHydratedEntities: (entities) =>
      set((state) => {
        const map = new Map(state.hydratedEntities);
        for (const e of entities) {
          map.set(`${e.entity_type}:${e.entity_id}`, e);
        }
        state.hydratedEntities = map;
      }),

    addNode: (node) =>
      set((state) => ({
        nodes: [...state.nodes, node],
      })),

    updateNode: (id, updates) =>
      set((state) => ({
        nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
      })),

    removeNode: (id) =>
      set((state) => ({
        nodes: state.nodes.filter((n) => n.id !== id),
        edges: state.edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeIds: state.selectedNodeIds.filter((sid) => sid !== id),
      })),

    addEdge: (edge) =>
      set((state) => ({
        edges: [...state.edges, edge],
      })),

    updateEdge: (id, updates) =>
      set((state) => ({
        edges: state.edges.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      })),

    removeEdge: (id) =>
      set((state) => ({
        edges: state.edges.filter((e) => e.id !== id),
      })),

    loadFromCanvas: (canvas) => {
      const nodes: NarrationCanvasNode[] =
        canvas.nodes_json ? JSON.parse(canvas.nodes_json) : [];
      const edges: NarrationCanvasEdge[] =
        canvas.edges_json ? JSON.parse(canvas.edges_json) : [];
      const viewport: NarrationCanvasViewport =
        canvas.viewport_json ? JSON.parse(canvas.viewport_json) : DEFAULT_VIEWPORT;

      set({
        currentCanvas: canvas,
        nodes,
        edges,
        viewport,
        selectedNodeIds: [],
      });
    },

    saveToState: () => {
      const { nodes, edges, viewport } = get();
      return {
        viewport: JSON.stringify(viewport),
        nodes: JSON.stringify(nodes),
        edges: JSON.stringify(edges),
      };
    },

    clear: () =>
      set({
        currentCanvas: null,
        nodes: [],
        edges: [],
        viewport: DEFAULT_VIEWPORT,
        selectedNodeIds: [],
        hydratedEntities: new Map(),
      }),

    hydrateEntities: async (refs: EntityRef[]) => {
      set({ isHydrating: true });
      try {
        const { hydrateCanvasEntities } = await import('./ipc');
        const response = await hydrateCanvasEntities({
          campaign_id: get().currentCanvas?.campaign_id ?? '',
          refs,
        });
        get().setHydratedEntities(response.entities);
      } finally {
        set({ isHydrating: false });
      }
    },
  }))
);
