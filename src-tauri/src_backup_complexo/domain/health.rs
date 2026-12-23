use serde::Serialize;

/// Telemetria de saúde do runtime e do SO anfitrião.
///
/// Reservado para consumo pleno nas próximas etapas (uso direto via comando IPC
/// expandido em `presentation::commands`).
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize)]
pub struct SystemInfo {
    pub app_version: String,
    pub os_arch: String,
    pub os_family: String,
    pub available_memory_mb: u64,
    pub tokio_runtime: bool,
}
