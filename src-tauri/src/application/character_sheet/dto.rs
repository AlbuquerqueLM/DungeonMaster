// ============================================================================
// DungeonMaster - DTOs de Fichas (Passo 15/50)
// Comandos e respostas serializados via serde para IPC.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::character_sheet::{
    AppendEvolutionLogInput, CharacterSheet, CharacterSheetSummary,
    CreateCharacterSheetInput, UpdateCharacterSheetInput, UploadSheetPortraitInput,
    UploadSheetTokenInput,
};

/// Resposta de criação de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct CreateCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de obtenção de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct GetCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de listagem de fichas.
#[derive(Debug, Clone, Serialize)]
pub struct ListCharacterSheetsResponse {
    pub sheets: Vec<CharacterSheetSummary>,
}

/// Resposta de atualização de ficha.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateCharacterSheetResponse {
    pub sheet: CharacterSheet,
}

/// Resposta de anexação de evolução/XP.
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

/// Comando de criação de ficha (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCharacterSheetCommand {
    pub campaign_id: String,
    pub title: String,
    pub player_name: String,
    pub is_npc: bool,
    pub system_type: String,
}

/// Comando de atualização de ficha (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCharacterSheetCommand {
    pub id: String,
    pub name: Option<String>,
    pub player_name: Option<String>,
    pub system_data_json: Option<String>,
    pub gm_secret_notes: Option<String>,
}

/// Comando de anexação de evolução/XP (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct AppendEvolutionLogCommand {
    pub sheet_id: String,
    pub session_name: String,
    pub reason: String,
    pub xp_delta: i32,
    pub new_level: Option<i32>,
}

/// Comando de upload de retrato (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UploadSheetPortraitCommand {
    pub sheet_id: String,
    pub image_bytes: Vec<u8>,
    pub crop: Option<crate::domain::character_sheet::CropRect>,
}

/// Comando de upload de token (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UploadSheetTokenCommand {
    pub sheet_id: String,
    pub token_bytes: Vec<u8>,
}

/// Comando de exclusão de ficha (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteCharacterSheetCommand {
    pub id: String,
}

/// Filtros de listagem de fichas.
#[derive(Debug, Clone, Deserialize)]
pub struct ListCharacterSheetsFilters {
    pub is_npc: Option<bool>,
    pub query: Option<String>,
}

/// Converte CreateCharacterSheetCommand para CreateCharacterSheetInput.
impl From<CreateCharacterSheetCommand> for CreateCharacterSheetInput {
    fn from(cmd: CreateCharacterSheetCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            name: cmd.title,
            player_name: cmd.player_name,
            is_npc: cmd.is_npc,
            system_type: cmd.system_type,
        }
    }
}

/// Converte UpdateCharacterSheetCommand para UpdateCharacterSheetInput.
impl From<UpdateCharacterSheetCommand> for UpdateCharacterSheetInput {
    fn from(cmd: UpdateCharacterSheetCommand) -> Self {
        Self {
            name: cmd.name,
            player_name: cmd.player_name,
            system_data_json: cmd.system_data_json,
            gm_secret_notes: cmd.gm_secret_notes,
        }
    }
}

/// Converte AppendEvolutionLogCommand para AppendEvolutionLogInput.
impl From<AppendEvolutionLogCommand> for AppendEvolutionLogInput {
    fn from(cmd: AppendEvolutionLogCommand) -> Self {
        Self {
            sheet_id: cmd.sheet_id,
            session_name: cmd.session_name,
            reason: cmd.reason,
            xp_delta: cmd.xp_delta,
            new_level: cmd.new_level,
        }
    }
}

/// Converte UploadSheetPortraitCommand para UploadSheetPortraitInput.
impl From<UploadSheetPortraitCommand> for UploadSheetPortraitInput {
    fn from(cmd: UploadSheetPortraitCommand) -> Self {
        Self {
            sheet_id: cmd.sheet_id,
            image_bytes: cmd.image_bytes,
            crop: cmd.crop,
        }
    }
}

/// Converte UploadSheetTokenCommand para UploadSheetTokenInput.
impl From<UploadSheetTokenCommand> for UploadSheetTokenInput {
    fn from(cmd: UploadSheetTokenCommand) -> Self {
        Self {
            sheet_id: cmd.sheet_id,
            token_bytes: cmd.token_bytes,
        }
    }
}

/// Converte CharacterSheet para CharacterSheetSummary.
impl From<CharacterSheet> for CharacterSheetSummary {
    fn from(s: CharacterSheet) -> Self {
        Self {
            id: s.id,
            campaign_id: s.campaign_id,
            name: s.title,
            player_name: s.player_name,
            is_npc: s.is_npc,
            portrait_path: s.portrait_path,
            token_path: s.token_path,
            system_type: String::new(), // preenchido no repositório
            xp_total: 0,              // preenchido no repositório
            level: 0,                 // preenchido no repositório
            health_current: 0,        // preenchido no repositório
            health_max: 0,            // preenchido no repositório
            sort_order: 0,            // preenchido no repositório
            updated_at: s.updated_at,
        }
    }
}

/// Converte CharacterSheet para CharacterSheetDto.
impl From<CharacterSheet> for CharacterSheetDto {
    fn from(s: CharacterSheet) -> Self {
        Self {
            id: s.id,
            campaign_id: s.campaign_id,
            name: s.title,
            player_name: s.player_name,
            is_npc: s.is_npc,
            portrait_path: s.portrait_path,
            token_path: s.token_path,
            system_data_json: s.system_data_json,
            xp_log_json: s.xp_log_json,
            gm_secret_notes: s.gm_secret_notes,
            created_at: s.created_at,
            updated_at: s.updated_at,
        }
    }
}

/// DTO de ficha completo (com dados do sistema).
#[derive(Debug, Clone, Serialize)]
pub struct CharacterSheetDto {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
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
