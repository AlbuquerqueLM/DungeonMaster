// ============================================================================
// DungeonMaster — Infrastructure: Empacotador de Campanhas (.dmpack) (Passo 41/50)
// Constantes, utilitários de formato e coleta de mídia do pacote .dmpack.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackCampaignMeta, DmpackEntityCounts, DmpackMediaEntry, DmpackManifest,
};
use crate::error::AppError;
use serde_json::json;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::Read;
use std::path::Path;

/// Nome do ficheiro de manifesto dentro do pacote `.dmpack`.
pub const MANIFEST_FILE: &str = "manifest.json";

/// Nome do ficheiro de dados relacionais da campanha dentro do pacote.
pub const CAMPAIGN_DATA_FILE: &str = "campaign_data.json";

/// Diretório interno de mídia dentro do pacote.
pub const MEDIA_DIR: &str = "media";

/// Tabelas relacionais exportadas/importadas, em ordem de dependência.
pub const EXPORT_TABLES: &[&str] = &[
    "campaigns",
    "character_sheets",
    "npcs_metadata",
    "locations",
    "maps",
    "quests",
    "narration_canvases",
    "spreadsheets",
    "assets_library",
    "battles",
];

/// Constrói o `DmpackManifest` a partir dos metadados da campanha, contagens e hashes de ficheiros.
pub fn build_manifest(
    campaign_meta: &DmpackCampaignMeta,
    entity_counts: &DmpackEntityCounts,
    file_hashes: HashMap<String, String>,
) -> DmpackManifest {
    DmpackManifest {
        schema_version: crate::domain::pack_manager::DMPACK_SCHEMA_VERSION.to_string(),
        app_version: crate::domain::pack_manager::DMPACK_APP_VERSION.to_string(),
        exported_at: chrono::Utc::now().to_rfc3339(),
        campaign: campaign_meta.clone(),
        entity_counts: entity_counts.clone(),
        file_hashes,
    }
}

/// Serializa o manifesto para JSON pretty-print.
pub fn serialize_manifest(manifest: &DmpackManifest) -> Result<String, AppError> {
    serde_json::to_string_pretty(manifest)
        .map_err(|e| AppError::Infrastructure(format!("falha ao serializar manifest: {e}")))
}

/// Serializa os dados da campanha para JSON pretty-print.
pub fn serialize_campaign_data(campaign_data: &serde_json::Value) -> Result<String, AppError> {
    serde_json::to_string_pretty(campaign_data)
        .map_err(|e| AppError::Infrastructure(format!("falha ao serializar campaign_data: {e}")))
}

/// Converte um valor JSON em `DmpackCampaignMeta`.
pub fn campaign_meta_from_json(value: &serde_json::Value) -> Result<DmpackCampaignMeta, AppError> {
    Ok(DmpackCampaignMeta {
        id: value
            .get("id")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::InvalidIpc("campaign.id ausente".into()))?
            .to_string(),
        name: value
            .get("name")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::InvalidIpc("campaign.name ausente".into()))?
            .to_string(),
        narrator: value
            .get("narrator")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::InvalidIpc("campaign.narrator ausente".into()))?
            .to_string(),
        system_type: value
            .get("system_type")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::InvalidIpc("campaign.system_type ausente".into()))?
            .to_string(),
        cover_image_path: value.get("cover_image_path").and_then(|v| v.as_str()).map(|s| s.to_string()),
    })
}

/// Calcula o hash SHA-256 de um ficheiro e devolve a string hexadecimal.
pub fn sha256_file(path: &Path) -> Result<String, AppError> {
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

/// Coleta caminhos de mídia referenciados por uma campanha a partir dos dados JSON brutos.
///
/// Percorre `campaign_data.json` e extrai caminhos de campos conhecidos que
/// referenciam ficheiros físicos (capa, retratos, tokens, mapas, tiles, assets).
pub fn collect_media_paths(campaign_data: &serde_json::Value) -> Vec<String> {
    let mut paths: Vec<String> = Vec::new();

    // Capa da campanha
    if let Some(campaign) = campaign_data.get("campaign").and_then(|c| c.as_array()) {
        for row in campaign {
            if let Some(path) = row.get("cover_image_path").and_then(|v| v.as_str()) {
                if !path.is_empty() {
                    paths.push(path.to_string());
                }
            }
        }
    }

    // Character sheets (retratos etc.)
    if let Some(sheets) = campaign_data.get("character_sheets").and_then(|s| s.as_array()) {
        for row in sheets {
            extract_image_fields(row, &mut paths);
        }
    }

    // NPCs (retratos)
    if let Some(npcs) = campaign_data.get("npcs_metadata").and_then(|n| n.as_array()) {
        for row in npcs {
            extract_image_fields(row, &mut paths);
        }
    }

    // Locations (imagens de cenário)
    if let Some(locations) = campaign_data.get("locations").and_then(|l| l.as_array()) {
        for row in locations {
            extract_image_fields(row, &mut paths);
        }
    }

    // Maps (imagens de mapa, tiles)
    if let Some(maps) = campaign_data.get("maps").and_then(|m| m.as_array()) {
        for row in maps {
            extract_image_fields(row, &mut paths);
        }
    }

    // Assets de combate (imagens, thumbnails)
    if let Some(assets) = campaign_data.get("assets_library").and_then(|a| a.as_array()) {
        for row in assets {
            extract_image_fields(row, &mut paths);
        }
    }

    // Dedup preservando ordem
    let mut seen = HashMap::new();
    let mut unique = Vec::new();
    for p in paths {
        if seen.insert(p.clone(), true).is_none() {
            unique.push(p);
        }
    }
    unique
}

/// Extrai campos de imagem comuns de um objeto JSON.
fn extract_image_fields(obj: &serde_json::Value, paths: &mut Vec<String>) {
    const IMAGE_KEYS: &[&str] = &[
        "image_path",
        "portrait_path",
        "thumbnail_path",
        "cover_image_path",
        "map_image_path",
        "tile_path",
        "token_path",
        "asset_path",
        "file_path",
    ];
    for key in IMAGE_KEYS {
        if let Some(p) = obj.get(*key).and_then(|v| v.as_str()) {
            if !p.is_empty() {
                paths.push(p.to_string());
            }
        }
    }
}

/// Converte um caminho absoluto do disco em um caminho relativo interno do `.dmpack`
/// (dentro do diretório `media/`), preservando subpastas relevantes.
pub fn to_internal_media_path(source_path: &str, storage_media_dir: &Path) -> Option<String> {
    let src = Path::new(source_path);
    // Se estiver dentro da pasta de mídia do app, preserva o caminho relativo.
    if let Ok(rel) = src.strip_prefix(storage_media_dir) {
        return Some(format!("{MEDIA_DIR}/{}", rel.to_string_lossy()));
    }
    // Caso contrário, usa apenas o nome do ficheiro dentro de media/.
    let file_name = src.file_name()?.to_string_lossy().to_string();
    Some(format!("{MEDIA_DIR}/{file_name}"))
}

/// Constrói `DmpackMediaEntry` a partir de uma lista de caminhos de origem.
pub fn build_media_entries(
    source_paths: &[String],
    storage_media_dir: &Path,
) -> Vec<DmpackMediaEntry> {
    let mut entries = Vec::new();
    for source in source_paths {
        if let Some(internal) = to_internal_media_path(source, storage_media_dir) {
            entries.push(DmpackMediaEntry {
                source_path: Path::new(source).to_path_buf(),
                internal_path: internal,
            });
        }
    }
    entries
}
