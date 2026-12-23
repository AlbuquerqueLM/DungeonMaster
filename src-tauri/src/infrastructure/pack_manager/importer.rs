// ============================================================================
// DungeonMaster — Infrastructure: Importador .dmpack (Passo 41/50)
// Importa um ficheiro .dmpack validando hashes SHA-256, remapeando UUIDs
// (UuidRemapTable) e inserindo todos os registros numa única transação SQLite.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackEntityCounts, DmpackInspectResult, ImportCampaignDmpackCommand,
    ImportCampaignDmpackResponse, InspectDmpackCommand, InspectDmpackResponse, UuidRemapTable,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::pack_manager::dmpack_format::{
    campaign_meta_from_json, CAMPAIGN_DATA_FILE, MANIFEST_FILE, MEDIA_DIR,
};
use crate::infrastructure::storage::StorageManager;
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::Read;
use std::path::Path;
use tokio::task::spawn_blocking;
use zip::ZipArchive;

/// Resultado da fase bloqueante de importação (dados prontos para inserção no DB).
struct ImportPrepared {
    manifest: Value,
    campaign_data: Value,
    campaign_meta: crate::domain::campaign::Campaign,
}

/// Executa a inspeção de um ficheiro `.dmpack` (preview seguro, sem extrair tudo).
pub async fn inspect_dmpack_file(
    storage: StorageManager,
    input: InspectDmpackCommand,
) -> Result<InspectDmpackResponse, AppError> {
    let input_clone = input.clone();
    let storage_clone = storage.clone();

    let result = spawn_blocking(move || -> Result<InspectDmpackResponse, AppError> {
        inspect_blocking(&storage_clone, &input_clone)
    })
    .await
    .map_err(|e| AppError::Infrastructure(format!("falha na tarefa de inspeção: {e}")))?;

    result
}

fn inspect_blocking(
    _storage: &StorageManager,
    input: &InspectDmpackCommand,
) -> Result<InspectDmpackResponse, AppError> {
    let path = Path::new(&input.file_path);
    if !path.exists() {
        return Ok(InspectDmpackResponse {
            success: false,
            inspect: None,
            message: "Ficheiro .dmpack não encontrado.".into(),
        });
    }

    let total_size = std::fs::metadata(path)
        .map(|m| m.len())
        .unwrap_or(0);

    let file = std::fs::File::open(path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao abrir {path:?}: {e}")))?;
    let mut archive = ZipArchive::new(file)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler arquivo .dmpack: {e}")))?;

    let manifest_idx = archive
        .find_name(MANIFEST_FILE)
        .map_err(|e| AppError::Infrastructure(format!("manifest.json não encontrado no pacote: {e}")))?;
    let mut manifest_file = archive.by_index(manifest_idx).map_err(|e| {
        AppError::Infrastructure(format!("falha ao ler manifest.json: {e}"))
    })?;
    let mut manifest_bytes = Vec::new();
    std::io::Read::read_to_end(&mut manifest_file, &mut manifest_bytes)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler manifest.json: {e}")))?;
    drop(archive);

    let manifest: Value = serde_json::from_slice(&manifest_bytes)
        .map_err(|e| AppError::InvalidIpc(format!("manifest.json inválido: {e}")))?;

    let schema_version = manifest
        .get("schema_version")
        .and_then(|v| v.as_str())
        .unwrap_or("desconhecido")
        .to_string();

    let expected = crate::domain::pack_manager::DMPACK_SCHEMA_VERSION;
    let compatible = schema_version == expected;
    let compatibility_message = if !compatible {
        Some(format!(
            "Este pacote usa o schema '{schema_version}', mas esta versão do DungeonMaster suporta '{expected}'."
        ))
    } else {
        None
    };

    let campaign = manifest.get("campaign").cloned().unwrap_or(Value::Null);
    let entity_counts = manifest.get("entity_counts").cloned().unwrap_or(Value::Null);

    let inspect = DmpackInspectResult {
        schema_version,
        app_version: manifest
            .get("app_version")
            .and_then(|v| v.as_str())
            .unwrap_or("desconhecido")
            .to_string(),
        campaign_name: campaign
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("Desconhecida")
            .to_string(),
        system_type: campaign
            .get("system_type")
            .and_then(|v| v.as_str())
            .unwrap_or("desconhecido")
            .to_string(),
        narrator: campaign
            .get("narrator")
            .and_then(|v| v.as_str())
            .unwrap_or("desconhecido")
            .to_string(),
        entity_counts: DmpackEntityCounts {
            campaigns: entity_counts.get("campaigns").and_then(|v| v.as_i64()).unwrap_or(0),
            character_sheets: entity_counts.get("character_sheets").and_then(|v| v.as_i64()).unwrap_or(0),
            npcs: entity_counts.get("npcs").and_then(|v| v.as_i64()).unwrap_or(0),
            locations: entity_counts.get("locations").and_then(|v| v.as_i64()).unwrap_or(0),
            maps: entity_counts.get("maps").and_then(|v| v.as_i64()).unwrap_or(0),
            quests: entity_counts.get("quests").and_then(|v| v.as_i64()).unwrap_or(0),
            narration_canvases: entity_counts.get("narration_canvases").and_then(|v| v.as_i64()).unwrap_or(0),
            spreadsheets: entity_counts.get("spreadsheets").and_then(|v| v.as_i64()).unwrap_or(0),
            assets_library: entity_counts.get("assets_library").and_then(|v| v.as_i64()).unwrap_or(0),
            battles: entity_counts.get("battles").and_then(|v| v.as_i64()).unwrap_or(0),
        },
        total_size_bytes: total_size,
        compatible,
        compatibility_message,
    };

    Ok(InspectDmpackResponse {
        success: true,
        inspect: Some(inspect),
        message: "Inspeção concluída com sucesso.".into(),
    })
}

/// Executa a importação completa de um `.dmpack`.
pub async fn import_campaign_dmpack(
    pool: DatabasePool,
    storage: StorageManager,
    input: ImportCampaignDmpackCommand,
) -> Result<ImportCampaignDmpackResponse, AppError> {
    let pool_clone = pool.clone();
    let storage_clone = storage.clone();
    let input_clone = input.clone();

    // Fase 1: Leitura, validação de hashes, remapeamento de UUIDs, cópia de mídia (bloqueante)
    let prepared = spawn_blocking(move || -> Result<ImportPrepared, AppError> {
        prepare_import_blocking(&storage_clone, &input_clone)
    })
    .await
    .map_err(|e| AppError::Infrastructure(format!("falha na tarefa de preparação: {e}")))??;

    // Fase 2: Inserção de todos os registros numa única transação SQLite (assíncrono)
    let new_campaign_id =
        insert_all_in_transaction(&pool_clone, &prepared, &input_clone.custom_campaign_name).await?;

    Ok(ImportCampaignDmpackResponse {
        success: true,
        new_campaign_id: Some(new_campaign_id),
        new_campaign_name: input
            .custom_campaign_name
            .unwrap_or_else(|| prepared.campaign_meta.name.clone()),
        message: format!(
            "Campanha '{}' importada com sucesso (ID remapeado: {}).",
            prepared.campaign_meta.name, new_campaign_id
        ),
    })
}

/// Fase bloqueante: lê ZIP, valida manifest + hashes, constrói UuidRemapTable,
/// reescreve referências internas e copia mídia para o armazenamento isolado.
fn prepare_import_blocking(
    storage: &StorageManager,
    input: &ImportCampaignDmpackCommand,
) -> Result<ImportPrepared, AppError> {
    let path = Path::new(&input.file_path);
    let file = std::fs::File::open(path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao abrir {path:?}: {e}")))?;
    let mut archive = ZipArchive::new(file)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler arquivo .dmpack: {e}")))?;

    // --- Manifest ---
    let manifest_idx = archive
        .find_name(MANIFEST_FILE)
        .map_err(|e| AppError::Infrastructure(format!("manifest.json não encontrado: {e}")))?;
    let mut manifest_file = archive.by_index(manifest_idx).map_err(|e| {
        AppError::Infrastructure(format!("falha ao ler manifest.json: {e}"))
    })?;
    let mut manifest_bytes = Vec::new();
    std::io::Read::read_to_end(&mut manifest_file, &mut manifest_bytes)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler manifest.json: {e}")))?;

    let manifest: Value = serde_json::from_slice(&manifest_bytes)
        .map_err(|e| AppError::InvalidIpc(format!("manifest.json inválido: {e}")))?;

    // Valida versão do schema
    let schema_version = manifest
        .get("schema_version")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let expected = crate::domain::pack_manager::DMPACK_SCHEMA_VERSION;
    if schema_version != expected {
        return Err(AppError::Domain(
            crate::domain::pack_manager::PackManagerError::incompatible_version(schema_version.to_string())
                .message,
        ));
    }

    // --- campaign_data.json ---
    let data_idx = archive
        .find_name(CAMPAIGN_DATA_FILE)
        .map_err(|e| AppError::Infrastructure(format!("campaign_data.json não encontrado: {e}")))?;
    let mut data_file = archive.by_index(data_idx).map_err(|e| {
        AppError::Infrastructure(format!("falha ao ler campaign_data.json: {e}"))
    })?;
    let mut data_bytes = Vec::new();
    std::io::Read::read_to_end(&mut data_file, &mut data_bytes)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler campaign_data.json: {e}")))?;

    let mut campaign_data: Value = serde_json::from_slice(&data_bytes)
        .map_err(|e| AppError::InvalidIpc(format!("campaign_data.json inválido: {e}")))?;

    // --- Valida hashes SHA-256 dos ficheiros de mídia ---
    let file_hashes = manifest
        .get("file_hashes")
        .and_then(|v| v.as_object())
        .cloned()
        .unwrap_or_default();

    let mut media_files: Vec<(String, Vec<u8>)> = Vec::new();
    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler entrada ZIP {i}: {e}"))
        })?;
        let name = file.name().to_string();
        if !name.starts_with(MEDIA_DIR) {
            continue;
        }

        let mut buf = Vec::new();
        std::io::Read::read_to_end(&mut file, &mut buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler mídia {name}: {e}")))?;

        let expected_hash = file_hashes.get(&name).cloned().unwrap_or_default();
        if !expected_hash.is_empty() {
            let actual_hash = sha256_bytes(&buf);
            if actual_hash != expected_hash {
                return Err(AppError::Domain(
                    crate::domain::pack_manager::PackManagerError::hash_mismatch(name).message,
                ));
            }
        }

        media_files.push((name, buf));
    }
    drop(archive);

    // --- Constrói UuidRemapTable e reescreve referências internas ---
    let (mut remap, campaign_data_remapped) =
        build_remap_and_rewrite(&campaign_data, &input.custom_campaign_name)?;

    // --- Copia mídia para o armazenamento isolado ---
    copy_media_to_storage(&media_files, storage)?;

    // --- Extrai metadados da campanha (já remapeados) ---
    let campaign_meta = campaign_meta_from_json(
        campaign_data_remapped
            .get("campaign")
            .and_then(|c| c.as_array())
            .and_then(|arr| arr.first())
            .cloned()
            .unwrap_or(Value::Null)
            .as_ref(),
    )?;

    let _ = remap; // remap usado para reescrever referências acima; mídia não precisa de remap de caminho

    Ok(ImportPrepared {
        manifest,
        campaign_data: campaign_data_remapped,
        campaign_meta,
    })
}

/// Fase assíncrona: insere todos os registros numa única transação SQL.
async fn insert_all_in_transaction(
    pool: &DatabasePool,
    prepared: &ImportPrepared,
    custom_name: &Option<String>,
) -> Result<String, AppError> {
    let mut tx = pool
        .inner
        .begin()
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao iniciar transação: {e}")))?;

    let campaign = prepared
        .campaign_data
        .get("campaign")
        .and_then(|c| c.as_array())
        .and_then(|arr| arr.first())
        .cloned()
        .unwrap_or(Value::Null);

    let new_campaign_id = campaign
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    // Insere campanha
    crate::infrastructure::pack_manager::PackManagerImpl::insert_campaign_in_tx(
        &mut tx,
        &prepared.campaign_meta,
    )
    .await?;

    // Insere character_sheets
    if let Some(sheets) = prepared.campaign_data.get("character_sheets").and_then(|s| s.as_array()) {
        for sheet in sheets {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_character_sheet_in_tx(
                &mut tx,
                sheet.clone(),
            )
            .await?;
        }
    }

    // Insere NPCs
    if let Some(npcs) = prepared.campaign_data.get("npcs_metadata").and_then(|n| n.as_array()) {
        for npc in npcs {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_npc_in_tx(&mut tx, npc.clone())
                .await?;
        }
    }

    // Insere locations
    if let Some(locations) = prepared.campaign_data.get("locations").and_then(|l| l.as_array()) {
        for location in locations {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_location_in_tx(
                &mut tx,
                location.clone(),
            )
            .await?;
        }
    }

    // Insere maps
    if let Some(maps) = prepared.campaign_data.get("maps").and_then(|m| m.as_array()) {
        for map in maps {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_map_in_tx(&mut tx, map.clone())
                .await?;
        }
    }

    // Insere quests
    if let Some(quests) = prepared.campaign_data.get("quests").and_then(|q| q.as_array()) {
        for quest in quests {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_quest_in_tx(&mut tx, quest.clone())
                .await?;
        }
    }

    // Insere narration_canvases
    if let Some(canvases) = prepared.campaign_data.get("narration_canvases").and_then(|c| c.as_array()) {
        for canvas in canvases {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_narration_canvas_in_tx(
                &mut tx,
                canvas.clone(),
            )
            .await?;
        }
    }

    // Insere spreadsheets
    if let Some(spreadsheets) = prepared.campaign_data.get("spreadsheets").and_then(|s| s.as_array()) {
        for sheet in spreadsheets {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_spreadsheet_in_tx(
                &mut tx,
                sheet.clone(),
            )
            .await?;
        }
    }

    // Insere assets
    if let Some(assets) = prepared.campaign_data.get("assets_library").and_then(|a| a.as_array()) {
        for asset in assets {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_asset_in_tx(&mut tx, asset.clone())
                .await?;
        }
    }

    // Insere battles
    if let Some(battles) = prepared.campaign_data.get("battles").and_then(|b| b.as_array()) {
        for battle in battles {
            crate::infrastructure::pack_manager::PackManagerImpl::insert_battle_in_tx(&mut tx, battle.clone())
                .await?;
        }
    }

    tx.commit()
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao commitar transação: {e}")))?;

    Ok(new_campaign_id)
}

/// Calcula o hash SHA-256 de um buffer de bytes.
fn sha256_bytes(buf: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(buf);
    format!("{:x}", hasher.finalize())
}

/// Constrói a UuidRemapTable e reescreve todas as referências internas (FKs) nos JSONs.
fn build_remap_and_rewrite(
    campaign_data: &Value,
    custom_name: &Option<String>,
) -> Result<(UuidRemapTable, Value), AppError> {
    let mut remap = UuidRemapTable::default();
    let mut remapped = campaign_data.clone();

    // --- Campanha: novo ID ---
    if let Some(campaigns) = remapped.get_mut("campaign").and_then(|c| c.as_array_mut()) {
        for row in campaigns {
            let old_id = row.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let new_id = remap.new_id(&old_id, "campaign");
            row["id"] = Value::String(new_id.clone());
            if let Some(name) = custom_name {
                row["name"] = Value::String(name.clone());
            }
        }
    }

    let remap_id = |row: &mut Map<String, Value>, field: &str, kind: &str, remap: &mut UuidRemapTable| {
        if let Some(old_id) = row.get(field).and_then(|v| v.as_str()) {
            if !old_id.is_empty() {
                let new_id = remap.new_id(old_id, kind);
                row.insert(field.to_string(), Value::String(new_id));
            }
        }
    };

    // --- Character sheets ---
    if let Some(sheets) = remapped.get_mut("character_sheets").and_then(|s| s.as_array_mut()) {
        for row in sheets {
            remap_id(row, "id", "sheet", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            remap_id(row, "home_location_id", "location", &mut remap);
        }
    }

    // --- NPCs ---
    if let Some(npcs) = remapped.get_mut("npcs_metadata").and_then(|n| n.as_array_mut()) {
        for row in npcs {
            remap_id(row, "id", "npc", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            remap_id(row, "home_location_id", "location", &mut remap);
        }
    }

    // --- Locations ---
    if let Some(locations) = remapped.get_mut("locations").and_then(|l| l.as_array_mut()) {
        for row in locations {
            remap_id(row, "id", "location", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            remap_id(row, "parent_location_id", "location", &mut remap);
            remap_id(row, "linked_regional_map_id", "map", &mut remap);
        }
    }

    // --- Maps ---
    if let Some(maps) = remapped.get_mut("maps").and_then(|m| m.as_array_mut()) {
        for row in maps {
            remap_id(row, "id", "map", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            remap_id(row, "grid_map_id", "map", &mut remap);
        }
    }

    // --- Quests ---
    if let Some(quests) = remapped.get_mut("quests").and_then(|q| q.as_array_mut()) {
        for row in quests {
            remap_id(row, "id", "quest", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
        }
    }

    // --- Narration canvases ---
    if let Some(canvases) = remapped.get_mut("narration_canvases").and_then(|c| c.as_array_mut()) {
        for row in canvases {
            remap_id(row, "id", "narration_canvas", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            if let Some(markers_json) = row.get("markers_json").and_then(|v| v.as_str()) {
                if let Ok(mut markers) = serde_json::from_str::<Value>(markers_json) {
                    rewrite_marker_references(&mut markers, &mut remap);
                    row["markers_json"] = Value::String(serde_json::to_string(&markers).unwrap_or_default());
                }
            }
        }
    }

    // --- Spreadsheets ---
    if let Some(spreadsheets) = remapped.get_mut("spreadsheets").and_then(|s| s.as_array_mut()) {
        for row in spreadsheets {
            remap_id(row, "id", "spreadsheet", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
        }
    }

    // --- Assets de combate ---
    if let Some(assets) = remapped.get_mut("assets_library").and_then(|a| a.as_array_mut()) {
        for row in assets {
            remap_id(row, "id", "asset", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
        }
    }

    // --- Batalhas e combatentes ---
    if let Some(battles) = remapped.get_mut("battles").and_then(|b| b.as_array_mut()) {
        for row in battles {
            remap_id(row, "id", "battle", &mut remap);
            remap_id(row, "campaign_id", "campaign", &mut remap);
            remap_id(row, "grid_map_id", "map", &mut remap);
            if let Some(combatants_json) = row.get("combatants_json").and_then(|v| v.as_str()) {
                if let Ok(mut combatants) = serde_json::from_str::<Value>(combatants_json) {
                    rewrite_combatant_references(&mut combatants, &mut remap);
                    row["combatants_json"] = Value::String(serde_json::to_string(&combatants).unwrap_or_default());
                }
            }
        }
    }

    Ok((remap, remapped))
}

/// Reescreve referências de local/mapa nos marcadores de narração.
fn rewrite_marker_references(markers: &mut Value, remap: &mut UuidRemapTable) {
    if let Some(markers_arr) = markers.as_array_mut() {
        for marker in markers_arr {
            if let Some(obj) = marker.as_object_mut() {
                if let Some(loc_id) = obj.get("location_id").and_then(|v| v.as_str()) {
                    let new_id = remap.new_id(loc_id, "location");
                    obj.insert("location_id".to_string(), Value::String(new_id));
                }
                if let Some(map_id) = obj.get("map_id").and_then(|v| v.as_str()) {
                    let new_id = remap.new_id(map_id, "map");
                    obj.insert("map_id".to_string(), Value::String(new_id));
                }
            }
        }
    }
}

/// Reescreve referências de combatentes (sheet_id, npc_id, location_id) nas batalhas.
fn rewrite_combatant_references(combatants: &mut Value, remap: &mut UuidRemapTable) {
    if let Some(combatants_arr) = combatants.as_array_mut() {
        for combatant in combatants_arr {
            if let Some(obj) = combatant.as_object_mut() {
                if let Some(sheet_id) = obj.get("sheet_id").and_then(|v| v.as_str()) {
                    let new_id = remap.new_id(sheet_id, "sheet");
                    obj.insert("sheet_id".to_string(), Value::String(new_id));
                }
                if let Some(npc_id) = obj.get("npc_id").and_then(|v| v.as_str()) {
                    let new_id = remap.new_id(npc_id, "npc");
                    obj.insert("npc_id".to_string(), Value::String(new_id));
                }
                if let Some(loc_id) = obj.get("location_id").and_then(|v| v.as_str()) {
                    let new_id = remap.new_id(loc_id, "location");
                    obj.insert("location_id".to_string(), Value::String(new_id));
                }
            }
        }
    }
}

/// Copia ficheiros de mídia extraídos para o armazenamento isolado do usuário.
fn copy_media_to_storage(
    media_files: &[(String, Vec<u8>)],
    storage: &StorageManager,
) -> Result<(), AppError> {
    let media_root = &storage.media_dir;
    std::fs::create_dir_all(media_root).map_err(|e| {
        AppError::Infrastructure(format!("falha ao criar diretório de mídia: {e}"))
    })?;

    for (internal_path, buf) in media_files {
        let rel = internal_path.strip_prefix("media/").unwrap_or(internal_path);
        let dest = media_root.join(rel);
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent).map_err(|e| {
                AppError::Infrastructure(format!("falha ao criar diretório {:?}: {e}", parent))
            })?;
        }
        std::fs::write(&dest, buf).map_err(|e| {
            AppError::Infrastructure(format!("falha ao escrever mídia {:?}: {e}", dest))
        })?;
    }

    Ok(())
}
