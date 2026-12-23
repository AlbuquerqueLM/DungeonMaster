// ============================================================================
// DungeonMaster — Repositório de Configurações (Passo 39/50)
// Implementação de persistência de configurações globais (JSON) e serviço de
// limpeza de mídia órfã (MediaGarbageCollectorService).
// ============================================================================

use crate::domain::settings::{
    ApplySettingsCommand, ApplySettingsResponse, GetSettingsCommand, GetSettingsResponse,
    OpenDataFolderCommand, OpenDataFolderResponse, ScanOrphanMediaCommand,
    ScanOrphanMediaResponse,
};
use crate::error::AppError;
use crate::infrastructure::storage::StorageManager;
use async_trait::async_trait;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Arc;

/// Nome do arquivo de configurações persistido no diretório de dados do usuário.
const APP_SETTINGS_FILENAME: &str = "app_settings.json";

/// Repositório de configurações — persistência em JSON + garbage collector de mídia.
#[derive(Debug, Clone)]
pub struct SettingsRepository {
    storage: Arc<StorageManager>,
}

impl SettingsRepository {
    pub fn new(storage: Arc<StorageManager>) -> Self {
        Self { storage }
    }

    /// Caminho completo do arquivo app_settings.json.
    fn settings_path(&self) -> PathBuf {
        self.storage.app_data_dir.join(APP_SETTINGS_FILENAME)
    }

    /// Carrega configurações do disco ou retorna defaults se não existir.
    fn load_settings_from_disk(&self) -> Result<crate::domain::settings::AppSettings, AppError> {
        let path = self.settings_path();
        if !path.exists() {
            return Ok(crate::domain::settings::AppSettings::default());
        }
        let content = std::fs::read_to_string(&path)
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler app_settings.json: {e}")))?;
        let settings: crate::domain::settings::AppSettings = serde_json::from_str(&content)
            .map_err(|e| AppError::Infrastructure(format!("falha ao fazer parse de app_settings.json: {e}")))?;
        Ok(settings)
    }

    /// Salva configurações no disco.
    fn save_settings_to_disk(&self, settings: &crate::domain::settings::AppSettings) -> Result<(), AppError> {
        let path = self.settings_path();
        let content = serde_json::to_string_pretty(settings)
            .map_err(|e| AppError::Infrastructure(format!("falha ao serializar app_settings.json: {e}")))?;
        std::fs::write(&path, content)
            .map_err(|e| AppError::Infrastructure(format!("falha ao gravar app_settings.json: {e}")))?;
        Ok(())
    }

    /// Coleta todos os caminhos de mídia referenciados nas tabelas do SQLite.
    async fn collect_referenced_media_paths(&self, db: &crate::infrastructure::database::DatabasePool) -> Result<HashSet<String>, AppError> {
        let mut referenced: HashSet<String> = HashSet::new();

        // campaigns.cover_image_path
        if let Ok(rows) = sqlx::query("SELECT cover_image_path FROM campaigns WHERE cover_image_path IS NOT NULL AND cover_image_path != ''")
            .fetch_all(db)
            .await
        {
            for row in rows {
                if let Some(path) = row.try_get::<Option<String>, _>("cover_image_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
            }
        }

        // character_sheets.portrait_path, character_sheets.token_path
        if let Ok(rows) = sqlx::query("SELECT portrait_path, token_path FROM character_sheets WHERE portrait_path IS NOT NULL AND portrait_path != '' OR token_path IS NOT NULL AND token_path != ''")
            .fetch_all(db)
            .await
        {
            for row in rows {
                if let Some(path) = row.try_get::<Option<String>, _>("portrait_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
                if let Some(path) = row.try_get::<Option<String>, _>("token_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
            }
        }

        // maps.image_path
        if let Ok(rows) = sqlx::query("SELECT image_path FROM maps WHERE image_path IS NOT NULL AND image_path != ''")
            .fetch_all(db)
            .await
        {
            for row in rows {
                if let Some(path) = row.try_get::<Option<String>, _>("image_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
            }
        }

        // assets_library.file_path, assets_library.thumbnail_path
        if let Ok(rows) = sqlx::query("SELECT file_path, thumbnail_path FROM assets_library WHERE file_path IS NOT NULL AND file_path != '' OR thumbnail_path IS NOT NULL AND thumbnail_path != ''")
            .fetch_all(db)
            .await
        {
            for row in rows {
                if let Some(path) = row.try_get::<Option<String>, _>("file_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
                if let Some(path) = row.try_get::<Option<String>, _>("thumbnail_path").ok().flatten() {
                    if !path.is_empty() {
                        referenced.insert(path);
                    }
                }
            }
        }

        Ok(referenced)
    }

    /// Lista todos os arquivos físicos nas pastas de mídia (ignorando temporários recentes de menos de 24h).
    async fn list_physical_media_files(&self) -> Result<Vec<PathBuf>, AppError> {
        let media_dirs = vec![
            self.storage.campaigns_dir.clone(),
            self.storage.portraits_dir.clone(),
            self.storage.tokens_dir.clone(),
            self.storage.maps_dir.clone(),
            self.storage.thumbnails_dir.clone(),
        ];

        let mut files: Vec<PathBuf> = Vec::new();
        let now = std::time::SystemTime::now();

        for dir in media_dirs {
            if !dir.exists() {
                continue;
            }
            for entry in std::fs::read_dir(&dir)
                .map_err(|e| AppError::Infrastructure(format!("falha ao ler diretório de mídia {:?}: {e}", dir)))?
            {
                let entry = entry.map_err(|e| AppError::Infrastructure(format!("falha na leitura de entrada de mídia: {e}")))?;
                let path = entry.path();
                if path.is_file() {
                    // Ignora arquivos temporários recentes de menos de 24h
                    if let Ok(metadata) = path.metadata() {
                        if let Ok(modified) = metadata.modified() {
                            if let Ok(elapsed) = now.duration_since(modified) {
                                if elapsed.as_secs() < 86400 {
                                    continue; // arquivo muito recente, pode ser temporário
                                }
                            }
                        }
                    }
                    files.push(path);
                }
            }
        }

        Ok(files)
    }

    /// Converte um caminho físico de arquivo para um caminho relativo dentro da pasta de mídia,
    /// para comparação com os caminhos armazenados no banco de dados.
    fn physical_path_to_referenced_key(&self, physical_path: &Path) -> Option<String> {
        let media_dirs = vec![
            &self.storage.campaigns_dir,
            &self.storage.portraits_dir,
            &self.storage.tokens_dir,
            &self.storage.maps_dir,
            &self.storage.thumbnails_dir,
        ];

        for media_dir in media_dirs {
            if let Ok(relative) = physical_path.strip_prefix(media_dir) {
                return Some(relative.to_string_lossy().to_string());
            }
        }
        None
    }
}

#[async_trait]
impl crate::domain::settings::repository::SettingsRepository for SettingsRepository {
    async fn apply_settings(
        &self,
        input: ApplySettingsCommand,
    ) -> Result<ApplySettingsResponse, AppError> {
        self.save_settings_to_disk(&input.settings)?;
        Ok(ApplySettingsResponse {
            success: true,
            message: "Configurações aplicadas com sucesso".to_string(),
        })
    }

    async fn get_settings(
        &self,
        _input: GetSettingsCommand,
    ) -> Result<GetSettingsResponse, AppError> {
        let settings = self.load_settings_from_disk()?;
        Ok(GetSettingsResponse { settings })
    }

    async fn open_data_folder(
        &self,
        _input: OpenDataFolderCommand,
    ) -> Result<OpenDataFolderResponse, AppError> {
        let path = self.storage.app_data_dir.clone();
        let path_str = path.to_string_lossy().to_string();

        // Abre a pasta no explorador de arquivos do SO.
        #[cfg(target_os = "windows")]
        {
            let _ = std::process::Command::new("explorer").arg(&path_str).spawn();
        }
        #[cfg(target_os = "macos")]
        {
            let _ = std::process::Command::new("open").arg(&path_str).spawn();
        }
        #[cfg(target_os = "linux")]
        {
            let _ = std::process::Command::new("xdg-open").arg(&path_str).spawn();
        }

        Ok(OpenDataFolderResponse {
            success: true,
            path: path_str,
            message: "Pasta de dados aberta no explorador".to_string(),
        })
    }

    async fn scan_orphan_media(
        &self,
        input: ScanOrphanMediaCommand,
    ) -> Result<ScanOrphanMediaResponse, AppError> {
        // Precisamos do pool de banco de dados para consultar caminhos referenciados.
        // O SettingsRepository não tem acesso direto ao DatabasePool, então usamos
        // o AppState via contexto. Como este método é chamado via use case, vamos
        // buscar o pool através de um contexto externo.
        //
        // Como não temos acesso direto ao DatabasePool aqui, vamos retornar um erro
        // informando que o serviço precisa ser inicializado com o pool.
        // A implementação real injetará o pool via AppState.
        let _ = input;
        Err(AppError::Infrastructure(
            "MediaGarbageCollector requer DatabasePool. Use SettingsUseCase com AppState.".to_string(),
        ))
    }
}

/// Serviço de garbage collector de mídia órfã — encapsula a lógica de varredura
/// com acesso ao DatabasePool para consultar caminhos referenciados.
pub struct MediaGarbageCollectorService {
    storage: Arc<StorageManager>,
    db: Arc<crate::infrastructure::database::DatabasePool>,
}

impl MediaGarbageCollectorService {
    pub fn new(storage: Arc<StorageManager>, db: Arc<crate::infrastructure::database::DatabasePool>) -> Self {
        Self { storage, db }
    }

    /// Executa a varredura de mídia órfã. Se dry_run for true, apenas lista;
    /// caso contrário, remove os arquivos órfãos fisicamente.
    pub async fn scan_and_clean(&self, dry_run: bool) -> Result<ScanOrphanMediaResponse, AppError> {
        // 1. Coleta caminhos referenciados no banco de dados.
        let referenced = self.collect_referenced_media_paths(&self.db).await?;

        // 2. Lista arquivos físicos nas pastas de mídia.
        let physical_files = self.list_physical_media_files().await?;

        // 3. Identifica arquivos órfãos (físicos mas não referenciados).
        let mut orphan_paths: Vec<String> = Vec::new();
        let mut bytes_recoverable: u64 = 0;

        for physical_path in &physical_files {
            let relative_key = self.physical_path_to_referenced_key(physical_path);
            if let Some(key) = &relative_key {
                if !referenced.contains(key) {
                    // Arquivo órfão encontrado.
                    if let Ok(metadata) = physical_path.metadata() {
                        bytes_recoverable += metadata.len();
                    }
                    orphan_paths.push(physical_path.to_string_lossy().to_string());

                    // Se não é dry run, remove o arquivo.
                    if !dry_run {
                        let _ = std::fs::remove_file(physical_path);
                    }
                }
            }
        }

        // Ordena os caminhos para saída determinística.
        orphan_paths.sort();

        Ok(ScanOrphanMediaResponse {
            success: true,
            result: Some(crate::domain::settings::OrphanMediaScanResult {
                orphan_count: orphan_paths.len() as u32,
                bytes_recoverable,
                orphan_paths,
            }),
            message: if dry_run {
                format!("{} arquivo(s) órfão(s) encontrado(s). Espaço recuperável: {} bytes.", orphan_paths.len(), bytes_recoverable)
            } else {
                format!("{} arquivo(s) órfão(s) removido(s). Espaço recuperado: {} bytes.", orphan_paths.len(), bytes_recoverable)
            },
        })
    }
}