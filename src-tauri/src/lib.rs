// ============================================================================
// DungeonMaster — Biblioteca Pública (Passo 46/50)
// Expõe os módulos de infraestrutura e domínio para testes de integração
// localizados em src-tauri/tests/.
// ============================================================================

pub mod error;
pub mod domain;
pub mod infrastructure;

pub use crate::infrastructure::database::{
    DatabasePool,
    campaign_repository::SqliteCampaignRepository,
    character_sheet_repository::SqliteCharacterSheetRepository,
    npc_repository::SqliteNpcRepository,
    location_repository::SqliteLocationRepository,
    quest_repository::SqliteQuestRepository,
    narration_repository::SqliteNarrationRepository,
    map_repository::SqliteMapRepository,
    combat_repository::SqliteCombatRepository,
};
pub use crate::infrastructure::backup::BackupService;
pub use crate::infrastructure::search::GlobalSearchService;
pub use crate::infrastructure::pack_manager::PackManagerImpl;
pub use crate::infrastructure::storage::StorageManager;
pub use crate::domain::pack_manager::{
    ExportCampaignDmpackCommand, ImportCampaignDmpackCommand, InspectDmpackCommand,
};
