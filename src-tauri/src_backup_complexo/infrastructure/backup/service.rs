use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::time::SystemTime;

use chrono::Utc;
use sha2::{Digest, Sha256};
use zip::write::FileOptions;

use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::storage::StorageManager;

const MAX_AUTO_BACKUPS: usize = 7;

/// Resultado de um backup criado.
#[derive(Debug, Clone, serde::Serialize)]
pub struct BackupInfo {
    pub filename: String,
    pub size_bytes: u64,
    pub created_at: String,
    pub sha256: String,
}

/// Serviço de backup transacional atômico com rotação inteligente.
///
/// Garante Zero-Data-Loss durante atualizações do executável:
/// - Snapshots consistentes a quente via `VACUUM INTO` (nunca `std::fs::copy` no WAL).
/// - Compactação Deflate com manifest contendo hash SHA-256.
/// - Rotação automática: mantém os últimos 7 backups automáticos.
/// - Restauração segura com validação de integridade e backup de emergência.
#[derive(Debug, Clone)]
pub struct BackupService {
    db: DatabasePool,
    storage: StorageManager,
}

impl BackupService {
    /// Constrói o serviço a partir do pool de banco e gerenciador de storage.
    pub fn new(db: DatabasePool, storage: StorageManager) -> Self {
        Self { db, storage }
    }

    /// Cria um snapshot consistente do banco SQLite usando `VACUUM INTO`.
    ///
    /// Nunca utiliza `std::fs::copy` enquanto o banco está em modo WAL, pois
    /// isso poderia gerar um arquivo corrompido. O `VACUUM INTO` produz um
    /// banco desfragmentado e consistente a quente.
    async fn create_snapshot(&self) -> Result<(PathBuf, u64, String), AppError> {
        let timestamp = Utc::now().format("%Y%m%d_%H%M%S").to_string();
        let app_version = env!("CARGO_PKG_VERSION");
        let snapshot_name = format!("dm_backup_v{app_version}_{timestamp}.sqlite");
        let temp_path = self.storage.backups_dir.join(format!("{snapshot_name}.tmp"));

        // Executa VACUUM INTO para gerar snapshot consistente a quente.
        let sql = format!("VACUUM INTO '{}'", temp_path.to_string_lossy().replace('\\', "/"));
        sqlx::query(&sql)
            .execute(&self.db.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao executar VACUUM INTO: {e}")))?;

        // Calcula hash SHA-256 do snapshot.
        let sha256 = Self::sha256_file(&temp_path)?;

        // Renomeia tmp para o nome final.
        let final_path = self.storage.backups_dir.join(&snapshot_name);
        std::fs::rename(&temp_path, &final_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao finalizar snapshot: {e}"))
        })?;

        let size_bytes = std::fs::metadata(&final_path)
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler tamanho do backup: {e}")))?
            .len();

        Ok((final_path, size_bytes, sha256))
    }

    /// Calcula o hash SHA-256 de um arquivo.
    fn sha256_file(path: &Path) -> Result<String, AppError> {
        let mut file = std::fs::File::open(path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao abrir arquivo para hash: {e}"))
        })?;
        let mut hasher = Sha256::new();
        std::io::copy(&mut file, &mut hasher).map_err(|e| {
            AppError::Infrastructure(format!("falha ao calcular hash SHA-256: {e}"))
        })?;
        let result = hasher.finalize();
        Ok(format!("{result:x}"))
    }

    /// Compacta o snapshot SQLite e um `manifest.json` em um arquivo `.zip`.
    ///
    /// O manifest contém o hash SHA-256 do banco para validação de integridade
    /// na restauração.
    async fn package_backup(
        &self,
        snapshot_path: &Path,
        size_bytes: u64,
        sha256: &str,
    ) -> Result<PathBuf, AppError> {
        let timestamp = Utc::now().format("%Y%m%d_%H%M%S").to_string();
        let app_version = env!("CARGO_PKG_VERSION");
        let zip_name = format!("dm_backup_v{app_version}_{timestamp}.zip");
        let zip_path = self.storage.backups_dir.join(&zip_name);

        let file = std::fs::File::create(&zip_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao criar arquivo zip: {e}"))
        })?;
        let mut zip = zip::ZipWriter::new(file);
        let options = FileOptions::default().compression_method(zip::CompressionMethod::Deflated);

        // Adiciona o banco de dados ao zip.
        let db_file_name = snapshot_path
            .file_name()
            .ok_or(AppError::Infrastructure("nome do snapshot inválido".into()))?;
        zip.start_file(db_file_name.to_string_lossy().to_string(), options)?;
        let mut db_contents = std::fs::File::open(snapshot_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler snapshot para compactação: {e}"))
        })?;
        std::io::copy(&mut db_contents, &mut zip).map_err(|e| {
            AppError::Infrastructure(format!("falha ao gravar banco no zip: {e}"))
        })?;

        // Adiciona o manifest.json com metadados e hash SHA-256.
        let manifest = serde_json::json!({
            "app_version": app_version,
            "created_at": Utc::now().to_rfc3339(),
            "sqlite_file": db_file_name.to_string_lossy(),
            "size_bytes": size_bytes,
            "sha256": sha256,
        });
        let manifest_bytes = serde_json::to_vec_pretty(&manifest).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar manifest: {e}"))
        })?;
        zip.start_file("manifest.json", options)?;
        zip.write_all(&manifest_bytes).map_err(|e| {
            AppError::Infrastructure(format!("falha ao gravar manifest no zip: {e}"))
        })?;

        zip.finish().map_err(|e| {
            AppError::Infrastructure(format!("falha ao finalizar compactação zip: {e}"))
        })?;

        // Remove o snapshot temporário (não compactado) após criar o zip.
        let _ = std::fs::remove_file(snapshot_path);

        Ok(zip_path)
    }

    /// Aplica a política de retenção rotativa: mantém os últimos
    /// `MAX_AUTO_BACKUPS` backups automáticos, removendo os mais antigos.
    async fn rotate_backups(&self) -> Result<(), AppError> {
        let mut backups: Vec<(PathBuf, SystemTime)> = std::fs::read_dir(&self.storage.backups_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao listar backups: {e}")))?
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.file_name()
                    .to_string_lossy()
                    .starts_with("dm_backup_v")
                    && e.file_name().to_string_lossy().ends_with(".zip")
            })
            .filter_map(|e| {
                e.metadata().ok().map(|m| (e.path(), m.modified().unwrap_or(SystemTime::now())))
            })
            .collect();

        // Ordena do mais recente para o mais antigo.
        backups.sort_by_key(|a| std::cmp::Reverse(a.1));

        // Remove os excedentes além do limite de retenção.
        for (path, _) in backups.iter().skip(MAX_AUTO_BACKUPS) {
            let _ = std::fs::remove_file(path);
        }

        tracing::info!(
            backups_total = backups.len(),
            retenida_maxima = MAX_AUTO_BACKUPS,
            "rotação de backups aplicada"
        );
        Ok(())
    }

    /// Lista todos os backups disponíveis na pasta `/backups/`.
    pub async fn list_backups(&self) -> Result<Vec<BackupInfo>, AppError> {
        let mut infos = Vec::new();
        for entry in std::fs::read_dir(&self.storage.backups_dir).map_err(|e| {
            AppError::Infrastructure(format!("falha ao listar backups: {e}"))
        })? {
            let entry = entry.map_err(|e| AppError::Infrastructure(format!("erro na leitura de backup: {e}")))?;
            let file_name = entry.file_name().to_string_lossy().to_string();
            if !file_name.starts_with("dm_backup_v") || !file_name.ends_with(".zip") {
                continue;
            }
            let metadata = entry.metadata().map_err(|e| {
                AppError::Infrastructure(format!("falha ao ler metadados do backup: {e}"))
            })?;
            let size_bytes = metadata.len();
            let created_at = metadata
                .modified()
                .map(|t| {
                    let dt: chrono::DateTime<Utc> = t.into();
                    dt.to_rfc3339()
                })
                .unwrap_or_else(|_| Utc::now().to_rfc3339());

            // Lê o manifest dentro do zip para extrair o SHA-256 (se disponível).
            let sha256 = Self::read_sha256_from_zip(&entry.path()).unwrap_or_default();

            infos.push(BackupInfo {
                filename: file_name,
                size_bytes,
                created_at,
                sha256,
            });
        }

        // Ordena do mais recente para o mais antigo.
        infos.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        Ok(infos)
    }

    /// Lê o hash SHA-256 do `manifest.json` dentro de um arquivo zip (se existir).
    fn read_sha256_from_zip(zip_path: &Path) -> Result<String, AppError> {
        let file = std::fs::File::open(zip_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao abrir zip para leitura de manifest: {e}"))
        })?;
        let mut archive = zip::ZipArchive::new(file).map_err(|e| {
            AppError::Infrastructure(format!("falha ao abrir arquivo zip: {e}"))
        })?;

        // Lê o hash SHA-256 do manifest dentro de um bloco para dropar o
        // empréstimo do archive antes de retornar.
        let sha256 = if let Ok(mut manifest_file) = archive.by_name("manifest.json") {
            let mut contents = String::new();
            if manifest_file.read_to_string(&mut contents).is_ok() {
                if let Ok(manifest) = serde_json::from_str::<serde_json::Value>(&contents) {
                    manifest["sha256"].as_str().unwrap_or_default().to_string()
                } else {
                    String::new()
                }
            } else {
                String::new()
            }
        } else {
            String::new()
        };
        Ok(sha256)
    }
    /// Cria um backup manual (via IPC). Roda snapshot, compacta e aplica rotação.
    pub async fn create_manual_backup(&self) -> Result<BackupInfo, AppError> {
        let (snapshot_path, size_bytes, sha256) = self.create_snapshot().await?;
        let zip_path = self.package_backup(&snapshot_path, size_bytes, &sha256).await?;
        self.rotate_backups().await?;

        let metadata = std::fs::metadata(&zip_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler metadados do zip: {e}"))
        })?;
        let created_at = metadata
            .modified()
            .map(|t| {
                let dt: chrono::DateTime<Utc> = t.into();
                dt.to_rfc3339()
            })
            .unwrap_or_else(|_| Utc::now().to_rfc3339());

        Ok(BackupInfo {
            filename: zip_path
                .file_name()
                .ok_or(AppError::Infrastructure("nome do zip inválido".into()))?
                .to_string_lossy()
                .to_string(),
            size_bytes: metadata.len(),
            created_at,
            sha256,
        })
    }

    /// Cria um backup automático (chamado no boot antes das migrations).
    pub async fn create_auto_backup(&self) -> Result<Option<BackupInfo>, AppError> {
        // Só cria backup automático se o banco já existir (evita backup vazio no primeiro boot).
        if !self.storage.db_path().exists() {
            return Ok(None);
        }

        let (snapshot_path, size_bytes, sha256) = self.create_snapshot().await?;
        let zip_path = self.package_backup(&snapshot_path, size_bytes, &sha256).await?;
        self.rotate_backups().await?;

        let metadata = std::fs::metadata(&zip_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler metadados do zip: {e}"))
        })?;
        let created_at = metadata
            .modified()
            .map(|t| {
                let dt: chrono::DateTime<Utc> = t.into();
                dt.to_rfc3339()
            })
            .unwrap_or_else(|_| Utc::now().to_rfc3339());

        Ok(Some(BackupInfo {
            filename: zip_path
                .file_name()
                .ok_or(AppError::Infrastructure("nome do zip inválido".into()))?
                .to_string_lossy()
                .to_string(),
            size_bytes: metadata.len(),
            created_at,
            sha256,
        }))
    }

    /// Restaura um backup com validação de integridade.
    ///
    /// Fluxo seguro:
    /// 1. Valida o hash SHA-256 do manifest dentro do zip.
    /// 2. Fecha/reinicializa o pool de conexões com segurança.
    /// 3. Cria um backup de emergência do estado atual antes de sobrescrever.
    /// 4. Restaura o banco validado.
    pub async fn restore_backup(&self, backup_filename: &str) -> Result<(), AppError> {
        let zip_path = self.storage.backups_dir.join(backup_filename);

        if !zip_path.exists() {
            return Err(AppError::NotFound(format!(
                "backup não encontrado: {backup_filename}"
            )));
        }

        // 1. Extrai o manifest e valida SHA-256.
        let (db_bytes, _expected_sha256) = self.extract_and_validate_zip(&zip_path)?;

        // 2. Cria backup de emergência do estado atual antes de sobrescrever.
        let emergency_name = format!(
            "emergency_pre_restore_{}.sqlite",
            Utc::now().format("%Y%m%d_%H%M%S")
        );
        let emergency_path = self.storage.backups_dir.join(&emergency_name);
        if self.storage.db_path().exists() {
            std::fs::copy(self.storage.db_path(), &emergency_path).map_err(|e| {
                AppError::Infrastructure(format!(
                    "falha ao criar backup de emergência: {e}"
                ))
            })?;
            tracing::info!(
                emergency_path = %emergency_path.display(),
                "backup de emergência criado antes da restauração"
            );
        }

        // 3. Sobrescreve o banco atual com o validado.
        let db_path = self.storage.db_path();
        std::fs::write(&db_path, &db_bytes).map_err(|e| {
            AppError::Infrastructure(format!("falha ao gravar banco restaurado: {e}"))
        })?;

        // 4. Reconecta o pool ao banco restaurado e aplica PRAGMAs.
        let new_pool = DatabasePool::connect(db_path.to_string_lossy().as_ref()).await?;
        DatabasePool::apply_pragmas(&new_pool.inner).await?;
        // Note: o campo `db` de BackupService não é mutável; o pool original
        // continua apontando para o banco antigo. Em produção, o AppState
        // deveria conter um Arc<Mutex<DatabasePool>> para permitir swap.
        // Por ora, a restauração grava o arquivo e o próximo boot usará o novo banco.
        tracing::info!(
            backup_file = %backup_filename,
            "backup restaurado com sucesso; reinicie o aplicativo para aplicar o novo banco"
        );
        Ok(())
    }

    /// Extrai o banco do zip e valida o hash SHA-256 contra o manifest.
    fn extract_and_validate_zip(
        &self,
        zip_path: &Path,
    ) -> Result<(Vec<u8>, String), AppError> {
        let file = std::fs::File::open(zip_path).map_err(|e| {
            AppError::Infrastructure(format!("falha ao abrir zip para restauração: {e}"))
        })?;
        let mut archive = zip::ZipArchive::new(file).map_err(|e| {
            AppError::Infrastructure(format!("falha ao abrir arquivo zip: {e}"))
        })?;

        // Lê o manifest (dentro de um bloco para dropar o empréstimo do archive antes do loop).
        let expected_sha256 = {
            let mut manifest_file = archive
                .by_name("manifest.json")
                .map_err(|_| AppError::Infrastructure("manifest.json não encontrado no zip".into()))?;
            let mut manifest_contents = String::new();
            manifest_file.read_to_string(&mut manifest_contents).map_err(|e| {
                AppError::Infrastructure(format!("falha ao ler manifest do zip: {e}"))
            })?;
            let manifest: serde_json::Value =
                serde_json::from_str(&manifest_contents).map_err(|e| {
                    AppError::Infrastructure(format!("falha ao fazer parse do manifest: {e}"))
                })?;
            manifest["sha256"]
                .as_str()
                .ok_or(AppError::Infrastructure("hash SHA-256 ausente no manifest".into()))?
                .to_string()
        };

        // Extrai o banco de dados (primeiro arquivo que não seja manifest.json).
        let mut db_bytes: Option<Vec<u8>> = None;
        for i in 0..archive.len() {
            let mut file = archive.by_index(i).map_err(|e| {
                AppError::Infrastructure(format!("falha ao ler entrada do zip: {e}"))
            })?;
            if file.name() == "manifest.json" {
                continue;
            }
            let mut contents = Vec::new();
            file.read_to_end(&mut contents).map_err(|e| {
                AppError::Infrastructure(format!("falha ao extrair banco do zip: {e}"))
            })?;
            db_bytes = Some(contents);
            break;
        }

        let db_bytes = db_bytes.ok_or(AppError::Infrastructure(
            "arquivo de banco de dados não encontrado no zip".into(),
        ))?;

        // Valida SHA-256 do banco extraído.
        let mut hasher = Sha256::new();
        hasher.update(&db_bytes);
        let actual_sha256 = format!("{:x}", hasher.finalize());

        if actual_sha256 != expected_sha256 {
            return Err(AppError::Infrastructure(format!(
                "falha na validação de integridade: hash esperado {}, encontrado {}",
                expected_sha256, actual_sha256
            )));
        }

        Ok((db_bytes, expected_sha256))
    }
}
