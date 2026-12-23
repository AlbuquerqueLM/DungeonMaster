use crate::error::AppError;

/// Gerenciador de filesystem (reserva para etapas futuras: mapas 16k, assets, exportações).
#[allow(dead_code)]
pub struct FilesystemManager;

#[allow(dead_code)]
impl FilesystemManager {
    pub async fn base_dir() -> Result<std::path::PathBuf, AppError> {
        Ok(std::env::current_dir()?)
    }
}
