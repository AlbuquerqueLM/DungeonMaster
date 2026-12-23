// ============================================================================
// DungeonMaster — Harness de Testes Herméticos (Passo 46/50)
// Fornece TestAppHarness para inicializar um ambiente de teste isolado
// usando tempfile::TempDir, sem tocar nos dados reais do desenvolvedor.
// ============================================================================

use std::path::PathBuf;

use dungeonmaster_backend::infrastructure::database::DatabasePool;
use dungeonmaster_backend::infrastructure::storage::StorageManager;
use dungeonmaster_backend::infrastructure::database::campaign_repository::SqliteCampaignRepository;
use dungeonmaster_backend::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository;
use dungeonmaster_backend::infrastructure::database::npc_repository::SqliteNpcRepository;
use dungeonmaster_backend::infrastructure::database::location_repository::SqliteLocationRepository;
use dungeonmaster_backend::infrastructure::database::quest_repository::SqliteQuestRepository;
use dungeonmaster_backend::infrastructure::database::narration_repository::SqliteNarrationRepository;
use dungeonmaster_backend::infrastructure::database::map_repository::SqliteMapRepository;
use dungeonmaster_backend::infrastructure::database::combat_repository::SqliteCombatRepository;
use dungeonmaster_backend::infrastructure::backup::BackupService;
use dungeonmaster_backend::infrastructure::search::GlobalSearchService;
use dungeonmaster_backend::infrastructure::pack_manager::PackManagerImpl;
use tempfile::TempDir;

/// Harness de teste hermético. Cada instância cria um TempDir exclusivo,
/// inicializa StorageManager, DatabasePool (SQLite WAL), aplica todas as
/// migrations e instancia os repositórios e serviços prontos para teste.
pub struct TestAppHarness {
    pub _temp_dir: TempDir, // Mantido vivo para não apagar o diretório
    pub storage: StorageManager,
    pub pool: DatabasePool,
    pub campaign_repo: SqliteCampaignRepository,
    pub character_sheet_repo: SqliteCharacterSheetRepository,
    pub npc_repo: SqliteNpcRepository,
    pub location_repo: SqliteLocationRepository,
    pub quest_repo: SqliteQuestRepository,
    pub narration_repo: SqliteNarrationRepository,
    pub map_repo: SqliteMapRepository,
    pub combat_repo: SqliteCombatRepository,
    pub backup_service: BackupService,
    pub search_service: GlobalSearchService,
    pub pack_manager: PackManagerImpl,
}

impl TestAppHarness {
    /// Cria um novo harness de teste com diretório temporário isolado.
    pub async fn new() -> Self {
        let temp_dir = TempDir::new().expect("falha ao criar diretório temporário");
        let app_data_dir = temp_dir.path().to_path_buf();

        // Constrói StorageManager manualmente apontando para o temp dir,
        // pois StorageManager::new() usa dirs::data_dir() que não funciona
        // em ambiente de teste sem diretório de dados do SO configurado.
        let storage = StorageManager {
            app_data_dir: app_data_dir.clone(),
            db_dir: app_data_dir.join("db"),
            media_dir: app_data_dir.join("media"),
            campaigns_dir: app_data_dir.join("media").join("campaigns"),
            portraits_dir: app_data_dir.join("media").join("portraits"),
            tokens_dir: app_data_dir.join("media").join("tokens"),
            maps_dir: app_data_dir.join("media").join("maps"),
            thumbnails_dir: app_data_dir.join("media").join("thumbnails"),
            backups_dir: app_data_dir.join("backups"),
            logs_dir: app_data_dir.join("logs"),
        };

        storage.ensure_dirs().expect("falha ao criar diretórios de teste");

        let db_path = storage.db_path().to_string_lossy().to_string();
        let pool = DatabasePool::connect(&db_path)
            .await
            .expect("falha ao conectar banco de teste");

        pool.run_migrations().await.expect("falha ao aplicar migrations");

        let campaign_repo = SqliteCampaignRepository::new(pool.clone());
        let character_sheet_repo = SqliteCharacterSheetRepository::new(pool.clone(), storage.media_dir.clone());
        let npc_repo = SqliteNpcRepository::new(pool.clone());
        let location_repo = SqliteLocationRepository::new(pool.clone());
        let quest_repo = SqliteQuestRepository::new(pool.clone());
        let narration_repo = SqliteNarrationRepository::new(pool.clone());
        let map_repo = SqliteMapRepository::new(pool.clone());
        let combat_repo = SqliteCombatRepository::new(pool.clone());
        let backup_service = BackupService::new(pool.clone(), storage.clone());
        let search_service = GlobalSearchService::new(pool.clone());
        let pack_manager = PackManagerImpl::new(pool.clone(), storage.clone());

        Self {
            _temp_dir: temp_dir,
            storage,
            pool,
            campaign_repo,
            character_sheet_repo,
            npc_repo,
            location_repo,
            quest_repo,
            narration_repo,
            map_repo,
            combat_repo,
            backup_service,
            search_service,
            pack_manager,
        }
    }

    /// Retorna uma referência ao pool de banco de dados.
    pub fn pool(&self) -> &DatabasePool {
        &self.pool
    }

    /// Retorna uma referência ao gerenciador de armazenamento.
    pub fn storage(&self) -> &StorageManager {
        &self.storage
    }

    /// Gera um novo UUIDv7 para uso em testes.
    pub fn new_uuid() -> String {
        uuid::Uuid::now_v7().to_string()
    }

    /// Gera um timestamp ISO-8601 atual para uso em testes.
    pub fn now_rfc3339() -> String {
        chrono::Utc::now().to_rfc3339()
    }
}

impl Drop for TestAppHarness {
    fn drop(&mut self) {
        // TempDir é removido automaticamente quando o _temp_dir sai de escopo.
        // O pool de conexões é fechado automaticamente quando DatabasePool é dropado.
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_harness_creates_isolated_environment() {
        let harness = TestAppHarness::new().await;
        assert!(harness._temp_dir.path().exists());
        assert!(harness.storage.db_path().exists());
        assert!(harness.storage.backups_dir.exists());
        assert!(harness.storage.media_dir.exists());
    }

    #[tokio::test]
    async fn test_harness_unique_dirs_per_instance() {
        let harness1 = TestAppHarness::new().await;
        let harness2 = TestAppHarness::new().await;
        assert_ne!(
            harness1.storage.app_data_dir,
            harness2.storage.app_data_dir
        );
        assert_ne!(harness1.pool.db_path(), harness2.pool.db_path());
    }
}
