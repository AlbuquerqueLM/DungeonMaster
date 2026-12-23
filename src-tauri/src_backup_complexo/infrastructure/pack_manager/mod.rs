// ============================================================================
// DungeonMaster — Infrastructure: Empacotador de Campanhas (.dmpack) (Passo 41/50)
// Registro dos submódulos de infraestrutura do pack_manager.
// ============================================================================

pub mod dmpack_format;
pub mod exporter;
pub mod importer;
pub mod pack_manager;

pub use pack_manager::PackManagerImpl;
