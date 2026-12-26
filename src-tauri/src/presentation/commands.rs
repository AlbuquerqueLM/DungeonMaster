use std::time::SystemTime;

use tauri::Manager;

use crate::app_state::AppState;
use crate::application::dto::diagnostics::{AppDiagnostics, OpenDataFolderResult};
use crate::application::dto::health::{HealthResponse, SystemInfo};
use crate::domain::rule_system::registry::RuleSystemRegistry;
use crate::domain::rule_system::types::{MovementUnit, RuleSystemDto, SystemType};
use crate::error::AppError;
use crate::infrastructure::backup::BackupInfo;
use crate::infrastructure::search::GlobalSearchService;
use crate::infrastructure::search::dto::{GlobalSearchCommand, GlobalSearchResponse};
use crate::application::character_sheet::dto::{
    AppendEvolutionLogCommand, AppendEvolutionLogResponse,
    CreateCharacterSheetCommand, CreateCharacterSheetResponse,
    DeleteCharacterSheetCommand, GetCharacterSheetResponse,
    ListCharacterSheetsResponse,
    UploadSheetPortraitCommand, UploadSheetPortraitResponse,
    UploadSheetTokenCommand, UploadSheetTokenResponse,
    UpdateCharacterSheetCommand, UpdateCharacterSheetResponse,
};
use crate::application::character_sheet::use_cases::{
    AppendEvolutionLogUseCase, CreateCharacterSheetUseCase,
    DeleteCharacterSheetUseCase, GetCharacterSheetUseCase,
    ListCharacterSheetsUseCase, UpdateCharacterSheetUseCase,
    UploadSheetPortraitUseCase, UploadSheetTokenUseCase,
};

/// Comando IPC: telemetria de saúde do sistema anfitrião, armazenamento e banco.
#[tauri::command]
pub async fn system_health_check(
    handle: tauri::AppHandle,
) -> Result<HealthResponse, AppError> {
    let state = handle.state::<AppState>();
    let app_version = env!("CARGO_PKG_VERSION").to_string();
    let os_arch = std::env::consts::ARCH.to_string();
    let os_family = std::env::consts::OS.to_string();
    let available_memory_mb = fetch_available_memory_mb().await;
    let tokio_runtime = tokio::runtime::Handle::try_current().is_ok();

    let db_path = state.storage.db_path().to_string_lossy().to_string();
    let is_wal = state.db.is_wal_mode().await.unwrap_or(false);
    let last_migration = state.db.last_migration_version().await.unwrap_or(None);
    let db_size_bytes = state.db.db_size_bytes(&db_path).await.unwrap_or(0);

    Ok(HealthResponse {
        ok: true,
        data: SystemInfo {
            app_version,
            os_arch,
            os_family,
            available_memory_mb,
            tokio_runtime,
            app_data_path: state.storage.app_data_dir.to_string_lossy().to_string(),
            db_path,
            sqlite_wal_mode: is_wal,
            last_migration_version: last_migration,
            db_size_bytes,
        },
    })
}

/// Comando IPC: cria um backup manual do banco de dados.
#[tauri::command]
pub async fn create_manual_backup(
    handle: tauri::AppHandle,
) -> Result<BackupInfo, AppError> {
    let state = handle.state::<AppState>();
    state.backup.create_manual_backup().await
}

/// Comando IPC: lista todos os backups disponíveis.
#[tauri::command]
pub async fn list_backups(handle: tauri::AppHandle) -> Result<Vec<BackupInfo>, AppError> {
    let state = handle.state::<AppState>();
    state.backup.list_backups().await
}

/// Comando IPC: restaura um backup específico.
#[tauri::command]
pub async fn restore_backup(
    handle: tauri::AppHandle,
    backup_filename: String,
) -> Result<(), AppError> {
    let state = handle.state::<AppState>();
    state.backup.restore_backup(&backup_filename).await
}

/// Comando IPC: retorna diagnósticos da aplicação para o frontend.
#[tauri::command]
pub async fn get_app_diagnostics(
    handle: tauri::AppHandle,
) -> Result<AppDiagnostics, AppError> {
    let state = handle.state::<AppState>();
    let app_version = env!("CARGO_PKG_VERSION").to_string();
    let data_path = state.storage.app_data_dir.to_string_lossy().to_string();
    let db_path = state.storage.db_path().to_string_lossy().to_string();
    let is_wal = state.db.is_wal_mode().await.unwrap_or(false);
    let last_migration = state.db.last_migration_version().await.unwrap_or(None);
    let db_size_bytes = state.db.db_size_bytes(&db_path).await.unwrap_or(0);
    let available_backups = state.backup.list_backups().await?;

    let install_path = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|p| p.to_string_lossy().to_string()))
        .unwrap_or_else(|| "desconhecido".to_string());

    let recent_logs = read_recent_logs(&state.storage.logs_dir);

    Ok(AppDiagnostics {
        build_version: app_version,
        install_path,
        data_path,
        db_path,
        sqlite_wal_mode: is_wal,
        last_migration_version: last_migration,
        db_size_bytes,
        available_backups,
        recent_logs,
    })
}

/// Comando IPC: abre a pasta de dados do usuário no gerenciador de arquivos do SO.
#[tauri::command]
pub async fn open_data_folder(
    handle: tauri::AppHandle,
) -> Result<OpenDataFolderResult, AppError> {
    let state = handle.state::<AppState>();
    let path = state.storage.app_data_dir.clone();

    #[cfg(target_os = "windows")]
    {
        let _ = std::process::Command::new("explorer").arg(&path).spawn();
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = std::process::Command::new("xdg-open").arg(&path).spawn();
    }

    Ok(OpenDataFolderResult {
        opened: true,
        path: path.to_string_lossy().to_string(),
    })
}

/// Lê as últimas linhas do arquivo de log mais recente.
fn read_recent_logs(logs_dir: &std::path::Path) -> Vec<String> {
    let mut entries: Vec<std::fs::DirEntry> = std::fs::read_dir(logs_dir)
        .ok()
        .into_iter()
        .flatten()
        .filter_map(|e| e.ok())
        .filter(|e| {
            e.file_name()
                .to_string_lossy()
                .starts_with("dungeonmaster.log")
        })
        .collect();

    entries.sort_by(|a, b| {
        let ma = a.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::now());
        let mb = b.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::now());
        mb.cmp(&ma)
    });

    if let Some(latest) = entries.first() {
        if let Ok(contents) = std::fs::read_to_string(latest.path()) {
            return contents
                .lines()
                .rev()
                .take(20)
                .map(|l| l.to_string())
                .collect();
        }
    }
    vec![]
}

async fn fetch_available_memory_mb() -> u64 {
    #[cfg(target_os = "windows")]
    {
        if let Ok(out) = std::process::Command::new("wmic")
            .args(["OS", "get", "FreePhysicalMemory", "/Format:value"])
            .output()
        {
            if let Some(value) = parse_wmic_memory(&String::from_utf8_lossy(&out.stdout)) {
                return value / 1024; // KB -> MB
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(contents) = std::fs::read_to_string("/proc/meminfo") {
            if let Some(value) = parse_proc_meminfo(&contents) {
                return value / 1024; // kB -> MB
            }
        }
    }
    0
}

#[cfg(target_os = "windows")]
fn parse_wmic_memory(text: &str) -> Option<u64> {
    for line in text.lines() {
        let line = line.trim();
        if let Some(rest) = line.strip_prefix("FreePhysicalMemory=") {
            return rest.trim().parse::<u64>().ok();
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
fn parse_proc_meminfo(text: &str) -> Option<u64> {
    for line in text.lines() {
        if let Some(rest) = line.strip_prefix("MemAvailable:") {
            let digits: String = rest.chars().filter(|c| c.is_ascii_digit()).collect();
            return digits.parse::<u64>().ok();
        }
    }
    None
}

/// Comando IPC: retorna todos os sistemas de RPG suportados com seus metadados.
#[tauri::command]
pub async fn get_supported_rule_systems() -> Result<Vec<RuleSystemDto>, AppError> {
    let registry = RuleSystemRegistry::get();
    Ok(registry.list_systems())
}

/// Comando IPC: retorna metadados detalhados de um sistema de RPG específico.
#[tauri::command]
pub async fn get_system_metadata(
    system_type: String,
) -> Result<RuleSystemDto, AppError> {
    let st: SystemType = serde_json::from_str(&format!("\"{system_type}\""))
        .map_err(|_| AppError::InvalidIpc(format!("sistema de regras inválido: {system_type}")))?;
    let registry = RuleSystemRegistry::get();
    let strategy = registry
        .get_strategy(st)
        .ok_or_else(|| AppError::NotFound(format!("sistema de regras não encontrado: {system_type}")))?;
    Ok(RuleSystemDto {
        system_type: strategy.system_type(),
        label: strategy.label().to_string(),
        health_color: strategy.get_health_resource_model().bar_color.clone(),
        icon: st.icon().to_string(),
        movement_unit: match strategy.get_movement_config().unit {
            MovementUnit::Feet => "feet".to_string(),
            MovementUnit::Meters => "meters".to_string(),
        },
        base_distance: strategy.get_movement_config().base_distance,
        vision_modes: strategy
            .get_vision_rules()
            .modes
            .iter()
            .map(|m| m.label.clone())
            .collect(),
    })
}

/// Comando IPC: busca global no índice FTS5 por campanhas, fichas, NPCs,
/// lugares, missões, narrações, planilhas e mapas.
///
/// Retorna resultados ranqueados por BM25 com snippets destacados (<mark>),
/// filtrados estritamente pelo campaign_id ativo.
#[tauri::command]
pub async fn global_search(
    handle: tauri::AppHandle,
    input: GlobalSearchCommand,
) -> Result<GlobalSearchResponse, AppError> {
    let state = handle.state::<AppState>();
    let service = GlobalSearchService::new(state.db.clone());
    let results = service
        .search(
            &input.campaign_id,
            &input.query,
            input.entity_filters.as_deref(),
            input.limit,
        )
        .await?;

    let total = results.len() as i64;

    Ok(GlobalSearchResponse { results, total })
}

/// Comando IPC: lista todas as fichas de uma campanha (filtrando por is_npc se informado).
#[tauri::command]
pub async fn list_character_sheets(
    state: tauri::AppHandle,
    campaign_id: String,
    is_npc: Option<bool>,
) -> Result<ListCharacterSheetsResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = ListCharacterSheetsUseCase::new(repo);
    use_case.execute(&campaign_id, is_npc).await
}

/// Comando IPC: obtém uma ficha por ID.
#[tauri::command]
pub async fn get_character_sheet(
    state: tauri::AppHandle,
    id: String,
) -> Result<GetCharacterSheetResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = GetCharacterSheetUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: cria uma nova ficha de personagem.
#[tauri::command]
pub async fn create_character_sheet(
    state: tauri::AppHandle,
    input: CreateCharacterSheetCommand,
) -> Result<CreateCharacterSheetResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = CreateCharacterSheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: atualiza uma ficha existente.
#[tauri::command]
pub async fn update_character_sheet(
    state: tauri::AppHandle,
    input: UpdateCharacterSheetCommand,
) -> Result<UpdateCharacterSheetResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = UpdateCharacterSheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: anexa entrada de evolução/XP à ficha.
#[tauri::command]
pub async fn append_evolution_log(
    state: tauri::AppHandle,
    input: AppendEvolutionLogCommand,
) -> Result<AppendEvolutionLogResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = AppendEvolutionLogUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: faz upload do retrato do personagem.
#[tauri::command]
pub async fn upload_sheet_portrait(
    state: tauri::AppHandle,
    input: UploadSheetPortraitCommand,
) -> Result<UploadSheetPortraitResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = UploadSheetPortraitUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: faz upload do token de batalha.
#[tauri::command]
pub async fn upload_sheet_token(
    state: tauri::AppHandle,
    input: UploadSheetTokenCommand,
) -> Result<UploadSheetTokenResponse, AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = UploadSheetTokenUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui uma ficha de personagem.
#[tauri::command]
pub async fn delete_character_sheet(
    state: tauri::AppHandle,
    input: DeleteCharacterSheetCommand,
) -> Result<(), AppError> {
    let app_state = state.state::<AppState>();
    let repo = crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository::new(
        app_state.db.clone(),
        app_state.media_processor.clone(),
    );
    let use_case = DeleteCharacterSheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: sinaliza que o frontend finalizou o flush de autosaves pendentes.
/// Chamado pelo frontend após receber o evento `app:before_close_flush`.
#[tauri::command]
pub async fn flush_pending_saves() -> Result<(), AppError> {
    // O frontend já executou PendingSaveRegistry.flushAll() antes de chamar este comando.
    // Aqui apenas confirmamos o recebimento para que o backend possa prosseguir com
    // o wal_checkpoint e encerramento gracioso.
    tracing::info!("flush_pending_saves: frontend confirmou flush de autosaves pendentes");
    Ok(())
}

