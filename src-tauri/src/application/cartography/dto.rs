// ============================================================================
// DungeonMaster — DTOs de Cartografia (Passo 17/50)
// Comandos e respostas serializados via serde para IPC de mapas.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::cartography::{Map, MapSummary, MapType};

/// Resposta de obtencao de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct GetMapResponse {
    pub map: Map,
}

/// Resposta de listagem de mapas.
#[derive(Debug, Clone, Serialize)]
pub struct ListMapsResponse {
    pub maps: Vec<MapSummary>,
}

/// Comando de criacao de mapa (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateMapCommand {
    pub campaign_id: String,
    pub name: String,
    pub map_type: String,
    pub image_path: String,
    pub width_px: u32,
    pub height_px: u32,
}

/// Comando de upload de mapa mundi (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UploadWorldMapCommand {
    pub campaign_id: String,
    pub map_name: String,
    pub image_bytes: Vec<u8>,
}

/// Resposta de upload de mapa mundi.
#[derive(Debug, Clone, Serialize)]
pub struct UploadWorldMapResponse {
    pub map: Map,
    pub tile_metadata: crate::domain::cartography::TileMetadata,
}

/// Comando de atualizacao de escala de mapa (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateMapScaleConfigCommand {
    pub map_id: String,
    pub scale_config_json: String,
}

/// Comando de atualizacao de posicao da party (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdatePartyPositionCommand {
    pub map_id: String,
    pub x: f64,
    pub y: f64,
    pub current_location_id: Option<String>,
}

/// Comando de exclusao de mapa (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteMapCommand {
    pub id: String,
}

/// Filtros de listagem de mapas.
#[derive(Debug, Clone, Deserialize)]
pub struct ListMapsFilters {
    pub map_type: Option<String>,
}

/// Converte CreateMapCommand para CreateMapInput.
impl From<CreateMapCommand> for crate::domain::cartography::CreateMapInput {
    fn from(cmd: CreateMapCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            name: cmd.name,
            map_type: MapType::from_str(&cmd.map_type).unwrap_or(MapType::Regional),
            image_path: cmd.image_path,
            width_px: cmd.width_px,
            height_px: cmd.height_px,
        }
    }
}

/// Converte UpdateMapScaleConfigCommand para UpdateMapScaleConfigInput.
impl From<UpdateMapScaleConfigCommand> for crate::domain::cartography::UpdateMapScaleConfigInput {
    fn from(cmd: UpdateMapScaleConfigCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            scale_config_json: cmd.scale_config_json,
        }
    }
}

/// Converte UpdatePartyPositionCommand para UpdatePartyPositionInput.
impl From<UpdatePartyPositionCommand> for crate::domain::cartography::UpdatePartyPositionInput {
    fn from(cmd: UpdatePartyPositionCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            x: cmd.x,
            y: cmd.y,
            current_location_id: cmd.current_location_id,
        }
    }
}

impl From<MapType> for String {
    fn from(mt: MapType) -> Self {
        mt.as_str().to_string()
    }
}

/// Converte CharacterSheet para CharacterSheetDto (compat).
#[allow(dead_code)]
impl From<Map> for MapSummary {
    fn from(m: Map) -> Self {
        Self {
            id: m.id,
            campaign_id: m.campaign_id,
            name: m.name,
            map_type: m.map_type,
            image_path: m.image_path,
            width_px: m.width_px,
            height_px: m.height_px,
            thumbnail_path: None,
            updated_at: m.updated_at,
        }
    }
}

/// Resposta de criacao de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct CreateMapResponse {
    pub map: Map,
}

/// Resposta de atualizacao de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateMapResponse {
    pub map: Map,
}

/// Resposta de atualizacao de escala de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateMapScaleConfigResponse {
    pub map: Map,
}

/// Resposta de atualizacao de posicao da party.
#[derive(Debug, Clone, Serialize)]
pub struct UpdatePartyPositionResponse {
    pub map_id: String,
    pub x: f64,
    pub y: f64,
    pub current_location_id: Option<String>,
}

/// Resposta de exclusao de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteMapResponse {
    pub id: String,
    pub success: bool,
}

/// DTO de escala de mapa (exposto ao frontend).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScaleConfigDto {
    pub pixels_per_unit: f64,
    pub unit_name: String,
    pub travel_speeds_json: String,
}

/// Posicao da party no mapa.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PartyPositionDto {
    pub map_id: String,
    pub x: f64,
    pub y: f64,
    pub current_location_id: Option<String>,
}

/// Erro de cartografia serializavel para IPC.
#[derive(Debug, Clone, Serialize)]
pub struct MapErrorDto {
    pub code: String,
    pub message: String,
}

impl From<crate::domain::cartography::MapError> for MapErrorDto {
    fn from(e: crate::domain::cartography::MapError) -> Self {
        Self {
            code: e.code,
            message: e.message,
        }
    }
}
