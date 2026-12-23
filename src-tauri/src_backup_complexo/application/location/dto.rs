// ============================================================================
// DungeonMaster — DTOs de Lugares (Passo 20/50)
// Comandos e respostas serializados via serde para IPC de lugares.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::location::{
    CreateLocationInput, Location, LocationDetails, LocationTreeNode, UpdateLocationInput,
};

/// Resposta de obtenção de lugar.
#[derive(Debug, Clone, Serialize)]
pub struct GetLocationResponse {
    pub location: Location,
}

/// Resposta de listagem de lugares em árvore.
#[derive(Debug, Clone, Serialize)]
pub struct ListLocationsTreeResponse {
    pub locations: Vec<LocationTreeNode>,
}

/// Resposta de listagem plana de lugares.
#[derive(Debug, Clone, Serialize)]
pub struct ListLocationsFlatResponse {
    pub locations: Vec<LocationSummaryDto>,
}

/// Resumo de lugar para seletores e listagem plana.
#[derive(Debug, Clone, Serialize)]
pub struct LocationSummaryDto {
    pub id: String,
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: String,
    pub icon_name: Option<String>,
    pub child_count: u32,
    pub resident_npc_count: u32,
    pub linked_regional_map_id: Option<String>,
    pub updated_at: String,
}

/// Resposta de criação de lugar.
#[derive(Debug, Clone, Serialize)]
pub struct CreateLocationResponse {
    pub location: Location,
}

/// Resposta de atualização de lugar.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateLocationResponse {
    pub location: Location,
}

/// Resposta de obtenção de detalhes de lugar (hidratado).
#[derive(Debug, Clone, Serialize)]
pub struct GetLocationDetailsResponse {
    pub details: LocationDetailsResponse,
}

/// Detalhes de lugar para resposta de hidratação.
#[derive(Debug, Clone, Serialize)]
pub struct LocationDetailsResponse {
    pub location: Location,
    pub ancestors: Vec<LocationSummaryDto>,
    pub children: Vec<LocationSummaryDto>,
    pub resident_npcs: Vec<ResidentNpcDto>,
    pub linked_quests: Vec<LinkedQuestDto>,
    pub linked_regional_map: Option<LinkedRegionalMapDto>,
}

/// NPC residente para resposta.
#[derive(Debug, Clone, Serialize)]
pub struct ResidentNpcDto {
    pub id: String,
    pub name: String,
    pub player_name: Option<String>,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub occupation: Option<String>,
    pub status: String,
}

/// Missão relacionada para resposta.
#[derive(Debug, Clone, Serialize)]
pub struct LinkedQuestDto {
    pub id: String,
    pub title: String,
    pub status: String,
}

/// Mapa regional associado para resposta.
#[derive(Debug, Clone, Serialize)]
pub struct LinkedRegionalMapDto {
    pub id: String,
    pub name: String,
    pub thumbnail_path: Option<String>,
}

/// Comando de criação de lugar (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateLocationCommand {
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: String,
    pub icon_name: Option<String>,
    pub banner_image_path: Option<String>,
    pub climate_atmosphere: Option<String>,
    pub gm_secrets: Option<String>,
    pub arrival_narration: Option<String>,
    pub description: Option<String>,
    pub government_economy: Option<String>,
    pub linked_regional_map_id: Option<String>,
}

/// Comando de atualização de lugar (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateLocationCommand {
    pub id: String,
    pub parent_location_id: Option<Option<String>>,
    pub name: Option<String>,
    pub location_type: Option<String>,
    pub icon_name: Option<Option<String>>,
    pub banner_image_path: Option<Option<String>>,
    pub climate_atmosphere: Option<Option<String>>,
    pub gm_secrets: Option<Option<String>>,
    pub arrival_narration: Option<Option<String>>,
    pub description: Option<Option<String>>,
    pub government_economy: Option<Option<String>>,
    pub linked_regional_map_id: Option<Option<String>>,
}

/// Comando de exclusão de lugar (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLocationCommand {
    pub id: String,
}

/// Resposta de exclusão de lugar.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteLocationResponse {
    pub id: String,
    pub success: bool,
}

/// Comando de obtenção de lugar por ID.
#[derive(Debug, Clone, Deserialize)]
pub struct GetLocationCommand {
    pub id: String,
}

/// Comando de obtenção de detalhes de lugar.
#[derive(Debug, Clone, Deserialize)]
pub struct GetLocationDetailsCommand {
    pub location_id: String,
}

/// Filtros de listagem de lugares.
#[derive(Debug, Clone, Deserialize)]
pub struct ListLocationsFilters {
    pub location_type: Option<String>,
    pub query: Option<String>,
}

/// Converte CreateLocationCommand para CreateLocationInput.
impl From<CreateLocationCommand> for CreateLocationInput {
    fn from(cmd: CreateLocationCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            parent_location_id: cmd.parent_location_id,
            name: cmd.name,
            location_type: crate::domain::location::LocationType::from_str(
                &cmd.location_type,
            )
            .unwrap_or(crate::domain::location::LocationType::PontoInteresse),
            icon_name: cmd.icon_name,
            banner_image_path: cmd.banner_image_path,
            climate_atmosphere: cmd.climate_atmosphere,
            gm_secrets: cmd.gm_secrets,
            arrival_narration: cmd.arrival_narration,
            description: cmd.description,
            government_economy: cmd.government_economy,
            linked_regional_map_id: cmd.linked_regional_map_id,
        }
    }
}

/// Converte UpdateLocationCommand para UpdateLocationInput.
impl From<UpdateLocationCommand> for UpdateLocationInput {
    fn from(cmd: UpdateLocationCommand) -> Self {
        Self {
            parent_location_id: cmd.parent_location_id,
            name: cmd.name,
            location_type: cmd
                .location_type
                .as_deref()
                .and_then(|s| crate::domain::location::LocationType::from_str(s)),
            icon_name: cmd.icon_name,
            banner_image_path: cmd.banner_image_path,
            climate_atmosphere: cmd.climate_atmosphere,
            gm_secrets: cmd.gm_secrets,
            arrival_narration: cmd.arrival_narration,
            description: cmd.description,
            government_economy: cmd.government_economy,
            linked_regional_map_id: cmd.linked_regional_map_id,
        }
    }
}

/// Converte LocationTreeNode para LocationSummaryDto.
impl From<crate::domain::location::LocationTreeNode> for LocationSummaryDto {
    fn from(n: crate::domain::location::LocationTreeNode) -> Self {
        Self {
            id: n.id,
            campaign_id: n.campaign_id,
            parent_location_id: n.parent_location_id,
            name: n.name,
            location_type: n.location_type.as_str().to_string(),
            icon_name: n.icon_name,
            child_count: n.child_count,
            resident_npc_count: n.resident_npc_count,
            linked_regional_map_id: None,
            updated_at: String::new(),
        }
    }
}

/// Converte Location para LocationSummaryDto.
impl From<Location> for LocationSummaryDto {
    fn from(l: Location) -> Self {
        Self {
            id: l.id,
            campaign_id: l.campaign_id,
            parent_location_id: l.parent_location_id,
            name: l.name,
            location_type: l.location_type.as_str().to_string(),
            icon_name: l.icon_name,
            child_count: 0,
            resident_npc_count: 0,
            linked_regional_map_id: l.linked_regional_map_id,
            updated_at: l.updated_at,
        }
    }
}
