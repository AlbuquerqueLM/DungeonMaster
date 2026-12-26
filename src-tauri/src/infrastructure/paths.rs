/// Resolvedor de caminhos do sistema operacional (reserva).
#[allow(dead_code)]
pub struct PathResolver;

#[allow(dead_code)]
impl PathResolver {
    pub fn app_data_dir() -> std::path::PathBuf {
        std::env::current_dir().unwrap_or_default()
    }
}
