/* ============================================================================
   DungeonMaster — Narration Types (Passo 10/50 + Passo 11/50)
   Tipos TypeScript para o canvas de narração, nós, arestas e entidades.
   ============================================================================ */

export type EntityType =
  | 'campaign'
  | 'character'
  | 'npc'
  | 'location'
  | 'quest'
  | 'narration'
  | 'spreadsheet'
  | 'map'
  | 'NPC'
  | 'SHEET'
  | 'LOCATION'
  | 'QUEST'
  | 'MAP'
  | 'GRID';

export interface DashboardSummaryDto {
  id: string;
  name: string;
  narrator: string;
  system_type: string;
  cover_image_path: string | null;
  sheets_count: number;
  npcs_count: number;
  locations_count: number;
  quests_active_count: number;
  quests_completed_count: number;
  maps_count: number;
  grids_count: number;
  battles_count: number;
}

export interface DashboardNodeData {
  title: string;
  description?: string;
  type: EntityType;
}

export interface NarrationCanvasNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  width?: number;
  height?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>;
  campaign_id?: string;
  entity_type?: EntityType;
  entity_id?: string;
  title?: string;
  subtitle?: string | null;
  status?: string | null;
  is_deleted?: boolean;
}

export type CampaignNode = NarrationCanvasNode;

export interface NarrationCanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  animated?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: Record<string, any>;
  entity_type?: EntityType;
  entity_id?: string;
  title?: string;
  subtitle?: string | null;
  status?: string | null;
  is_deleted?: boolean;
}

export type CampaignEdge = NarrationCanvasEdge;

export type NodePosition = { x: number; y: number };

export interface NarrationCanvasViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface NarrationCanvas {
  id: string;
  campaign_id: string;
  title: string;
  nodes_json: string | null;
  edges_json: string | null;
  viewport_json: string | null;
  node_count: number;
  edge_count: number;
  created_at: string;
  updated_at: string;
}

export interface NarrationCanvasSummary {
  id: string;
  campaign_id: string;
  title: string;
  node_count: number;
  edge_count: number;
  updated_at: string;
}

export interface NarrationCanvasState {
  viewport: string;
  nodes: string;
  edges: string;
}

export interface NarrationCanvasError {
  code: string;
  message: string;
}

export interface EntityRef {
  entity_type: EntityType;
  entity_id: string;
}

export interface HydratedEntitySummary {
  entity_type: EntityType;
  entity_id: string;
  title: string;
  subtitle: string | null;
  status: string | null;
  is_deleted: boolean;
  portrait_path: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extra: Record<string, any>;
}

export type NarrationNodeType = 'text_card' | 'group_frame' | 'entity_embed';

export type NarrationCardStyle = 'neutral' | 'gold' | 'crimson' | 'emerald' | 'arcane';

export interface NarrationCardData {
  title: string;
  content: string;
  style: NarrationCardStyle;
  icon: string | undefined;
  fontSize: number;
  textAlign: 'left' | 'center' | 'right';
  isEditing: boolean;
}

export interface NarrationEntityEmbedData {
  entity_type: EntityType;
  entity_id: string;
  title: string;
  subtitle: string | null;
  status: string | null;
  is_deleted: boolean;
  portrait_path: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extra: Record<string, any>;
  is_inspecting: boolean;
}

/* --------------------------------------------------------------------------  
   Comandos e respostas de IPC do módulo de narração.
   -------------------------------------------------------------------------- */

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
  success: boolean;
}

export interface HydrateCanvasEntitiesCommand {
  campaign_id: string;
  refs: EntityRef[];
}

export interface HydrateCanvasEntitiesResponse {
  entities: HydratedEntitySummary[];
}
