use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::SqlitePool;

use crate::error::AppError;

/// Wrapper do pool de conexões SQLite com tuning de alta concorrência e
/// telemetria de desempenho (Passo 44/50).
#[derive(Debug, Clone)]
pub struct DatabasePool {
    pub inner: SqlitePool,
    /// Tempos de execução de queries para diagnóstico de performance.
    pub query_timings: Arc<Mutex<HashMap<String, QueryTimingInfo>>>,
}

/// Informação de tempo de uma query individual.
#[derive(Debug, Clone, Default)]
pub struct QueryTimingInfo {
    pub count: u64,
    pub total_ms: f64,
    pub max_ms: f64,
    pub last_ms: f64,
}

impl QueryTimingInfo {
    pub fn avg_ms(&self) -> f64 {
        if self.count == 0 { 0.0 } else { self.total_ms / self.count as f64 }
    }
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

        Ok(Self { inner: pool, query_timings: Mutex::new(HashMap::new()) })
    }

    /// Registra o tempo de execução de uma query para diagnóstico de performance.
    /// Chamado pelos repositórios após operações de escrita frequente
    /// (save_narration_canvas_state, save_spreadsheet_data, move_combatant_token).
    pub fn record_query_timing(&self, query_name: &str, duration_ms: f64) {
        let mut timings = self.query_timings.lock().unwrap();
        let entry = timings
            .entry(query_name.to_string())
            .or_insert_with(QueryTimingInfo::default);
        entry.count += 1;
        entry.total_ms += duration_ms;
        entry.last_ms = duration_ms;
        if duration_ms > entry.max_ms {
            entry.max_ms = duration_ms;
        }
    }

    /// Retorna diagnóstico de todas as queries registradas.
    pub fn get_query_diagnostics(&self) -> Vec<(String, QueryTimingInfo)> {
        let timings = self.query_timings.lock().unwrap();
        timings.iter().map(|(k, v)| (k.clone(), v.clone())).collect()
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

    /// Executa PRAGMA wal_checkpoint(TRUNCATE) para consolidar o arquivo -wal
    /// diretamente no banco principal dungeonmaster.sqlite.
    /// Chamado no encerramento gracioso (Passo 45/50).
    pub async fn wal_checkpoint_truncate(&self) -> Result<(), AppError> {
        let row: (i64, i64, i64) = sqlx::query_as("PRAGMA wal_checkpoint(TRUNCATE);")
            .fetch_one(&self.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao executar wal_checkpoint(TRUNCATE): {e}")))?;
        tracing::info!(
            "wal_checkpoint(TRUNCATE): busy={} logged={} checkpointed={}",
            row.0, row.1, row.2
        );
        Ok(())
    }
}
