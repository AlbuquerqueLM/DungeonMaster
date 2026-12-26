// ============================================================================
// DungeonMaster — Infraestrutura: Configurações (Passo 42/50)
// Implementação de repositório de configurações e coletor de mídia órfã.
// ============================================================================

use crate::error::AppError;
use crate::infrastructure::storage::StorageManager;
use std::sync::Arc;
use tokio::sync::Mutex;

/// Repositório de configurações do sistema.
#[derive(Debug, Clone)]
pub struct SettingsRepository {
    storage: Arc<StorageManager>,
}

impl SettingsRepository {
    pub fn new(storage: Arc<StorageManager>) -> Self {
        Self { storage }
    }

    pub async fn get_setting(&self, _key: &str) -> Result<Option<String>, AppError> {
        Ok(None)
    }

    pub async fn set_setting(&self, _key: &str, _value: &str) -> Result<(), AppError> {
        Ok(())
    }
}

/// Coletor de mídia órfã (arquivos de mídia não referenciados).
#[derive(Debug, Clone)]
pub struct MediaGarbageCollectorService {
    storage: Arc<StorageManager>,
}

impl MediaGarbageCollectorService {
    pub fn new(storage: Arc<StorageManager>) -> Self {
        Self { storage }
    }

    pub async fn scan_and_clean(&self) -> Result<(), AppError> {
        Ok(())
    }
}
