/* ============================================================================
   DungeonMaster — Narration Types (Passo 10/50)
   Tipos TypeScript para canvases de narração, espelhando o backend Rust.
   ============================================================================ */

export type NarrationNodeType = 'text_card' | 'group_frame';

export interface NarrationCanvasNode {
  id: string;
  type: NarrationNodeType;
  position: { x: number; y: number };
  width?: number;
  height?: number;
  data: Record<string, unknown>;
  style?: Record<string, unknown>;
}

export interface NarrationCanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  animated?: boolean;
  style?: Record<string, unknown>;
}

export interface NarrationCanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface NarrationCanvasState {
  viewport: NarrationCanvasViewport;
  nodes: NarrationCanvasNode[];
  edges: NarrationCanvasEdge[];
}

export interface NarrationCanvas {
  id: string;
  campaign_id: string;
  title: string;
  viewport_json: string;
  nodes_json: string;
  edges_json: string;
  updated_at: string;
}

export interface NarrationCanvasSummary {
  id: string;
  campaign_id: string;
  title: string;
  updated_at: string;
  node_count: number;
  edge_count: number;
}

export interface CreateNarrationCanvasCommand {
  campaign_id: string;
  title: string;
}

export interface CreateNarrationCanvasResponse {
  canvas: NarrationCanvas;
}

export interface ListNarrationCanvasesResponse {
  canvases: NarrationCanvasSummary[];
}

export interface GetNarrationCanvasResponse {
  canvas: NarrationCanvas;
}

export interface UpdateNarrationCanvasCommand {
  title?: string;
}

export interface DeleteNarrationCanvasCommand {
  id: string;
}

export interface SaveNarrationCanvasStateCommand {
  canvas_id: string;
  viewport_json: string;
  nodes_json: string;
  edges_json: string;
}

export interface SaveNarrationCanvasStateResponse {
  canvas_id: string;
  saved_at: string;
}

export interface NarrationCanvasError {
  code: string;
  message: string;
}

/// Estilos de borda/cabeçalho disponíveis para cards de narração.
export type NarrationCardStyle = 'neutral' | 'gold' | 'crimson' | 'emerald' | 'arcane';

/// Dados internos de um NarrationTextCard.
export interface NarrationCardData {
  title: string;
  content: string; // Markdown
  style: NarrationCardStyle;
  icon?: string; // Ícone RPG (ex: "game-icons:d20")
  fontSize: number; // 12-48
  textAlign: 'left' | 'center' | 'right';
  isEditing: boolean;
}
