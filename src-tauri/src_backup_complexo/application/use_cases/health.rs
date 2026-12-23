use crate::error::AppError;

/// Caso de uso: obter telemetria de saúde do sistema anfitrião.
///
/// A agregação final (caminho AppData, WAL, migration, tamanho) é montada
/// diretamente no comando IPC de apresentação (`presentation::commands`).
#[allow(dead_code)]
pub async fn get_system_health() -> Result<SystemInfoDto, AppError> {
    Ok(SystemInfoDto {
        ok: true,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
    })
}

#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct SystemInfoDto {
    pub ok: bool,
    pub app_version: String,
}
