// ============================================================================
// DungeonMaster — Domínio: Empacotador de Campanhas (.dmpack) (Passo 41/50)
// Entidades, DTOs, comandos/respostas, erros e marcador DDD do módulo
// de exportação/importação portátil de campanhas.
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub mod repository;

/// Módulo de domínio `pack_manager` (marcador DDD).
pub struct PackManagerModule;

impl DomainModule for PackManagerModule {
    fn name(&self) -> &'static str {
        "pack_manager"
    }
}

/// Versão do schema do formato `.dmpack`.
pub const DMPACK_SCHEMA_VERSION: &str = "1.0.0";

/// Versão do aplicativo DungeonMaster no momento da exportação.
pub const DMPACK_APP_VERSION: &str = env!("CARGO_PKG_VERSION");

/// Metadados da campanha incluídos no manifest do `.dmpack`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DmpackCampaignMeta {
    pub id: String,
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
}

/// Estatísticas de entidades empacotadas.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DmpackEntityCounts {
    pub campaigns: i64,
    pub character_sheets: i64,
    pub npcs: i64,
    pub locations: i64,
    pub maps: i64,
    pub quests: i64,
    pub narration_canvases: i64,
    pub spreadsheets: i64,
    pub assets_library: i64,
    pub battles: i64,
}

/// `manifest.json` do pacote `.dmpack`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DmpackManifest {
    pub schema_version: String,
    pub app_version: String,
    pub exported_at: String,
    pub campaign: DmpackCampaignMeta,
    pub entity_counts: DmpackEntityCounts,
    pub file_hashes: std::collections::HashMap<String, String>,
}

/// Entrada de mídia coletada para empacotamento (caminho de origem -> caminho relativo interno).
#[derive(Debug, Clone)]
pub struct DmpackMediaEntry {
    pub source_path: std::path::PathBuf,
    pub internal_path: String,
}

/// Resultado da inspeção de um arquivo `.dmpack` (preview seguro sem extrair tudo).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DmpackInspectResult {
    pub schema_version: String,
    pub app_version: String,
    pub campaign_name: String,
    pub system_type: String,
    pub narrator: String,
    pub entity_counts: DmpackEntityCounts,
    pub total_size_bytes: u64,
    pub compatible: bool,
    pub compatibility_message: Option<String>,
}

/// Tabela de remapeamento de UUIDs: UUID antigo -> UUID novo.
#[derive(Debug, Clone, Default)]
pub struct UuidRemapTable {
    pub campaign_id: Option<(String, String)>,
    pub sheet_id: Vec<(String, String)>,
    pub npc_id: Vec<(String, String)>,
    pub location_id: Vec<(String, String)>,
    pub map_id: Vec<(String, String)>,
    pub quest_id: Vec<(String, String)>,
    pub narration_canvas_id: Vec<(String, String)>,
    pub spreadsheet_id: Vec<(String, String)>,
    pub asset_id: Vec<(String, String)>,
    pub battle_id: Vec<(String, String)>,
}

impl UuidRemapTable {
    /// Gera um novo UUIDv7 e registra o mapeamento antigo -> novo.
    pub fn new_id(&mut self, old_id: &str, entity_kind: &str) -> String {
        let new_id = Uuid::now_v7().to_string();
        match entity_kind {
            "campaign" => self.campaign_id = Some((old_id.to_string(), new_id.clone())),
            "sheet" => self.sheet_id.push((old_id.to_string(), new_id.clone())),
            "npc" => self.npc_id.push((old_id.to_string(), new_id.clone())),
            "location" => self.location_id.push((old_id.to_string(), new_id.clone())),
            "map" => self.map_id.push((old_id.to_string(), new_id.clone())),
            "quest" => self.quest_id.push((old_id.to_string(), new_id.clone())),
            "narration_canvas" => self.narration_canvas_id.push((old_id.to_string(), new_id.clone())),
            "spreadsheet" => self.spreadsheet_id.push((old_id.to_string(), new_id.clone())),
            "asset" => self.asset_id.push((old_id.to_string(), new_id.clone())),
            "battle" => self.battle_id.push((old_id.to_string(), new_id.clone())),
            _ => {}
        }
        new_id
    }

    /// Resolve o novo ID para um ID antigo, retornando o próprio ID antigo se não houver mapeamento.
    pub fn resolve(&self, old_id: &str, entity_kind: &str) -> String {
        let found = match entity_kind {
            "campaign" => self.campaign_id.as_ref().and_then(|(o, n)| if o == old_id { Some(n) } else { None }),
            "sheet" => self.sheet_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "npc" => self.npc_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "location" => self.location_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "map" => self.map_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "quest" => self.quest_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "narration_canvas" => self.narration_canvas_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "spreadsheet" => self.spreadsheet_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "asset" => self.asset_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            "battle" => self.battle_id.iter().find(|(o, _)| o == old_id).map(|(_, n)| n.clone()),
            _ => None,
        };
        found.unwrap_or_else(|| old_id.to_string())
    }
}

/// Comando de entrada: exportar campanha para `.dmpack`.
#[derive(Debug, Clone, Deserialize)]
pub struct ExportCampaignDmpackCommand {
    pub campaign_id: String,
    pub destination_file_path: String,
}

/// Resposta de exportação.
#[derive(Debug, Clone, Serialize)]
pub struct ExportCampaignDmpackResponse {
    pub success: bool,
    pub file_path: String,
    pub file_size_bytes: u64,
    pub message: String,
}

/// Comando de entrada: inspecionar arquivo `.dmpack` (preview).
#[derive(Debug, Clone, Deserialize)]
pub struct InspectDmpackCommand {
    pub file_path: String,
}

/// Resposta de inspeção.
#[derive(Debug, Clone, Serialize)]
pub struct InspectDmpackResponse {
    pub success: bool,
    pub inspect: Option<DmpackInspectResult>,
    pub message: String,
}

/// Comando de entrada: importar campanha de `.dmpack`.
#[derive(Debug, Clone, Deserialize)]
pub struct ImportCampaignDmpackCommand {
    pub file_path: String,
    pub custom_campaign_name: Option<String>,
}

/// Resposta de importação.
#[derive(Debug, Clone, Serialize)]
pub struct ImportCampaignDmpackResponse {
    pub success: bool,
    pub new_campaign_id: Option<String>,
    pub new_campaign_name: String,
    pub message: String,
}

/// Progresso da operação de empacotamento/desempacotamento (evento Tauri).
#[derive(Debug, Clone, Serialize)]
pub struct DmpackProgressEvent {
    pub stage: String,
    pub percentage: u8,
    pub message: String,
}

/// Erro específico do domínio de empacotamento.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct PackManagerError {
    pub code: String,
    pub message: String,
}

impl PackManagerError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "PACK_NOT_FOUND".to_string(),
            message: format!("Campanha ou arquivo não encontrado: {id}"),
        }
    }

    pub fn invalid_pack(message: String) -> Self {
        Self {
            code: "INVALID_DMPACK".to_string(),
            message,
        }
    }

    pub fn hash_mismatch(path: String) -> Self {
        Self {
            code: "HASH_MISMATCH".to_string(),
            message: format!("Hash SHA-256 diverge para o arquivo: {path}"),
        }
    }

    pub fn incompatible_version(version: String) -> Self {
        Self {
            code: "INCOMPATIBLE_VERSION".to_string(),
            message: format!("Versão do schema .dmpack incompatível: {version}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "PACK_VALIDATION".to_string(),
            message,
        }
    }

    pub fn infrastructure(message: String) -> Self {
        Self {
            code: "PACK_INFRASTRUCTURE".to_string(),
            message,
        }
    }
}
