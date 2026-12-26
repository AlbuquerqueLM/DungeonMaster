// ============================================================================
// DungeonMaster — Repositório: Empacotador de Campanhas (.dmpack) (Passo 41/50)
// Trait agnóstico de framework para operações de exportação/importação.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackEntityCounts, DmpackManifest, ExportCampaignDmpackCommand,
    ExportCampaignDmpackResponse, ImportCampaignDmpackCommand,
    ImportCampaignDmpackResponse, InspectDmpackCommand, InspectDmpackResponse,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Trait de repositório do empacotador de campanhas.
///
/// Implementado na camada infrastructure com SQLx (consultas relacionais por
/// `campaign_id`) e manipulação de arquivos ZIP + sistema de arquivos.
#[async_trait::async_trait]
pub trait PackManagerRepository: Send + Sync {
    /// Exporta uma campanha completa para um arquivo `.dmpack` autocontido.
    async fn export_campaign_dmpack(
        &self,
        input: ExportCampaignDmpackCommand,
    ) -> Result<ExportCampaignDmpackResponse, AppError>;

    /// Inspeciona o `manifest.json` de dentro de um `.dmpack` sem extrair tudo.
    async fn inspect_dmpack_file(
        &self,
        input: InspectDmpackCommand,
    ) -> Result<InspectDmpackResponse, AppError>;

    /// Importa um `.dmpack` validando hashes, remapeando UUIDs e inserindo em transação.
    async fn import_campaign_dmpack(
        &self,
        input: ImportCampaignDmpackCommand,
    ) -> Result<ImportCampaignDmpackResponse, AppError>;

    /// Conta entidades de uma campanha para estatísticas do manifest.
    async fn count_campaign_entities(&self, campaign_id: &str) -> Result<DmpackEntityCounts, AppError>;

    /// Busca metadados da campanha para o manifest.
    async fn get_campaign_meta(&self, campaign_id: &str) -> Result<Option<crate::domain::campaign::Campaign>, AppError>;

    /// Insere uma campanha (com novo ID) dentro de uma transação existente.
    async fn insert_campaign_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        campaign: &crate::domain::campaign::Campaign,
    ) -> Result<(), AppError>;

    /// Insere uma ficha de personagem dentro de uma transação existente.
    async fn insert_character_sheet_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        sheet_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere um NPC dentro de uma transação existente.
    async fn insert_npc_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        npc_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere um local dentro de uma transação existente.
    async fn insert_location_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        location_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere um mapa dentro de uma transação existente.
    async fn insert_map_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        map_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere uma missão dentro de uma transação existente.
    async fn insert_quest_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        quest_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere um canvas de narração dentro de uma transação existente.
    async fn insert_narration_canvas_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        canvas_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere uma planilha dentro de uma transação existente.
    async fn insert_spreadsheet_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        sheet_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere um asset de combate dentro de uma transação existente.
    async fn insert_asset_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        asset_json: serde_json::Value,
    ) -> Result<(), AppError>;

    /// Insere uma batalha dentro de uma transação existente.
    async fn insert_battle_in_tx(
        &self,
        tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
        battle_json: serde_json::Value,
    ) -> Result<(), AppError>;
}
