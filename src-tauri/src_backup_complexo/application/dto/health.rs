use serde::Serialize;

/// Resposta padronizada de health check da camada de aplicação.
///
/// Agora inclui telemetria do armazenamento isolado e do banco SQLite.
#[derive(Debug, Clone, Serialize)]
pub struct HealthResponse {
    pub ok: bool,
    pub data: SystemInfo,
}

/// Telemetria de saúde do runtime, SO, armazenamento e banco de dados.
#[derive(Debug, Clone, Serialize)]
pub struct SystemInfo {
    pub app_version: String,
    pub os_arch: String,
    pub os_family: String,
    pub available_memory_mb: u64,
    pub tokio_runtime: bool,
    // Armazenamento isolado (Passo 02/50)
    pub app_data_path: String,
    pub db_path: String,
    // Banco de dados (Passo 02/50)
    pub sqlite_wal_mode: bool,
    pub last_migration_version: Option<String>,
    pub db_size_bytes: u64,
}
