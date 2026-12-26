use serde::Serialize;

use crate::infrastructure::backup::BackupInfo;

/// Resposta do comando IPC `get_app_diagnostics`.
#[derive(Debug, Clone, Serialize)]
pub struct AppDiagnostics {
    pub build_version: String,
    pub install_path: String,
    pub data_path: String,
    pub db_path: String,
    pub sqlite_wal_mode: bool,
    pub last_migration_version: Option<String>,
    pub db_size_bytes: u64,
    pub available_backups: Vec<BackupInfo>,
    pub recent_logs: Vec<String>,
}

/// Resultado da abertura da pasta de dados.
#[derive(Debug, Clone, Serialize)]
pub struct OpenDataFolderResult {
    pub opened: bool,
    pub path: String,
}
