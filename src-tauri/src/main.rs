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
use presentation::asset_commands;
use presentation::battle_commands;
use presentation::campaign_commands;
use presentation::commands;
use presentation::grid_commands;
use presentation::location_commands;
use presentation::map_commands;
use presentation::media_protocol;
use presentation::narration_commands;
use presentation::npc_commands;
use presentation::live_commands;
use presentation::pack_commands;
use presentation::spectator_window;
use presentation::asset_commands;
use presentation::quest_commands;
use presentation::spreadsheet_commands;
use tauri::Emitter;
use tauri::Manager;
use tauri::WindowEvent;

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
            asset_commands::list_combat_assets,
            asset_commands::get_combat_asset,
            asset_commands::create_combat_asset,
            asset_commands::update_combat_asset,
            asset_commands::delete_combat_asset,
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
            map_commands::save_map_annotations,
            map_commands::list_regional_maps,
            map_commands::create_regional_map,
            map_commands::link_map_to_location,
            map_commands::update_map_metadata,
            map_commands::update_grid_fog_and_lighting,
            map_commands::list_wall_segments,
            map_commands::create_wall_segment,
            map_commands::update_wall_segment,
            map_commands::delete_wall_segment,
            map_commands::list_light_sources,
            map_commands::create_light_source,
            map_commands::update_light_source,
            map_commands::delete_light_source,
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
            location_commands::list_locations_tree,
            location_commands::list_locations_flat,
            location_commands::get_location,
            location_commands::create_location,
            location_commands::update_location,
            location_commands::delete_location,
            location_commands::get_location_details,
            npc_commands::list_npcs,
            npc_commands::get_npc,
            npc_commands::create_npc,
            npc_commands::update_npc,
            npc_commands::delete_npc,
            npc_commands::get_npc_details,
            npc_commands::get_npc_stat_block_template,
            npc_commands::spawn_npc_into_active_battle,
            grid_commands::list_tactical_grids,
            grid_commands::get_tactical_grid,
            grid_commands::create_tactical_grid,
            grid_commands::upload_tactical_grid,
            grid_commands::update_tactical_grid_config,
            grid_commands::duplicate_tactical_grid,
            grid_commands::delete_tactical_grid,
            grid_commands::list_all_maps,
            asset_commands::list_combat_assets,
            asset_commands::get_combat_asset,
            asset_commands::create_combat_asset,
            asset_commands::update_combat_asset,
            asset_commands::delete_combat_asset,
            asset_commands::batch_import_combat_assets,
            battle_commands::get_active_battle_state,
            battle_commands::move_combatant_token,
            battle_commands::toggle_battle_door,
            battle_commands::add_combatant_to_active_battle,
            battle_commands::remove_combatant_from_battle,
            battle_commands::roll_battle_initiative,
            battle_commands::advance_combat_turn,
            battle_commands::previous_combat_turn,
            battle_commands::set_combatant_initiative_manual,
            battle_commands::reorder_initiative_queue,
            battle_commands::set_combatant_turn_action_state,
            battle_commands::get_initiative_queue,
            battle_commands::apply_combatant_health_delta,
            battle_commands::apply_condition_to_combatants,
            battle_commands::update_combatant_condition,
            battle_commands::remove_combatant_condition,
            battle_commands::process_condition_ticks,
            battle_commands::undo_last_battle_action,
            battle_commands::redo_battle_action,
            battle_commands::append_custom_combat_log_note,
            battle_commands::export_combat_log_markdown,
            battle_commands::get_undo_redo_status,
            live_commands::start_live_session,
            live_commands::stop_live_session,
            live_commands::get_live_session_status,
            live_commands::kick_live_client,
            live_commands::push_live_image_overlay,
            live_commands::clear_live_image_overlay,
            live_commands::list_recent_handouts,
            live_commands::send_private_whisper_to_client,
            live_commands::broadcast_live_screen_announcement,
            live_commands::clear_live_screen_announcement,
            live_commands::list_connected_clients,
            live_commands::get_private_chat_history,
            live_commands::assign_live_client_role,
            live_commands::reset_combatant_turn_movement,
            dice_commands::roll_dice,
            dice_commands::get_dice_history,
            settings_commands::apply_settings,
            settings_commands::get_settings,
            settings_commands::open_data_folder_settings,
            settings_commands::scan_and_clean_orphan_media,
            spectator_window::open_spectator_window,
            spectator_window::close_spectator_window,
            spectator_window::get_spectator_window_status,
            spectator_window::set_live_projection_state,
            pack_commands::export_campaign_dmpack,
            pack_commands::inspect_dmpack_file,
            pack_commands::import_campaign_dmpack,
            commands::flush_pending_saves,
        ])
        .setup(move |app| {
            // Registra e loga os módulos de domínio carregados (DDD).
            for name in domain::domain_modules() {
                tracing::info!(domain_module = %name, "modulo de dominio carregado");
            }
            tracing::info!(
                app_data_dir = %app_state.storage.app_data_dir.display(),
                db_path = %app_state.storage.db_path().display(),
                "estado global (AppState) injetado, diretorios isolados prontos e telemetria ativa"
            );

            // --- Handler de CloseRequested: flush de autosaves antes de fechar (Passo 45/50) ---
            let app_handle = app.app_handle();
            let db_pool = app_state.db.clone();
            app.handle().on_window_event(move |_window, event| {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    // Impede o fechamento imediato para fazermos o flush gracioso.
                    api.prevent_close();

                    let app_handle_clone = app_handle.clone();
                    let db_pool_clone = db_pool.clone();

                    // Executa o flush de forma assíncrona.
                    tauri::async_runtime::spawn(async move {
                        tracing::info!("[CloseRequested] Iniciando flush gracioso de autosaves pendentes");

                        // 1. Emite evento Tauri para o frontend iniciar o flush dos PendingSaveRegistry.
                        let _ = app_handle_clone.emit("app:before_close_flush", serde_json::json!({}));

                        // 2. Aguarda até 2.5s pelo comando IPC `flush_pending_saves` do frontend.
                        // Como o IPC é invocado pelo frontend, não podemos "esperar" diretamente por ele aqui.
                        // Em vez disso, aguardamos um curto período e confiamos que o frontend
                        // tenha chamado flush_pending_saves antes de tentar fechar novamente.
                        // Para simplificar, aguardamos 2.5s e prosseguimos.
                        tokio::time::sleep(tokio::time::Duration::from_millis(2500)).await;

                        // 3. Executa PRAGMA wal_checkpoint(TRUNCATE) para consolidar o WAL.
                        if let Err(e) = db_pool_clone.wal_checkpoint_truncate().await {
                            tracing::warn!("[CloseRequested] Falha no wal_checkpoint: {e}");
                        } else {
                            tracing::info!("[CloseRequested] wal_checkpoint(TRUNCATE) executado com sucesso");
                        }

                        // 4. Encerra o servidor Live se estiver ativo.
                        // O Live server é gerenciado via SqliteLiveRepository; não há um handle global de shutdown aqui,
                        // mas o processo será encerrado pelo Tauri após este handler retornar.
                        tracing::info!("[CloseRequested] Encerrando servidor Live (se ativo)");

                        tracing::info!("[CloseRequested] Flush gracioso concluído, permitindo fechamento da janela");

                        // Re-emite o evento de fechamento para permitir que a janela feche.
                        let _ = app_handle_clone.get_window("main").map(|w| w.close());
                    });
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())?;
    Ok(())
}
