use std::time::Duration;

use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;

use crate::error::AppError;

/// Wrapper do pool de conexões SQLite com tuning de alta concorrência.
#[derive(Debug, Clone)]
pub struct DatabasePool {
    pub inner: SqlitePool,
}

impl DatabasePool {
    /// Conecta ao banco SQLite em `db_path`, aplica PRAGMAs de performance e
    /// executa as migrations embutidas.
    pub async fn connect(db_path: &str) -> Result<Self, AppError> {
        let options = SqliteConnectOptions::new()
            .filename(db_path)
            .create_if_missing(true)
            .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal)
            .busy_timeout(Duration::from_millis(5000));

        let pool = SqlitePoolOptions::new()
            .max_connections(10)
            .min_connections(2)
            .acquire_timeout(Duration::from_secs(5))
            .connect_with(options)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar pool SQLite: {e}")))?;

        // PRAGMAs aplicados a cada conexão via sqlx (journal_mode e busy_timeout já
        // estão nas options; aplicamos o restante explicitamente por conexão).
        Self::apply_pragmas(&pool).await?;

        Ok(Self { inner: pool })
    }

    pub async fn apply_pragmas(pool: &SqlitePool) -> Result<(), AppError> {
        let mut conn = pool.acquire().await.map_err(|e| {
            AppError::Infrastructure(format!("falha ao adquirir conexão para PRAGMAs: {e}"))
        })?;

        let pragmas = [
            "PRAGMA journal_mode = WAL;",
            "PRAGMA synchronous = NORMAL;",
            "PRAGMA foreign_keys = ON;",
            "PRAGMA temp_store = MEMORY;",
            "PRAGMA cache_size = -64000;",
            "PRAGMA busy_timeout = 5000;",
        ];

        for pragma in pragmas {
            sqlx::query(pragma)
                .execute(&mut *conn)
                .await
                .map_err(|e| AppError::Infrastructure(format!("falha ao aplicar PRAGMA '{pragma}': {e}")))?;
        }

        // Verifica se o WAL está ativo.
        let row: (String,) = sqlx::query_as("PRAGMA journal_mode;")
            .fetch_one(&mut *conn)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler journal_mode: {e}")))?;
        if row.0.to_lowercase() != "wal" {
            return Err(AppError::Infrastructure(
                "SQLite não iniciou em modo WAL".into(),
            ));
        }

        Ok(())
    }

    /// Executa as migrations embutidas no binário (`./migrations`).
    pub async fn run_migrations(&self) -> Result<(), AppError> {
        sqlx::migrate!("./migrations")
            .run(&self.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao executar migrations: {e}")))?;
        tracing::info!("migrations do banco de dados aplicadas com sucesso");
        Ok(())
    }

    /// Retorna a versão da última migration aplicada (consulta à tabela de controle
    /// do sqlx) ou `None` se não houver registro.
    pub async fn last_migration_version(&self) -> Result<Option<String>, AppError> {
        let row: Option<(String,)> = sqlx::query_as("SELECT version FROM schema_version ORDER BY version DESC LIMIT 1;")
            .fetch_optional(&self.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler versão do schema: {e}")))?;
        Ok(row.map(|r| r.0))
    }

    /// Retorna o tamanho atual do arquivo do banco em bytes.
    pub async fn db_size_bytes(&self, db_path: &str) -> Result<u64, AppError> {
        let metadata = std::fs::metadata(db_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler metadados do banco: {e}"))
        })?;
        Ok(metadata.len())
    }

    /// Verifica se o modo WAL está ativo no banco.
    pub async fn is_wal_mode(&self) -> Result<bool, AppError> {
        let row: (String,) = sqlx::query_as("PRAGMA journal_mode;")
            .fetch_one(&self.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler journal_mode: {e}")))?;
        Ok(row.0.to_lowercase() == "wal")
    }
}
