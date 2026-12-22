#![allow(dead_code)]

mod application;
mod app_state;
mod domain;
mod error;
mod infrastructure;
mod presentation;

use error::AppError;
use infrastructure::database::DatabasePool;
use infrastructure::storage::StorageManager;
use infrastructure::telemetry::init_telemetry;
use presentation::campaign_commands;
use presentation::commands;
use presentation::map_commands;
use presentation::media_protocol;
use presentation::narration_commands;
use presentation::quest_commands;
use presentation::spreadsheet_commands;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // --- Inicialização da telemetria (logs estruturados rotativos + panic hook) ---
    let storage_pre = StorageManager::new()?;
    init_telemetry(&storage_pre.app_data_dir)?;
    tracing::info!("inicializando DungeonMaster backend (Passo 03/50)");

    // --- Camada de armazenamento isolado (síncrona) ---
    let storage = storage_pre;
    storage.ensure_dirs()?;

    // --- Backup automático ANTES das migrations (Zero-Data-Loss) ---
    // Se o banco já existir, cria um snapshot de segurança antes de aplicar
    // qualquer migration no startup.
    let db_path_for_backup = storage.db_path().to_string_lossy().to_string();
    let _auto_backup = tauri::async_runtime::block_on(async {
        // Criamos um pool temporário apenas para o backup automático.
        let temp_pool = DatabasePool::connect(&db_path_for_backup).await?;
        let backup_service = crate::infrastructure::backup::BackupService::new(
            temp_pool.clone(),
            storage.clone(),
        );
        let result = backup_service.create_auto_backup().await;
        drop(temp_pool);
        let _ = result;
        Ok::<(), AppError>(())
    });

    // --- Pool SQLite + migrations (assíncrono, executado antes da janela) ---
    let db_path = storage.db_path().to_string_lossy().to_string();
    let db: DatabasePool = tauri::async_runtime::block_on(async {
        let pool = DatabasePool::connect(&db_path).await?;
        pool.run_migrations().await?;
        Ok::<DatabasePool, AppError>(pool)
    })?;

    let app_state = app_state::AppState::new(db, storage.clone());

    // Preenche o StorageManager global para uso pelo protocolo dm-media://.
    media_protocol::set_global(storage.clone()).map_err(|_| {
        AppError::Infrastructure("storage global do protocolo de mídia já inicializado".into())
    })?;

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(app_state.clone())
        // Registro do protocolo customizado dm-media:// (protege contra Path Traversal).
        .register_uri_scheme_protocol("dm-media", |_ctx, request| {
            media_protocol::handle_dm_media_request((), request)
        })
        .invoke_handler(tauri::generate_handler![
            commands::system_health_check,
            commands::create_manual_backup,
            commands::list_backups,
            commands::restore_backup,
            commands::get_app_diagnostics,
            commands::open_data_folder,
            commands::get_supported_rule_systems,
            commands::get_system_metadata,
            campaign_commands::create_campaign,
            campaign_commands::list_campaigns,
            campaign_commands::get_campaign_by_id,
            campaign_commands::update_campaign,
            campaign_commands::delete_campaign,
            campaign_commands::touch_campaign_access,
            campaign_commands::get_campaign_dashboard,
            campaign_commands::save_campaign_scratchpad,
            campaign_commands::save_session_checklist,
            commands::list_character_sheets,
            commands::get_character_sheet,
            commands::create_character_sheet,
            commands::update_character_sheet,
            commands::append_evolution_log,
            commands::upload_sheet_portrait,
            commands::upload_sheet_token,
            commands::delete_character_sheet,
            commands::global_search,
            narration_commands::list_narration_canvases,
            narration_commands::create_narration_canvas,
            narration_commands::get_narration_canvas,
            narration_commands::save_narration_canvas_state,
            narration_commands::rename_narration_canvas,
            narration_commands::delete_narration_canvas,
            narration_commands::hydrate_canvas_entities,
            spreadsheet_commands::list_spreadsheets,
            spreadsheet_commands::create_spreadsheet,
            spreadsheet_commands::get_spreadsheet,
            spreadsheet_commands::save_spreadsheet_data,
            spreadsheet_commands::rename_spreadsheet,
            spreadsheet_commands::delete_spreadsheet,
            spreadsheet_commands::list_spreadsheet_templates,
            spreadsheet_commands::import_spreadsheet,
            spreadsheet_commands::export_spreadsheet,
            map_commands::list_maps,
            map_commands::get_map,
            map_commands::create_map,
            map_commands::upload_world_map,
            map_commands::update_map_scale_config,
            map_commands::update_party_position,
            map_commands::delete_map,
            quest_commands::list_quests,
            quest_commands::get_quest,
            quest_commands::get_quest_details,
            quest_commands::create_quest,
            quest_commands::update_quest,
            quest_commands::update_quest_details,
            quest_commands::move_and_reorder_quest,
            quest_commands::quick_create_quest,
            quest_commands::resolve_quest_outcome,
            quest_commands::delete_quest,
        ])
        .setup(move |_app| {
            // Registra e loga os módulos de domínio carregados (DDD).
            for name in domain::domain_modules() {
                tracing::info!(domain_module = %name, "modulo de dominio carregado");
            }
            tracing::info!(
                app_data_dir = %app_state.storage.app_data_dir.display(),
                db_path = %app_state.storage.db_path().display(),
                "estado global (AppState) injetado, diretorios isolados prontos e telemetria ativa"
            );
            Ok(())
        })
        .run(tauri::generate_context!())?;
    Ok(())
}
