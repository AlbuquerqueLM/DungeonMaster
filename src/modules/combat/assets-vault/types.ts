/* ============================================================================
   DungeonMaster — Tipos de Ativos de Combate (Passo 24/50)
   Contratos TypeScript espelhando o backend Rust para a biblioteca de ativos
   de combate (tokens, cenários, armas, efeitos).
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Tipo de ativo de combate.
   -------------------------------------------------------------------------- */

export type AssetCategory = 'TOKEN' | 'SCENERY' | 'WEAPON' | 'EFFECT';

export const ASSET_CATEGORIES: Record<AssetCategory, { label: string; icon: string }> = {
  TOKEN: { label: 'Token', icon: 'game-icons:pawn' },
  SCENERY: { label: 'Cenário', icon: 'game-icons:pine-tree' },
  WEAPON: { label: 'Arma', icon: 'game-icons:broadsword' },
  EFFECT: { label: 'Efeito', icon: 'game-icons:fire-spell-cast' },
};

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  TOKEN: 'Tokens',
  SCENERY: 'Cenários',
  WEAPON: 'Armas',
  EFFECT: 'Efeitos',
};

/* --------------------------------------------------------------------------  
   Entidade de ativo de combate.
   -------------------------------------------------------------------------- */

export interface CombatAsset {
  id: string;
  campaign_id: string;
  category: AssetCategory;
  name: string;
  tags_json: string;
  file_path: string;
  thumbnail_path: string | null;
  default_width_cells: number;
  default_height_cells: number;
  chroma_key_color: string | null;
  bg_tolerance: number;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Resumo de ativo para listagem no catálogo.
   -------------------------------------------------------------------------- */

export interface CombatAssetSummary {
  id: string;
  campaign_id: string;
  category: AssetCategory;
  name: string;
  tags_json: string;
  file_path: string;
  thumbnail_path: string | null;
  default_width_cells: number;
  default_height_cells: number;
  chroma_key_color: string | null;
  bg_tolerance: number;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Informação de personagem/NPC para listagem unificada de tokens.
   -------------------------------------------------------------------------- */

export interface CharacterSheetTokenInfoDto {
  sheet_id: string;
  campaign_id: string;
  name: string;
  is_npc: boolean;
  portrait_path: string | null;
  token_path: string | null;
}

/* --------------------------------------------------------------------------  
   Resultado individual de importação em lote.
   -------------------------------------------------------------------------- */

export interface ImportCombatAssetResultDto {
  asset_id: string;
  name: string;
  category: string;
  file_path: string;
  thumbnail_path: string | null;
  success: boolean;
  error: string | null;
}

/* --------------------------------------------------------------------------  
   Resposta de importação em lote.
   -------------------------------------------------------------------------- */

export interface BatchImportCombatAssetsResponse {
  results: ImportCombatAssetResultDto[];
  imported_count: number;
  failed_count: number;
}

/* --------------------------------------------------------------------------  
   Resposta de listagem unificada de tokens (tokens + PJ + NPC).
   -------------------------------------------------------------------------- */

export interface ListAllCampaignTokensResponse {
  assets: CombatAssetSummary[];
  character_sheets: CharacterSheetTokenInfoDto[];
}

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface CreateCombatAssetCommand {
  campaign_id: string;
  category: string;
  name: string;
  tags_json?: string;
  file_path: string;
  thumbnail_path?: string;
  default_width_cells?: number;
  default_height_cells?: number;
  chroma_key_color?: string;
  bg_tolerance?: number;
}

export interface UpdateCombatAssetCommand {
  id: string;
  name?: string;
  tags_json?: string;
  default_width_cells?: number;
  default_height_cells?: number;
  chroma_key_color?: string;
  bg_tolerance?: number;
}

export interface DeleteCombatAssetCommand {
  id: string;
}

export interface GetCombatAssetCommand {
  id: string;
}

export interface ListCombatAssetsCommand {
  campaign_id: string;
  category?: string;
  search_query?: string;
  tag_filter?: string;
}

export interface ListCombatAssetsFilters {
  category?: AssetCategory;
  search_query?: string;
  tag_filter?: string;
  query?: string;
}

/* --------------------------------------------------------------------------  
   Configuração de grid (compatível com GridAlignmentTool).
   -------------------------------------------------------------------------- */

export interface GridConfig {
  cell_size_px: number;
  offset_x_px: number;
  offset_y_px: number;
}

export interface BatchImportCombatAssetsCommand {
  campaign_id: string;
  category: string;
  file_paths: string[];
  default_tags?: string[];
  auto_remove_solid_bg?: boolean;
}

/* --------------------------------------------------------------------------  
   Respostas via IPC.
   -------------------------------------------------------------------------- */

export interface CreateCombatAssetResponse {
  asset: CombatAsset;
}

export interface GetCombatAssetResponse {
  asset: CombatAsset;
}

export interface UpdateCombatAssetResponse {
  asset: CombatAsset;
}

export interface DeleteCombatAssetResponse {
  id: string;
  success: boolean;
}

export interface ListCombatAssetsResponse {
  assets: CombatAssetSummary[];
}

/* --------------------------------------------------------------------------  
   Erro de domínio.
   -------------------------------------------------------------------------- */

export interface DmError {
  code: string;
  message: string;
}
