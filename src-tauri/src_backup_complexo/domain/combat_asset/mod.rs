// ============================================================================
// DungeonMaster — Domínio de Ativos de Combate (Passo 24/50)
// Entidades puras, Value Objects, enums e DTOs (agnóstico de framework)
// para a Biblioteca de Ativos de Combate (Tokens, Cenários, Armas, Efeitos).
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Categoria de ativo da biblioteca de combate.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AssetCategory {
    Token,
    Scenery,
    Weapon,
    Effect,
}

impl AssetCategory {
    pub fn as_str(self) -> &'static str {
        match self {
            AssetCategory::Token => "TOKEN",
            AssetCategory::Scenery => "SCENERY",
            AssetCategory::Weapon => "WEAPON",
            AssetCategory::Effect => "EFFECT",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "TOKEN" => Some(AssetCategory::Token),
            "SCENERY" => Some(AssetCategory::Scenery),
            "WEAPON" => Some(AssetCategory::Weapon),
            "EFFECT" => Some(AssetCategory::Effect),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            AssetCategory::Token => "Token",
            AssetCategory::Scenery => "Cenário",
            AssetCategory::Weapon => "Arma",
            AssetCategory::Effect => "Efeito",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            AssetCategory::Token,
            AssetCategory::Scenery,
            AssetCategory::Weapon,
            AssetCategory::Effect,
        ]
    }
}

/// Configuração de chroma key para remoção de fundo de ativos.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChromaKeyConfig {
    pub color: String,   // ex: "#00FF00" (verde) ou "#000000" (preto)
    pub tolerance: i32,  // 0..100
}

impl ChromaKeyConfig {
    pub fn default() -> Self {
        Self {
            color: "#00FF00".to_string(),
            tolerance: 30,
        }
    }

    pub fn is_enabled(&self) -> bool {
        !self.color.is_empty() && self.tolerance > 0
    }
}

/// Resumo de ativo para catálogo de listagem.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatAssetSummary {
    pub id: String,
    pub campaign_id: String,
    pub category: AssetCategory,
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

/// Entidade pura de domínio: um ativo da biblioteca de combate.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CombatAsset {
    pub id: String,
    pub campaign_id: String,
    pub category: AssetCategory,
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

/// DTO de entrada para criação de ativo de combate.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCombatAssetInput {
    pub campaign_id: String,
    pub category: AssetCategory,
    pub name: String,
    pub tags_json: Option<String>,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub default_width_cells: Option<i32>,
    pub default_height_cells: Option<i32>,
    pub chroma_key_color: Option<String>,
    pub bg_tolerance: Option<i32>,
}

/// DTO de entrada para atualização de ativo de combate.
#[derive(Debug, Clone, Deserialize, Default)]
pub struct UpdateCombatAssetInput {
    pub name: Option<String>,
    pub category: Option<AssetCategory>,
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

/// Comando de obtenção de ativo por ID.
#[derive(Debug, Clone, Deserialize)]
pub struct GetCombatAssetCommand {
    pub id: String,
}

/// Filtros de listagem de ativos.
#[derive(Debug, Clone, Deserialize)]
pub struct ListCombatAssetsFilters {
    pub category: Option<AssetCategory>,
    pub query: Option<String>,
}

/// Resposta de criação/atualização/obtenção de ativo.
#[derive(Debug, Clone, Serialize)]
pub struct CreateCombatAssetResponse {
    pub asset: CombatAsset,
}

#[derive(Debug, Clone, Serialize)]
pub struct GetCombatAssetResponse {
    pub asset: CombatAsset,
}

#[derive(Debug, Clone, Serialize)]
pub struct ListCombatAssetsResponse {
    pub assets: Vec<CombatAssetSummary>,
}

#[derive(Debug, Clone, Serialize)]
pub struct UpdateCombatAssetResponse {
    pub asset: CombatAsset,
}

#[derive(Debug, Clone, Serialize)]
pub struct DeleteCombatAssetResponse {
    pub id: String,
    pub success: bool,
}

/// Erro específico de domínio de ativos de combate.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct CombatAssetError {
    pub code: String,
    pub message: String,
}

impl CombatAssetError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "COMBAT_ASSET_NOT_FOUND".to_string(),
            message: format!("Ativo de combate não encontrado: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "COMBAT_ASSET_VALIDATION".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `combat_asset` (marcador DDD).
pub struct CombatAssetModule;

impl DomainModule for CombatAssetModule {
    fn name(&self) -> &'static str {
        "combat_asset"
    }
}
