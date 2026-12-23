// ============================================================================
// DungeonMaster — DTOs de Ativos de Combate (Passo 24/50)
// Comandos e respostas serializados via serde para IPC de ativos de combate.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::combat_asset::{
    AssetCategory, CombatAsset, CreateCombatAssetInput, UpdateCombatAssetInput,
};

/// Resumo de ativo para resposta de listagem.
#[derive(Debug, Clone, Serialize)]
pub struct CombatAssetSummaryDto {
    pub id: String,
    pub campaign_id: String,
    pub category: String,
    pub name: String,
    pub tags_json: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub default_width_cells: i32,
    pub default_height_cells: i32,
    pub chroma_key_color: Option<String>,
    pub bg_tolerance: i32,
    pub updated_at: Option<String>,
}

/// Resposta de obtenção de ativo.
#[derive(Debug, Clone, Serialize)]
pub struct GetCombatAssetResponse {
    pub asset: CombatAssetDto,
}

/// Resposta de listagem de ativos de uma campanha.
#[derive(Debug, Clone, Serialize)]
pub struct ListCombatAssetsResponse {
    pub assets: Vec<CombatAssetSummaryDto>,
}

/// Resposta de criação de ativo.
#[derive(Debug, Clone, Serialize)]
pub struct CreateCombatAssetResponse {
    pub asset: CombatAssetDto,
}

/// Resposta de atualização de ativo.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateCombatAssetResponse {
    pub asset: CombatAssetDto,
}

/// Resposta de exclusão de ativo.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteCombatAssetResponse {
    pub id: String,
    pub success: bool,
}

/// Comando de obtenção de ativo por ID.
#[derive(Debug, Clone, Deserialize)]
pub struct GetCombatAssetCommand {
    pub id: String,
}

/// Comando de criação de ativo (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCombatAssetCommand {
    pub campaign_id: String,
    pub category: String,
    pub name: String,
    pub tags_json: Option<String>,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub default_width_cells: Option<i32>,
    pub default_height_cells: Option<i32>,
    pub chroma_key_color: Option<String>,
    pub bg_tolerance: Option<i32>,
}

/// Comando de atualização de ativo (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCombatAssetCommand {
    pub id: String,
    pub name: Option<String>,
    pub category: Option<String>,
    pub tags_json: Option<Option<String>>,
    pub file_path: Option<Option<String>>,
    pub thumbnail_path: Option<Option<String>>,
    pub default_width_cells: Option<Option<i32>>,
    pub default_height_cells: Option<Option<i32>>,
    pub chroma_key_color: Option<Option<String>>,
    pub bg_tolerance: Option<Option<i32>>,
}

/// Comando de exclusão de ativo (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteCombatAssetCommand {
    pub id: String,
}

/// Comando de importação em lote de ativos (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct BatchImportCombatAssetsCommand {
    pub campaign_id: String,
    pub category: String,
    pub file_paths: Vec<String>,
    pub default_tags: Option<Vec<String>>,
    pub auto_remove_solid_bg: Option<bool>,
}

/// Resultado individual de importação em lote.
#[derive(Debug, Clone, Serialize)]
pub struct ImportCombatAssetResultDto {
    pub asset_id: String,
    pub name: String,
    pub category: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub success: bool,
    pub error: Option<String>,
}

/// Resposta de importação em lote.
#[derive(Debug, Clone, Serialize)]
pub struct BatchImportCombatAssetsResponse {
    pub results: Vec<ImportCombatAssetResultDto>,
    pub imported_count: i32,
    pub failed_count: i32,
}

/// Filtros de listagem de ativos.
#[derive(Debug, Clone, Deserialize)]
pub struct ListCombatAssetsFilters {
    pub category: Option<String>,
    pub query: Option<String>,
}

/// DTO completo de ativo (para uso nos casos de uso e respostas).
#[derive(Debug, Clone, Serialize)]
pub struct CombatAssetDto {
    pub id: String,
    pub campaign_id: String,
    pub category: String,
    pub name: String,
    pub tags_json: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub default_width_cells: i32,
    pub default_height_cells: i32,
    pub chroma_key_color: Option<String>,
    pub bg_tolerance: i32,
    pub created_at: String,
    pub updated_at: Option<String>,
}

/// Converte CreateCombatAssetCommand para CreateCombatAssetInput.
impl From<CreateCombatAssetCommand> for CreateCombatAssetInput {
    fn from(cmd: CreateCombatAssetCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            category: AssetCategory::from_str(&cmd.category)
                .unwrap_or(AssetCategory::Token),
            name: cmd.name,
            tags_json: cmd.tags_json,
            file_path: cmd.file_path,
            thumbnail_path: cmd.thumbnail_path,
            default_width_cells: cmd.default_width_cells,
            default_height_cells: cmd.default_height_cells,
            chroma_key_color: cmd.chroma_key_color,
            bg_tolerance: cmd.bg_tolerance,
        }
    }
}

/// Converte UpdateCombatAssetCommand para UpdateCombatAssetInput.
impl From<UpdateCombatAssetCommand> for UpdateCombatAssetInput {
    fn from(cmd: UpdateCombatAssetCommand) -> Self {
        Self {
            name: cmd.name,
            category: cmd
                .category
                .as_deref()
                .and_then(|s| AssetCategory::from_str(s)),
            tags_json: cmd.tags_json,
            file_path: cmd.file_path,
            thumbnail_path: cmd.thumbnail_path,
            default_width_cells: cmd.default_width_cells,
            default_height_cells: cmd.default_height_cells,
            chroma_key_color: cmd.chroma_key_color,
            bg_tolerance: cmd.bg_tolerance,
        }
    }
}

/// Converte CombatAsset (domain) para CombatAssetDto.
impl From<CombatAsset> for CombatAssetDto {
    fn from(a: CombatAsset) -> Self {
        Self {
            id: a.id,
            campaign_id: a.campaign_id,
            category: a.category.as_str().to_string(),
            name: a.name,
            tags_json: a.tags_json,
            file_path: a.file_path,
            thumbnail_path: a.thumbnail_path,
            default_width_cells: a.default_width_cells,
            default_height_cells: a.default_height_cells,
            chroma_key_color: a.chroma_key_color,
            bg_tolerance: a.bg_tolerance,
            created_at: a.created_at,
            updated_at: a.updated_at,
        }
    }
}

/// Converte CombatAssetSummary (domain) para CombatAssetSummaryDto.
impl From<CombatAssetSummary> for CombatAssetSummaryDto {
    fn from(s: CombatAssetSummary) -> Self {
        Self {
            id: s.id,
            campaign_id: s.campaign_id,
            category: s.category.as_str().to_string(),
            name: s.name,
            tags_json: s.tags_json,
            file_path: s.file_path,
            thumbnail_path: s.thumbnail_path,
            default_width_cells: s.default_width_cells,
            default_height_cells: s.default_height_cells,
            chroma_key_color: s.chroma_key_color,
            bg_tolerance: s.bg_tolerance,
            updated_at: s.updated_at,
        }
    }
}
