use crate::infrastructure::backup::BackupService;
use crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository;
use crate::infrastructure::database::campaign_repository::SqliteCampaignRepository;
use crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository;
use crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository;
use crate::infrastructure::database::location_repository::SqliteLocationRepository;
use crate::infrastructure::database::map_repository::SqliteMapRepository;
use crate::infrastructure::database::narration_repository::SqliteNarrationRepository;
use crate::infrastructure::database::npc_repository::SqliteNpcRepository;
use crate::infrastructure::database::quest_repository::SqliteQuestRepository;
use crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::media::processor::ImageProcessorService;
use crate::infrastructure::storage::StorageManager;

/// Estado global da aplicação DungeonMaster, injetado via `tauri::Manager::manage`.
///
/// Contém o pool de conexões SQLite, o gerenciador de armazenamento isolado, o
/// serviço de backup, o processador de mídia e os repositórios de campanha,
/// ativos de combate, narração, quests, planilhas, fichas, mapas, lugares e
/// NPCs, disponíveis a todos os comandos IPC e casos de uso.
#[derive(Debug, Clone)]
pub struct AppState {
    pub db: DatabasePool,
    pub campaign_repo: SqliteCampaignRepository,
    pub combat_asset_repo: SqliteCombatAssetRepository,
    pub narration_repo: SqliteNarrationRepository,
    pub quest_repo: SqliteQuestRepository,
    pub spreadsheet_repo: SqliteSpreadsheetRepository,
    pub character_sheet_repo: SqliteCharacterSheetRepository,
    pub map_repo: SqliteMapRepository,
    pub location_repo: SqliteLocationRepository,
    pub npc_repo: SqliteNpcRepository,
    pub combat_asset_repo: SqliteCombatAssetRepository,
    pub storage: StorageManager,
    pub backup: BackupService,
    #[allow(dead_code)]
    pub media_processor: ImageProcessorService,
}

impl AppState {
    pub fn new(db: DatabasePool, storage: StorageManager) -> Self {
        let backup = BackupService::new(db.clone(), storage.clone());
        let media_processor = ImageProcessorService::new(&storage.app_data_dir);
        let campaign_repo = SqliteCampaignRepository::new(db.clone());
        let combat_asset_repo = SqliteCombatAssetRepository::new(db.clone());
        let narration_repo = SqliteNarrationRepository::new(db.clone());
        let quest_repo = SqliteQuestRepository::new(db.clone());
        let spreadsheet_repo = SqliteSpreadsheetRepository::new(db.clone(), storage.app_data_dir.clone());
        let character_sheet_repo = SqliteCharacterSheetRepository::new(db.clone(), media_processor.clone());
        let map_repo = SqliteMapRepository::new(db.clone());
        let location_repo = SqliteLocationRepository::new(db.clone());
        let npc_repo = SqliteNpcRepository::new(db.clone());
        let combat_asset_repo = SqliteCombatAssetRepository::new(db.clone());
        Self {
            db,
            campaign_repo,
            combat_asset_repo,
            narration_repo,
            quest_repo,
            spreadsheet_repo,
            character_sheet_repo,
            map_repo,
            location_repo,
            npc_repo,
            combat_asset_repo,
            storage,
            backup,
            media_processor,
        }
    }
}
