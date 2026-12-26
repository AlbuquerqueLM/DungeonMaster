// ============================================================================
// DungeonMaster — Infrastructure: PackManager (Passo 41/50)
// Implementação do repositório de empacotador de campanhas sobre SQLx + sistema
// de arquivos. Orquestra exportação, inspeção e importação de .dmpack.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackEntityCounts, ExportCampaignDmpackCommand, ExportCampaignDmpackResponse,
    ImportCampaignDmpackCommand, ImportCampaignDmpackResponse, InspectDmpackCommand,
    InspectDmpackResponse,
};
use crate::domain::pack_manager::repository::PackManagerRepository;
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::pack_manager::exporter::export_campaign_dmpack as do_export;
use crate::infrastructure::pack_manager::importer::{
    import_campaign_dmpack as do_import, inspect_dmpack_file as do_inspect,
};
use crate::infrastructure::storage::StorageManager;
use async_trait::async_trait;
use sqlx::Transaction;

/// Implementação concreta do repositório de empacotamento de campanhas.
#[derive(Debug, Clone)]
pub struct PackManagerImpl {
    pool: DatabasePool,
    storage: StorageManager,
}

impl PackManagerImpl {
    pub fn new(pool: DatabasePool, storage: StorageManager) -> Self {
        Self { pool, storage }
    }

    /// Insere uma campanha (com novo ID já aplicado) dentro de uma transação existente.
    pub async fn insert_campaign_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        campaign: &crate::domain::campaign::Campaign,
    ) -> Result<(), AppError> {
        sqlx::query(
            r#"INSERT INTO campaigns (id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)"#,
        )
        .bind(&campaign.id)
        .bind(&campaign.name)
        .bind(&campaign.narrator)
        .bind(&campaign.system_type)
        .bind(&campaign.cover_image_path)
        .bind::<Option<String>>(campaign.active_battle_id.clone())
        .bind(&campaign.settings_json)
        .bind(&campaign.created_at)
        .bind(&campaign.updated_at)
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir campanha: {e}")))?;
        Ok(())
    }

    /// Insere uma ficha de personagem dentro de uma transação existente.
    pub async fn insert_character_sheet_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        sheet_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = sheet_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = sheet_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = sheet_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let is_npc = sheet_json.get("is_npc").and_then(|v| v.as_bool()).unwrap_or(false);
        let home_location_id = sheet_json.get("home_location_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let data_json = serde_json::to_string(&sheet_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO character_sheets (id, campaign_id, name, is_npc, home_location_id, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(is_npc)
        .bind(home_location_id)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir ficha: {e}")))?;
        Ok(())
    }

    /// Insere um NPC dentro de uma transação existente.
    pub async fn insert_npc_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        npc_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = npc_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = npc_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = npc_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let home_location_id = npc_json.get("home_location_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let data_json = serde_json::to_string(&npc_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO npcs_metadata (id, campaign_id, name, home_location_id, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(home_location_id)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir NPC: {e}")))?;
        Ok(())
    }

    /// Insere um local dentro de uma transação existente.
    pub async fn insert_location_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        location_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = location_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = location_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = location_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let parent_location_id = location_json.get("parent_location_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let linked_regional_map_id = location_json.get("linked_regional_map_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let data_json = serde_json::to_string(&location_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO locations (id, campaign_id, name, parent_location_id, linked_regional_map_id, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(parent_location_id)
        .bind(linked_regional_map_id)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir local: {e}")))?;
        Ok(())
    }

    /// Insere um mapa dentro de uma transação existente.
    pub async fn insert_map_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        map_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = map_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = map_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = map_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let grid_map_id = map_json.get("grid_map_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let data_json = serde_json::to_string(&map_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO maps (id, campaign_id, name, grid_map_id, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(grid_map_id)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir mapa: {e}")))?;
        Ok(())
    }

    /// Insere uma missão dentro de uma transação existente.
    pub async fn insert_quest_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        quest_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = quest_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = quest_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let title = quest_json.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let data_json = serde_json::to_string(&quest_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO quests (id, campaign_id, title, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&title)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir missão: {e}")))?;
        Ok(())
    }

    /// Insere um canvas de narração dentro de uma transação existente.
    pub async fn insert_narration_canvas_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        canvas_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = canvas_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = canvas_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let title = canvas_json.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let markers_json = canvas_json.get("markers_json").and_then(|v| v.as_str()).unwrap_or("[]").to_string();
        let data_json = serde_json::to_string(&canvas_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO narration_canvases (id, campaign_id, title, markers_json, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&title)
        .bind(&markers_json)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir canvas de narração: {e}")))?;
        Ok(())
    }

    /// Insere uma planilha dentro de uma transação existente.
    pub async fn insert_spreadsheet_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        sheet_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = sheet_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = sheet_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = sheet_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let data_json = serde_json::to_string(&sheet_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO spreadsheets (id, campaign_id, name, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir planilha: {e}")))?;
        Ok(())
    }

    /// Insere um asset de combate dentro de uma transação existente.
    pub async fn insert_asset_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        asset_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = asset_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = asset_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = asset_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let data_json = serde_json::to_string(&asset_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO assets_library (id, campaign_id, name, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir asset: {e}")))?;
        Ok(())
    }

    /// Insere uma batalha dentro de uma transação existente.
    pub async fn insert_battle_in_tx(
        tx: &mut Transaction<'_, sqlx::Sqlite>,
        battle_json: serde_json::Value,
    ) -> Result<(), AppError> {
        let id = battle_json.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let campaign_id = battle_json.get("campaign_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let name = battle_json.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let grid_map_id = battle_json.get("grid_map_id").and_then(|v| v.as_str()).and_then(|s| if s.is_empty() { None } else { Some(s.to_string()) });
        let combatants_json = battle_json.get("combatants_json").and_then(|v| v.as_str()).unwrap_or("[]").to_string();
        let data_json = serde_json::to_string(&battle_json).unwrap_or_default();

        sqlx::query(
            r#"INSERT INTO battles (id, campaign_id, name, grid_map_id, combatants_json, data_json, created_at, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
        )
        .bind(&id)
        .bind(&campaign_id)
        .bind(&name)
        .bind(grid_map_id)
        .bind(&combatants_json)
        .bind(&data_json)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&mut *tx)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao inserir batalha: {e}")))?;
        Ok(())
    }
}

#[async_trait::async_trait]
impl PackManagerRepository for PackManagerImpl {
    async fn export_campaign_dmpack(
        &self,
        input: ExportCampaignDmpackCommand,
    ) -> Result<ExportCampaignDmpackResponse, AppError> {
        do_export(self.pool.clone(), self.storage.clone(), input, None).await
    }

    async fn inspect_dmpack_file(
        &self,
        input: InspectDmpackCommand,
    ) -> Result<InspectDmpackResponse, AppError> {
        do_inspect(self.storage.clone(), input).await
    }

    async fn import_campaign_dmpack(
        &self,
        input: ImportCampaignDmpackCommand,
    ) -> Result<ImportCampaignDmpackResponse, AppError> {
        do_import(self.pool.clone(), self.storage.clone(), input).await
    }

    async fn count_campaign_entities(&self, campaign_id: &str) -> Result<DmpackEntityCounts, AppError> {
        crate::infrastructure::pack_manager::exporter::get_entity_counts(&self.pool, campaign_id).await
    }

    async fn get_campaign_meta(
        &self,
        campaign_id: &str,
    ) -> Result<Option<crate::domain::campaign::Campaign>, AppError> {
        crate::infrastructure::pack_manager::exporter::get_campaign_meta(&self.pool, campaign_id)
            .await
            .map(Some)
    }

    async fn insert_campaign_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _campaign: &crate::domain::campaign::Campaign,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_character_sheet_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _sheet_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_npc_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _npc_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_location_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _location_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_map_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _map_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_quest_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _quest_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_narration_canvas_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _canvas_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_spreadsheet_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _sheet_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_asset_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _asset_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }

    async fn insert_battle_in_tx(
        &self,
        _tx: &mut Transaction<'_, sqlx::Sqlite>,
        _battle_json: serde_json::Value,
    ) -> Result<(), AppError> {
        Err(AppError::Internal("use inherent method on PackManagerImpl".into()))
    }
}
