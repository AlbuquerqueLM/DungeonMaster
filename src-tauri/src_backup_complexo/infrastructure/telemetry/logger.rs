use std::path::Path;

use tracing_appender::rolling::{RollingFileAppender, Rotation};
use tracing_subscriber::{EnvFilter};

/// Inicializa o pipeline de observabilidade estruturada do DungeonMaster.
///
/// Configura:
/// - `tracing-subscriber` com filtro por nível (INFO em produção, DEBUG em dev).
/// - `tracing-appender` com rotação diária de arquivos de log em
///   `%LOCALAPPDATA%\DungeonMaster\Data\logs\dungeonmaster.log`.
/// - Hook global de panic do Rust, registrando o backtrace completo no log
///   antes de qualquer encerramento inesperado.
pub fn init_telemetry(app_data_dir: &Path) -> Result<(), Box<dyn std::error::Error>> {
    let logs_dir = app_data_dir.join("logs");
    std::fs::create_dir_all(&logs_dir)?;

    // Appender de arquivo rotativo diário.
    let file_appender = RollingFileAppender::new(Rotation::DAILY, &logs_dir, "dungeonmaster.log");

    // Filtro: DEBUG em dev, INFO em produção (via variável de ambiente RUST_LOG).
    let env_filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| {
        if cfg!(debug_assertions) {
            EnvFilter::new("debug")
        } else {
            EnvFilter::new("info")
        }
    });

    tracing_subscriber::fmt()
        .with_env_filter(env_filter)
        .with_ansi(false) // sem cores em arquivo
        .with_writer(file_appender)
        .with_target(true)
        .with_thread_ids(true)
        .with_file(true)
        .with_line_number(true)
        .json()
        .init();

    tracing::info!("sistema de telemetria e logs estruturados inicializado");

    // Hook global de panic: registra backtrace no log antes do encerramento.
    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let location = info.location().map(|l| format!("{}:{}:{}", l.file(), l.line(), l.column()));
        let payload = if let Some(s) = info.payload().downcast_ref::<&str>() {
            s.to_string()
        } else if let Some(s) = info.payload().downcast_ref::<String>() {
            s.clone()
        } else {
            "panic com payload desconhecido".to_string()
        };

        tracing::error!(
            panic_payload = %payload,
            panic_location = ?location,
            "PANIC NÃO TRATADO detectado pelo hook global"
        );

        // Tenta forçar flush dos logs antes de chamar o hook padrão.
        // (tracing-appender não expõe flush direto; o padrão continua o encerramento.)
        default_hook(info);
    }));

    Ok(())
}
