// ============================================================================
// DungeonMaster - Trait de Repositorio de Fichas (Passo 15/50)
// Contrato agnostico de framework para persistencia de fichas de personagem.
// ============================================================================

use crate::domain::character_sheet::{
    AppendEvolutionLogInput, CharacterSheet, CharacterSheetSummary,
    CreateCharacterSheetInput, UpdateCharacterSheetInput, UploadSheetPortraitInput,
    UploadSheetTokenInput,
};
use crate::error::AppError;
use async_trait::async_trait;
use serde::{Deserialize, Serialize};

/// Entrada individual do log de evolucao/XP armazenada em `xp_log_json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvolutionLogEntry {
    pub session_name: String,
    pub reason: String,
    pub xp_delta: i32,
    pub new_level: Option<i32>,
    pub recorded_at: String,
}

/// Resultado da anexacao de uma entrada de evolucao/XP.
#[derive(Debug, Clone)]
pub struct EvolutionLogAppendResult {
    pub sheet_id: String,
    pub xp_total: i32,
    pub new_level: Option<i32>,
}

/// Resultado do upload de retrato de personagem.
#[derive(Debug, Clone)]
pub struct PortraitUploadResult {
    pub sheet_id: String,
    pub portrait_path: String,
    pub thumbnail_path: Option<String>,
}

/// Resultado do upload de token de batalha.
#[derive(Debug, Clone)]
pub struct TokenUploadResult {
    pub sheet_id: String,
    pub token_path: String,
    pub thumbnail_path: Option<String>,
}

/// Contrato de persistencia de fichas de personagem (PC/NPC).
#[async_trait]
pub trait CharacterSheetRepository: Send + Sync {
    /// Cria uma nova ficha e retorna a entidade persistida.
    async fn create(
        &self,
        input: CreateCharacterSheetInput,
    ) -> Result<CharacterSheet, AppError>;

    /// Busca uma ficha pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<CharacterSheet>, AppError>;

    /// Lista todas as fichas de uma campanha (PCs e NPCs).
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError>;

    /// Lista apenas as fichas de jogadores (is_npc = false) de uma campanha.
    async fn list_player_sheets(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError>;

    /// Alias para `list_by_campaign` (mantido por compatibilidade).
    async fn list_all_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CharacterSheetSummary>, AppError>;

    /// Atualiza campos de uma ficha existente e retorna a entidade atualizada.
    async fn update(
        &self,
        id: &str,
        input: UpdateCharacterSheetInput,
    ) -> Result<CharacterSheet, AppError>;

    /// Exclui uma ficha pelo ID.
    async fn delete(&self, id: &str) -> Result<(), AppError>;

    /// Anexa uma entrada de evolucao/XP ao log da ficha.
    async fn append_evolution_log(
        &self,
        input: AppendEvolutionLogInput,
    ) -> Result<EvolutionLogAppendResult, AppError>;

    /// Processa e armazena o retrato do personagem, atualizando `portrait_path`.
    async fn upload_portrait(
        &self,
        input: UploadSheetPortraitInput,
    ) -> Result<PortraitUploadResult, AppError>;

    /// Processa e armazena o token de batalha, atualizando `token_path`.
    async fn upload_token(
        &self,
        input: UploadSheetTokenInput,
    ) -> Result<TokenUploadResult, AppError>;
}
