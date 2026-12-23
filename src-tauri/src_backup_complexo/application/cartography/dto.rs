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

/// Comando de salvamento de anotações do mapa (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct SaveMapAnnotationsCommand {
    pub map_id: String,
    pub pins: Vec<MapPinDto>,
    pub territories: Vec<MapTerritoryDto>,
    pub saved_routes: Vec<MapRouteDto>,
}

/// Resposta de salvamento de anotações do mapa.
#[derive(Debug, Clone, Serialize)]
pub struct SaveMapAnnotationsResponse {
    pub map_id: String,
    pub success: bool,
}

/// DTO de pin de localidade (exposto ao frontend).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapPinDto {
    pub id: String,
    pub label: String,
    pub x: f64,
    pub y: f64,
    pub icon_name: Option<String>,
    pub color: Option<String>,
    pub discovery_status: String,
    pub linked_location_id: Option<String>,
    pub gm_notes: Option<String>,
    pub visible_to_players: bool,
}

/// DTO de território / facção (exposto ao frontend).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapTerritoryDto {
    pub id: String,
    pub name: String,
    pub faction_name: Option<String>,
    pub fill_color: Option<String>,
    pub border_color: Option<String>,
    pub opacity: Option<f64>,
    pub vertices: Vec<MapVertexDto>,
    pub notes: Option<String>,
    pub visible_to_players: bool,
}

/// DTO de vértice de polígono / waypoint (exposto ao frontend).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapVertexDto {
    pub x: f64,
    pub y: f64,
}

/// DTO de rota traçada (exposto ao frontend).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapRouteDto {
    pub id: String,
    pub name: String,
    pub waypoints: Vec<MapVertexDto>,
    pub transport_mode: String,
    pub terrain_modifier: String,
    pub total_distance: Option<f64>,
    pub estimated_travel_hours: Option<f64>,
}

/// Converte SaveMapAnnotationsCommand para MapAnnotationsDto (domínio).
impl From<SaveMapAnnotationsCommand> for crate::domain::cartography::MapAnnotationsDto {
    fn from(cmd: SaveMapAnnotationsCommand) -> Self {
        Self {
            pins: cmd
                .pins
                .into_iter()
                .map(|p| crate::domain::cartography::MapPin {
                    id: p.id,
                    label: p.label,
                    x: p.x,
                    y: p.y,
                    icon_name: p.icon_name,
                    color: p.color,
                    discovery_status: p.discovery_status,
                    linked_location_id: p.linked_location_id,
                    gm_notes: p.gm_notes,
                    visible_to_players: p.visible_to_players,
                    created_at: chrono::Utc::now().to_rfc3339(),
                    updated_at: chrono::Utc::now().to_rfc3339(),
                })
                .collect(),
            territories: cmd
                .territories
                .into_iter()
                .map(|t| crate::domain::cartography::MapTerritory {
                    id: t.id,
                    name: t.name,
                    faction_name: t.faction_name,
                    fill_color: t.fill_color,
                    border_color: t.border_color,
                    opacity: t.opacity,
                    vertices: t
                        .vertices
                        .into_iter()
                        .map(|v| crate::domain::cartography::MapVertex {
                            x: v.x,
                            y: v.y,
                        })
                        .collect(),
                    notes: t.notes,
                    visible_to_players: t.visible_to_players,
                    created_at: chrono::Utc::now().to_rfc3339(),
                    updated_at: chrono::Utc::now().to_rfc3339(),
                })
                .collect(),
            saved_routes: cmd
                .saved_routes
                .into_iter()
                .map(|r| crate::domain::cartography::MapRoute {
                    id: r.id,
                    name: r.name,
                    waypoints: r
                        .waypoints
                        .into_iter()
                        .map(|v| crate::domain::cartography::MapVertex {
                            x: v.x,
                            y: v.y,
                        })
                        .collect(),
                    transport_mode: r.transport_mode,
                    terrain_modifier: r.terrain_modifier,
                    total_distance: r.total_distance,
                    estimated_travel_hours: r.estimated_travel_hours,
                    created_at: chrono::Utc::now().to_rfc3339(),
                    updated_at: chrono::Utc::now().to_rfc3339(),
                })
                .collect(),
        }
    }
}

/// Comando de criação de mapa regional (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateRegionalMapCommand {
    pub campaign_id: String,
    pub name: String,
    pub image_bytes: Vec<u8>,
    pub linked_location_id: Option<String>,
}

/// Resposta de criação de mapa regional.
#[derive(Debug, Clone, Serialize)]
pub struct CreateRegionalMapResponse {
    pub map: Map,
    pub tile_metadata: crate::domain::cartography::TileMetadata,
}

/// Comando de linkagem de mapa a localização (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct LinkMapToLocationCommand {
    pub map_id: String,
    pub location_id: Option<String>,
}

/// Resposta de linkagem de mapa a localização.
#[derive(Debug, Clone, Serialize)]
pub struct LinkMapToLocationResponse {
    pub map: Map,
}

/// Comando de atualização de metadados de mapa (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateMapMetadataCommand {
    pub map_id: String,
    pub name: String,
}

/// Resposta de atualização de metadados de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateMapMetadataResponse {
    pub map: Map,
}

/// Converte CreateRegionalMapCommand para CreateMapInput (domínio).
impl From<CreateRegionalMapCommand> for crate::domain::cartography::CreateMapInput {
    fn from(cmd: CreateRegionalMapCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            name: cmd.name,
            map_type: MapType::Regional,
            image_path: String::new(), // será preenchido após processamento da imagem
            width_px: 0,
            height_px: 0,
        }
    }
}

/// Converte LinkMapToLocationCommand para entrada de vinculação (não há DTO de domínio dedicado;
/// é usado diretamente no caso de uso).
impl From<LinkMapToLocationCommand> for (String, Option<String>) {
    fn from(cmd: LinkMapToLocationCommand) -> Self {
        (cmd.map_id, cmd.location_id)
    }
}

/// Converte UpdateMapMetadataCommand para entrada de atualização de nome.
impl From<UpdateMapMetadataCommand> for (String, String) {
    fn from(cmd: UpdateMapMetadataCommand) -> Self {
        (cmd.map_id, cmd.name)
    }
}

/// Comando de upload de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UploadTacticalGridCommand {
    pub campaign_id: String,
    pub name: String,
    pub image_bytes: Vec<u8>,
    pub tags_json: Option<String>,
}

/// Resposta de upload de grid tático.
#[derive(Debug, Clone, Serialize)]
pub struct UploadTacticalGridResponse {
    pub map: Map,
    pub tile_metadata: crate::domain::cartography::TileMetadata,
}

/// Comando de duplicação de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DuplicateTacticalGridCommand {
    pub map_id: String,
    pub new_name: String,
}

/// Resposta de duplicação de grid tático.
#[derive(Debug, Clone, Serialize)]
pub struct DuplicateTacticalGridResponse {
    pub map: Map,
}

/// Comando de atualização de configuração de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateGridConfigCommand {
    pub map_id: String,
    pub grid_config_json: String,
}

/// Resposta de atualização de configuração de grid.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateGridConfigResponse {
    pub map: Map,
}

/// Converte UploadTacticalGridCommand para UploadTacticalGridInput (domínio).
impl From<UploadTacticalGridCommand> for crate::domain::cartography::UploadTacticalGridCommand {
    fn from(cmd: UploadTacticalGridCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            name: cmd.name,
            image_bytes: cmd.image_bytes,
            tags_json: cmd.tags_json,
        }
    }
}

/// Converte DuplicateTacticalGridCommand para DuplicateTacticalGridInput (domínio).
impl From<DuplicateTacticalGridCommand>
    for crate::domain::cartography::DuplicateTacticalGridCommand
{
    fn from(cmd: DuplicateTacticalGridCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            new_name: cmd.new_name,
        }
    }
}

/// Converte UpdateGridConfigCommand para UpdateGridConfigInput (domínio).
impl From<UpdateGridConfigCommand> for crate::domain::cartography::UpdateGridConfigInput {
    fn from(cmd: UpdateGridConfigCommand) -> Self {
        Self {
            map_id: cmd.map_id,
            grid_config_json: cmd.grid_config_json,
        }
    }
}

/// Filtros de listagem de grids táticos.
#[derive(Debug, Clone, Deserialize)]
pub struct ListTacticalGridsFilters {
    pub grid_type: Option<String>,
    pub exploration_mode: Option<String>,
    pub ambient_light: Option<String>,
}

/// Resposta de listagem de grids táticos.
#[derive(Debug, Clone, Serialize)]
pub struct ListTacticalGridsResponse {
    pub maps: Vec<MapSummary>,
}

/// Comando de atualização de nevoa de guerra e iluminação (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateGridFogAndLightingCommand {
    pub map_id: String,
    pub fog_of_war_json: String,
}

/// Resposta de atualização de nevoa de guerra e iluminação.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateGridFogAndLightingResponse {
    pub map_id: String,
}

/// Comando de listagem de segmentos de parede (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct ListWallSegmentsCommand {
    pub map_id: String,
}

/// Resposta de listagem de segmentos de parede.
#[derive(Debug, Clone, Serialize)]
pub struct ListWallSegmentsResponse {
    pub walls: Vec<crate::domain::cartography::WallSegment>,
}

/// Comando de criação de segmento de parede (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateWallSegmentCommand {
    pub map_id: String,
    pub wall_type: String,
    pub door_state: Option<String>,
    pub x1: f64,
    pub y1: f64,
    pub x2: f64,
    pub y2: f64,
    pub thickness_px: Option<f64>,
    pub is_active: Option<bool>,
    pub gm_notes: Option<String>,
}

/// Resposta de criação de segmento de parede.
#[derive(Debug, Clone, Serialize)]
pub struct CreateWallSegmentResponse {
    pub wall: crate::domain::cartography::WallSegment,
}

/// Comando de atualização de segmento de parede (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateWallSegmentCommand {
    pub id: String,
    pub wall_type: Option<String>,
    pub door_state: Option<String>,
    pub x1: Option<f64>,
    pub y1: Option<f64>,
    pub x2: Option<f64>,
    pub y2: Option<f64>,
    pub thickness_px: Option<f64>,
    pub is_active: Option<bool>,
    pub gm_notes: Option<String>,
}

/// Resposta de atualização de segmento de parede.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateWallSegmentResponse {
    pub wall: crate::domain::cartography::WallSegment,
}

/// Comando de exclusão de segmento de parede (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteWallSegmentCommand {
    pub id: String,
}

/// Resposta de exclusão de segmento de parede.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteWallSegmentResponse {
    pub id: String,
    pub success: bool,
}

/// Comando de listagem de fontes de luz (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct ListLightSourcesCommand {
    pub map_id: String,
}

/// Resposta de listagem de fontes de luz.
#[derive(Debug, Clone, Serialize)]
pub struct ListLightSourcesResponse {
    pub lights: Vec<crate::domain::cartography::LightSource>,
}

/// Comando de criação de fonte de luz (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateLightSourceCommand {
    pub map_id: String,
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub transport_mode: String,
    pub bright_radius_px: f64,
    pub dim_radius_px: f64,
    pub color: String,
    pub bright_intensity: Option<f64>,
    pub dim_intensity: Option<f64>,
    pub cone_angle_deg: Option<f64>,
    pub cone_direction_deg: Option<f64>,
    pub animation: Option<String>,
    pub animation_speed: Option<f64>,
    pub is_active: Option<bool>,
    pub carrier_token_id: Option<String>,
}

/// Resposta de criação de fonte de luz.
#[derive(Debug, Clone, Serialize)]
pub struct CreateLightSourceResponse {
    pub light: crate::domain::cartography::LightSource,
}

/// Comando de atualização de fonte de luz (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateLightSourceCommand {
    pub id: String,
    pub name: Option<String>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub transport_mode: Option<String>,
    pub bright_radius_px: Option<f64>,
    pub dim_radius_px: Option<f64>,
    pub color: Option<String>,
    pub bright_intensity: Option<f64>,
    pub dim_intensity: Option<f64>,
    pub cone_angle_deg: Option<f64>,
    pub cone_direction_deg: Option<f64>,
    pub animation: Option<String>,
    pub animation_speed: Option<f64>,
    pub is_active: Option<bool>,
    pub carrier_token_id: Option<String>,
}

/// Resposta de atualização de fonte de luz.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateLightSourceResponse {
    pub light: crate::domain::cartography::LightSource,
}

/// Comando de exclusão de fonte de luz (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLightSourceCommand {
    pub id: String,
}

/// Resposta de exclusão de fonte de luz.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteLightSourceResponse {
    pub id: String,
    pub success: bool,
}
