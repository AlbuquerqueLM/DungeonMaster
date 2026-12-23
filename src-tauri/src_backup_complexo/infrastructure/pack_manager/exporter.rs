// ============================================================================
// DungeonMaster — Infrastructure: Exportador .dmpack (Passo 41/50)
// Exporta uma campanha completa para um ficheiro .dmpack autocontido,
// usando `zip::ZipWriter` com compressão `Deflate` em thread assíncrona.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackEntityCounts, ExportCampaignDmpackCommand, ExportCampaignDmpackResponse,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use futures::future::BoxFuture;
use crate::infrastructure::pack_manager::dmpack_format::{
    build_manifest, collect_media_paths, build_media_entries, serialize_campaign_data,
    serialize_manifest, CAMPAIGN_DATA_FILE, EXPORT_TABLES, MANIFEST_FILE, MEDIA_DIR,
};
use crate::infrastructure::storage::StorageManager;
use serde_json::{json, Map, Value};
use sha2::{Digest, Sha256};
use sqlx::Row;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use tokio::task::spawn_blocking;
use zip::write::FileOptions;

/// Executa a exportação de uma campanha para `.dmpack`.
///
/// As consultas ao banco são feitas de forma assíncrona; a compactação e
/// hash de ficheiros ocorrem em `spawn_blocking` para não bloquear o runtime.
pub async fn export_campaign_dmpack(
    pool: DatabasePool,
    storage: StorageManager,
    input: ExportCampaignDmpackCommand,
    on_progress: Option<Box<dyn Fn(&str, u8, &str) + Send + Sync>>,
) -> Result<ExportCampaignDmpackResponse, AppError> {
    // --- Fase assíncrona: consultas ao banco ---
    emit_progress(&on_progress, "validando", 5, "Validando campanha de origem");
    let campaign_meta = get_campaign_meta(&pool, &input.campaign_id).await?;

    emit_progress(&on_progress, "dumping_dados", 20, "Exportando dados relacionais da campanha");
    let mut campaign_data = Map::new();
    for table in EXPORT_TABLES {
        let rows = dump_table(&pool, table, &input.campaign_id).await?;
        campaign_data.insert(table.to_string(), json!(rows));
    }
    let campaign_data_value = Value::Object(campaign_data);
    let campaign_data_json = serialize_campaign_data(&campaign_data_value)?;

    emit_progress(&on_progress, "coletando_midia", 35, "Coletando ficheiros de mídia referenciados");
    let media_paths = collect_media_paths(&campaign_data_value);
    let media_entries = build_media_entries(&media_paths, &storage.media_dir);

    let entity_counts = get_entity_counts(&pool, &input.campaign_id).await?;

    // --- Fase bloqueante: compactação e hash ---
    let pool_clone = pool.clone();
    let storage_clone = storage.clone();
    let input_clone = input.clone();
    let campaign_meta_clone = campaign_meta.clone();
    let entity_counts_clone = entity_counts.clone();
    let campaign_data_json_clone = campaign_data_json.clone();
    let media_entries_clone = media_entries.clone();

    let result = spawn_blocking(move || -> Result<ExportCampaignDmpackResponse, AppError> {
        export_blocking(
            &pool_clone,
            &storage_clone,
            &input_clone,
            &campaign_meta_clone,
            &entity_counts_clone,
            &campaign_data_json_clone,
            &media_entries_clone,
            on_progress.as_deref(),
        )
    })
    .await
    .map_err(|e| AppError::Infrastructure(format!("falha na tarefa de exportação: {e}")))?;

    result
}

fn export_blocking(
    _pool: &DatabasePool,
    storage: &StorageManager,
    input: &ExportCampaignDmpackCommand,
    campaign_meta: &crate::domain::campaign::Campaign,
    entity_counts: &DmpackEntityCounts,
    campaign_data_json: &str,
    media_entries: &[crate::domain::pack_manager::DmpackMediaEntry],
    on_progress: Option<&dyn Fn(&str, u8, &str)>,
) -> Result<ExportCampaignDmpackResponse, AppError> {
    // --- Etapa 4: Criar o ficheiro ZIP ---
    emit_progress(&on_progress, "compactando", 45, "Criando arquivo .dmpack");
    let dest_path = Path::new(&input.destination_file_path);
    if let Some(parent) = dest_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| {
            AppError::Infrastructure(format!("falha ao criar diretório de destino: {e}"))
        })?;
    }

    let file = std::fs::File::create(dest_path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao criar {dest_path:?}: {e}")))?;
    let mut zip = zip::ZipWriter::new(file);
    let options = FileOptions::default().compression_method(zip::CompressionMethod::Deflate);

    // Escreve manifest.json (placeholder, será reescrito com hashes finais)
    let manifest_placeholder = serialize_manifest(&build_manifest(
        campaign_meta,
        entity_counts,
        HashMap::new(),
    ))?;
    zip.start_file(MANIFEST_FILE, options)?;
    zip.write_all(manifest_placeholder.as_bytes())?;

    // Escreve campaign_data.json
    zip.start_file(CAMPAIGN_DATA_FILE, options)?;
    zip.write_all(campaign_data_json.as_bytes())?;

    // --- Etapa 5: Escrever ficheiros de mídia com hash SHA-256 ---
    let mut file_hashes: HashMap<String, String> = HashMap::new();
    let total_media = media_entries.len();
    for (idx, entry) in media_entries.iter().enumerate() {
        let pct = 45 + (idx as u32 * 40 / total_media.max(1) as u32);
        emit_progress(
            &on_progress,
            "compactando",
            pct as u8,
            &format!("Empacotando mídia ({}/{})", idx + 1, total_media),
        );

        if !entry.source_path.exists() {
            continue; // ignora ficheiros ausentes (referência quebrada)
        }

        let hash = sha256_file_blocking(&entry.source_path)?;
        file_hashes.insert(entry.internal_path.clone(), hash.clone());

        let mut f = std::fs::File::open(&entry.source_path)
            .map_err(|e| AppError::Infrastructure(format!("falha ao abrir {:?}: {e}", entry.source_path)))?;
        zip.start_file(&entry.internal_path, options)?;
        let mut buf = [0u8; 8192];
        loop {
            let n = f.read(&mut buf).map_err(|e| {
                AppError::Infrastructure(format!("falha ao ler {:?}: {e}", entry.source_path))
            })?;
            if n == 0 {
                break;
            }
            zip.write_all(&buf[..n])?;
        }
    }

    drop(zip); // fecha o ficheiro

    // --- Etapa 6: Reescrever manifest com hashes finais ---
    emit_progress(&on_progress, "finalizando", 90, "Finalizando manifesto do pacote");
    let manifest = build_manifest(campaign_meta, entity_counts, file_hashes);
    let manifest_json = serialize_manifest(&manifest)?;

    rewrite_zip_with_manifest(dest_path, manifest_json, media_entries, storage)?;

    let file_size = std::fs::metadata(dest_path)
        .map(|m| m.len())
        .unwrap_or(0);

    emit_progress(&on_progress, "concluido", 100, "Exportação concluída");

    Ok(ExportCampaignDmpackResponse {
        success: true,
        file_path: input.destination_file_path.clone(),
        file_size_bytes: file_size,
        message: format!(
            "Campanha '{}' exportada com {} entidade(s) e {} ficheiro(s) de mídia.",
            campaign_meta.name,
            entity_counts.campaigns + entity_counts.character_sheets + entity_counts.npcs
                + entity_counts.locations + entity_counts.maps + entity_counts.quests
                + entity_counts.narration_canvases + entity_counts.spreadsheets
                + entity_counts.assets_library + entity_counts.battles,
            media_entries.len()
        ),
    })
}

/// Reescreve o ZIP colocando o manifest correto primeiro, seguido dos dados e mídia.
fn rewrite_zip_with_manifest(
    dest_path: &Path,
    manifest_json: String,
    media_entries: &[crate::domain::pack_manager::DmpackMediaEntry],
    storage: &StorageManager,
) -> Result<(), AppError> {
    let original = std::fs::File::open(dest_path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao reabrir ZIP: {e}")))?;
    let mut archive = zip::ZipArchive::new(original)
        .map_err(|e| AppError::Infrastructure(format!("falha ao ler ZIP original: {e}")))?;

    let mut campaign_data_bytes: Option<Vec<u8>> = None;
    let mut media_bytes: Vec<(String, Vec<u8>)> = Vec::new();

    for i in 0..archive.len() {
        let mut file = archive.by_index(i).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler entrada ZIP {i}: {e}"))
        })?;
        let name = file.name().to_string();
        let mut buf = Vec::new();
        Read::read_to_end(&mut file, &mut buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao ler entrada {name}: {e}")))?;

        if name == CAMPAIGN_DATA_FILE {
            campaign_data_bytes = Some(buf);
        } else if name.starts_with(MEDIA_DIR) {
            media_bytes.push((name, buf));
        }
    }
    drop(archive);

    let file = std::fs::File::create(dest_path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao recriar {dest_path:?}: {e}")))?;
    let mut zip = zip::ZipWriter::new(file);
    let options = FileOptions::default().compression_method(zip::CompressionMethod::Deflate);

    zip.start_file(MANIFEST_FILE, options)?;
    zip.write_all(manifest_json.as_bytes())?;

    if let Some(data) = campaign_data_bytes {
        zip.start_file(CAMPAIGN_DATA_FILE, options)?;
        zip.write_all(&data)?;
    }

    for (name, buf) in media_bytes {
        zip.start_file(&name, options)?;
        zip.write_all(&buf)?;
    }

    zip.finish().map_err(|e| AppError::Infrastructure(format!("falha ao finalizar ZIP: {e}")))?;
    Ok(())
}

/// Dumpar todas as linhas de uma tabela para um valor JSON array (assíncrono).
async fn dump_table(
    pool: &DatabasePool,
    table: &str,
    campaign_id: &str,
) -> Result<Value, AppError> {
    // Usamos `sqlx::query` e mapeamos cada linha para um `serde_json::Map`
    // iterando as colunas. Tipos não-textuais são convertidos para string.
    let rows = sqlx::query(&format!("SELECT * FROM {table} WHERE campaign_id = ?1"))
        .bind(campaign_id)
        .fetch_all(&pool.inner)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao dumpar tabela {table}: {e}")))?;

    let mut result = Vec::new();
    for row in rows {
        let mut obj = Map::new();
        for (i, column) in row.columns().iter().enumerate() {
            let name = column.name().to_string();
            // Tenta obter como string; tipos não-texto virão como representação textual.
            if let Ok(val) = row.try_get::<Option<String>, _>(i) {
                obj.insert(name, Value::String(val.unwrap_or_default()));
            } else {
                obj.insert(name, Value::Null);
            }
        }
        result.push(Value::Object(obj));
    }
    Ok(Value::Array(result))
}

/// Obter metadados da campanha (assíncrono).
pub async fn get_campaign_meta(
    pool: &DatabasePool,
    campaign_id: &str,
) -> Result<crate::domain::campaign::Campaign, AppError> {
    let row = sqlx::query_as::<_, crate::domain::campaign::Campaign>(
        "SELECT id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at FROM campaigns WHERE id = ?1",
    )
    .bind(campaign_id)
    .fetch_optional(&pool.inner)
    .await
    .map_err(|e| AppError::Infrastructure(format!("falha ao buscar campanha: {e}")))?;

    row.ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {campaign_id}")))
}

/// Obter contagens de entidades da campanha (assíncrono).
pub async fn get_entity_counts(
    pool: &DatabasePool,
    campaign_id: &str,
) -> Result<DmpackEntityCounts, AppError> {
    let count = |pool: &DatabasePool, table: &str, campaign_id: &str| -> BoxFuture<'_, Result<i64, AppError>> {
        Box::pin(async move {
            let row: (i64,) = sqlx::query_as(&format!("SELECT COUNT(*) FROM {table} WHERE campaign_id = ?1"))
                .bind(campaign_id)
                .fetch_one(&pool.inner)
                .await
                .map_err(|e| AppError::Infrastructure(format!("falha ao contar {table}: {e}")))?;
            Ok(row.0)
        })
    };

    let sheets = count(pool, "character_sheets", campaign_id).await?;
    let npcs = count(pool, "npcs_metadata", campaign_id).await?;
    let locations = count(pool, "locations", campaign_id).await?;
    let maps = count(pool, "maps", campaign_id).await?;
    let quests = count(pool, "quests", campaign_id).await?;
    let narrations = count(pool, "narration_canvases", campaign_id).await?;
    let spreadsheets = count(pool, "spreadsheets", campaign_id).await?;
    let assets = count(pool, "assets_library", campaign_id).await?;
    let battles = count(pool, "battles", campaign_id).await?;

    Ok(DmpackEntityCounts {
        campaigns: 1,
        character_sheets: sheets,
        npcs,
        locations,
        maps,
        quests,
        narration_canvases: narrations,
        spreadsheets,
        assets_library: assets,
        battles,
    })
}

fn sha256_file_blocking(path: &Path) -> Result<String, AppError> {
    let mut file = std::fs::File::open(path)
        .map_err(|e| AppError::Infrastructure(format!("falha ao abrir {path:?}: {e}")))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 8192];
    loop {
        let n = file.read(&mut buf).map_err(|e| {
            AppError::Infrastructure(format!("falha ao ler {path:?}: {e}"))
        })?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

fn emit_progress(on_progress: Option<&dyn Fn(&str, u8, &str)>, stage: &str, pct: u8, message: &str) {
    if let Some(cb) = on_progress {
        cb(stage, pct, message);
    }
}
