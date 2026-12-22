/* ============================================================================
   DungeonMaster — Narrations Module Barrel (Passo 10/50 + Passo 11/50)
   ============================================================================ */

export type {
  NarrationCanvasSummary,
  NarrationCanvasNode,
  NarrationCanvasEdge,
  NarrationCanvasViewport,
  NarrationCanvasState,
  NarrationCanvasError,
  CreateNarrationCanvasCommand,
  CreateNarrationCanvasResponse,
  ListNarrationCanvasesResponse,
  GetNarrationCanvasResponse,
  UpdateNarrationCanvasCommand,
  DeleteNarrationCanvasCommand,
  SaveNarrationCanvasStateCommand,
  SaveNarrationCanvasStateResponse,
  HydrateCanvasEntitiesCommand,
  HydrateCanvasEntitiesResponse,
  EntityType,
  EntityRef,
  HydratedEntitySummary,
  NarrationNodeType,
  NarrationCardStyle,
  NarrationCardData,
  NarrationEntityEmbedData,
} from './types';

export {
  listNarrationCanvases,
  createNarrationCanvas,
  getNarrationCanvas,
  saveNarrationCanvasState,
  renameNarrationCanvas,
  deleteNarrationCanvas,
  hydrateCanvasEntities,
} from './ipc';
export { useNarrationStore } from './store';
export { NarrationCanvasPage } from './page';
export { NarrationTextCard } from './components/NarrationTextCard';
export { NarrationGroupFrame } from './components/NarrationGroupFrame';
export { AnimatedNarrationEdge } from './components/AnimatedNarrationEdge';
export { NodeResizer } from './components/NodeResizer';
export { FloatingToolbar } from './components/FloatingToolbar';
export { NarrationMiniMap } from './components/MiniMap';
export { NarrationCanvas } from './components/NarrationCanvas';
export { NarrationEntityEmbedNode } from './components/NarrationEntityEmbedNode';
export { EntitySidebar } from './components/EntitySidebar';
export { EntityInspectorDrawer } from './components/EntityInspectorDrawer';
