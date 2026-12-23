// ============================================================================
// DungeonMaster - Dominio de Fichas de Personagem (Passo 15/50)
// Entidades puras, Value Objects e trait de repositorio (agnostico de framework).
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Tipo de ficha de personagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SheetKind {
    Player,
    Npc,
}

impl SheetKind {
    pub fn as_str(self) -> &'static str {
        match self {
            SheetKind::Player => "player",
            SheetKind::Npc => "npc",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "player" => Some(SheetKind::Player),
            "npc" => Some(SheetKind::Npc),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            SheetKind::Player => "Personagem do Jogador (PC)",
            SheetKind::Npc => "Personagem Nao-Jogador (NPC)",
        }
    }
}

/// Entidade pura de dominio: uma ficha de personagem (PC ou NPC).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CharacterSheet {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub player_name: String,
    pub is_npc: bool,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub system_data_json: String,
    pub xp_log_json: String,
    pub gm_secret_notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Resumo de ficha para listagem na galeria.
#[derive(Debug, Clone, Serialize)]
pub struct CharacterSheetSummary {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub player_name: String,
    pub is_npc: bool,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub system_type: String,
    pub xp_total: i32,
    pub level: i32,
    pub health_current: i32,
    pub health_max: i32,
    pub sort_order: i32,
    pub updated_at: String,
}

/// DTO de entrada para criacao de ficha.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCharacterSheetInput {
    pub campaign_id: String,
    pub name: String,
    pub player_name: String,
    pub is_npc: bool,
    pub system_type: String,
}

/// DTO de entrada para atualizacao de ficha.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCharacterSheetInput {
    pub name: Option<String>,
    pub player_name: Option<String>,
    pub system_data_json: Option<String>,
    pub gm_secret_notes: Option<String>,
}

/// Comando de anexacao de entrada de evolucao/XP.
#[derive(Debug, Clone, Deserialize)]
pub struct AppendEvolutionLogInput {
    pub sheet_id: String,
    pub session_name: String,
    pub reason: String,
    pub xp_delta: i32,
    pub new_level: Option<i32>,
}

/// Comando de upload de retrato do personagem.
#[derive(Debug, Clone, Deserialize)]
pub struct UploadSheetPortraitInput {
    pub sheet_id: String,
    pub image_bytes: Vec<u8>,
    pub crop: Option<CropRect>,
}

/// Comando de upload de token de batalha.
#[derive(Debug, Clone, Deserialize)]
pub struct UploadSheetTokenInput {
    pub sheet_id: String,
    pub token_bytes: Vec<u8>,
}

/// Retangulo de recorte para corte de imagem.
#[derive(Debug, Clone, Deserialize)]
pub struct CropRect {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

/// Resposta de criacao de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct CreateCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de obtencao de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct GetCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de listagem de fichas.
#[derive(Debug, Clone, Serialize)]
pub struct ListCharacterSheetsResponse {
    pub sheets: Vec<CharacterSheetSummary>,
}

/// Resposta de atualizacao de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de anexacao de XP.
#[derive(Debug, Clone, Serialize)]
pub struct AppendEvolutionLogResponse {
    pub sheet_id: String,
    pub xp_total: i32,
    pub new_level: Option<i32>,
}

/// Resposta de upload de retrato.
#[derive(Debug, Clone, Serialize)]
pub struct UploadSheetPortraitResponse {
    pub sheet_id: String,
    pub portrait_path: String,
    pub thumbnail_path: Option<String>,
}

/// Resposta de upload de token.
#[derive(Debug, Clone, Serialize)]
pub struct UploadSheetTokenResponse {
    pub sheet_id: String,
    pub token_path: String,
    pub thumbnail_path: Option<String>,
}

/// Erro especifico de dominio de ficha.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct CharacterSheetError {
    pub code: String,
    pub message: String,
}

impl CharacterSheetError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "CHARACTER_SHEET_NOT_FOUND".to_string(),
            message: format!("Ficha nao encontrada: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "CHARACTER_SHEET_VALIDATION".to_string(),
            message,
        }
    }

    pub fn import_error(message: String) -> Self {
        Self {
            code: "CHARACTER_SHEET_IMPORT_ERROR".to_string(),
            message,
        }
    }
}

/// Modulo de dominio character_sheet (marcador DDD).
pub struct CharacterSheetModule;

impl DomainModule for CharacterSheetModule {
    fn name(&self) -> &'static str {
        "character_sheet"
    }
}
