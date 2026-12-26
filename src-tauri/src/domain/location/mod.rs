// ============================================================================
// DungeonMaster — Domínio de Lugares (Passo 20/50)
// Entidades puras, Value Objects e trait de repositório (agnóstico de framework)
// para a Wiki de Worldbuilding com árvore hierárquica e hidratação de residentes.
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Tipo de lugar na hierarquia geográfica da campanha.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LocationType {
    Continente,
    ReinoNacao,
    Cidade,
    Vila,
    MasmorraRuina,
    EstabelecimentoTaverna,
    PontoInteresse,
}

impl LocationType {
    pub fn as_str(self) -> &'static str {
        match self {
            LocationType::Continente => "CONTINENTE",
            LocationType::ReinoNacao => "REINO_NACAO",
            LocationType::Cidade => "CIDADE",
            LocationType::Vila => "VILA",
            LocationType::MasmorraRuina => "MASMORRA_RUINA",
            LocationType::EstabelecimentoTaverna => "ESTABELECIMENTO_TAVERNA",
            LocationType::PontoInteresse => "PONTO_INTERESSE",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "CONTINENTE" => Some(LocationType::Continente),
            "REINO_NACAO" => Some(LocationType::ReinoNacao),
            "CIDADE" => Some(LocationType::Cidade),
            "VILA" => Some(LocationType::Vila),
            "MASMORRA_RUINA" => Some(LocationType::MasmorraRuina),
            "ESTABELECIMENTO_TAVERNA" => Some(LocationType::EstabelecimentoTaverna),
            "PONTO_INTERESSE" => Some(LocationType::PontoInteresse),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LocationType::Continente => "Continente",
            LocationType::ReinoNacao => "Reino / Nação",
            LocationType::Cidade => "Cidade",
            LocationType::Vila => "Vila",
            LocationType::MasmorraRuina => "Masmorra / Ruína",
            LocationType::EstabelecimentoTaverna => "Estabelecimento / Taverna",
            LocationType::PontoInteresse => "Ponto de Interesse",
        }
    }

    pub fn icon(self) -> &'static str {
        match self {
            LocationType::Continente => "game-icons:globe",
            LocationType::ReinoNacao => "game-icons:crown",
            LocationType::Cidade => "game-icons:city",
            LocationType::Vila => "game-icons:village",
            LocationType::MasmorraRuina => "game-icons:skull",
            LocationType::EstabelecimentoTaverna => "game-icons:tavern",
            LocationType::PontoInteresse => "game-icons:map-marker",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            LocationType::Continente,
            LocationType::ReinoNacao,
            LocationType::Cidade,
            LocationType::Vila,
            LocationType::MasmorraRuina,
            LocationType::EstabelecimentoTaverna,
            LocationType::PontoInteresse,
        ]
    }
}

/// Status de um NPC residente.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NpcStatus {
    Alive,
    Dead,
}

impl NpcStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            NpcStatus::Alive => "alive",
            NpcStatus::Dead => "dead",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "alive" => Some(NpcStatus::Alive),
            "dead" => Some(NpcStatus::Dead),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            NpcStatus::Alive => "Vivo",
            NpcStatus::Dead => "Morto",
        }
    }
}

/// NPC residente hidratado a partir de `character_sheets` + `npcs_metadata`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResidentNpc {
    pub id: String,
    pub name: String,
    pub player_name: Option<String>,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub occupation: Option<String>,
    pub status: NpcStatus,
}

/// Missão relacionada a um lugar.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkedQuest {
    pub id: String,
    pub title: String,
    pub status: String,
}

/// Mapa regional associado a um lugar (vínculo bidirecional).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkedRegionalMap {
    pub id: String,
    pub name: String,
    pub thumbnail_path: Option<String>,
}

/// Entrada de uma árvore de lugares (nó com seus filhos).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationTreeNode {
    pub id: String,
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: LocationType,
    pub icon_name: Option<String>,
    pub child_count: u32,
    pub resident_npc_count: u32,
    pub children: Vec<LocationTreeNode>,
}

/// Resumo de lugar para listagem plana.
#[derive(Debug, Clone, Serialize)]
pub struct LocationSummary {
    pub id: String,
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: LocationType,
    pub icon_name: Option<String>,
    pub child_count: u32,
    pub resident_npc_count: u32,
    pub linked_regional_map_id: Option<String>,
    pub updated_at: String,
}

/// Entidade pura de domínio: um lugar da campanha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Location {
    pub id: String,
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: LocationType,
    pub icon_name: Option<String>,
    pub banner_image_path: Option<String>,
    pub climate_atmosphere: Option<String>,
    pub gm_secrets: Option<String>,
    pub arrival_narration: Option<String>,
    pub description: Option<String>,
    pub government_economy: Option<String>,
    pub linked_regional_map_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Página da wiki de lugar completamente hidratada.
#[derive(Debug, Clone, Serialize)]
pub struct LocationDetails {
    pub location: Location,
    pub ancestors: Vec<LocationSummary>,
    pub children: Vec<LocationSummary>,
    pub resident_npcs: Vec<ResidentNpc>,
    pub linked_quests: Vec<LinkedQuest>,
    pub linked_regional_map: Option<LinkedRegionalMap>,
}

/// DTO de entrada para criação de lugar.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateLocationInput {
    pub campaign_id: String,
    pub parent_location_id: Option<String>,
    pub name: String,
    pub location_type: LocationType,
    pub icon_name: Option<String>,
    pub banner_image_path: Option<String>,
    pub climate_atmosphere: Option<String>,
    pub gm_secrets: Option<String>,
    pub arrival_narration: Option<String>,
    pub description: Option<String>,
    pub government_economy: Option<String>,
    pub linked_regional_map_id: Option<String>,
}

/// DTO de entrada para atualização de lugar.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateLocationInput {
    pub parent_location_id: Option<Option<String>>,
    pub name: Option<String>,
    pub location_type: Option<LocationType>,
    pub icon_name: Option<Option<String>>,
    pub banner_image_path: Option<Option<String>>,
    pub climate_atmosphere: Option<Option<String>>,
    pub gm_secrets: Option<Option<String>>,
    pub arrival_narration: Option<Option<String>>,
    pub description: Option<Option<String>>,
    pub government_economy: Option<Option<String>>,
    pub linked_regional_map_id: Option<Option<String>>,
}

/// Resposta de criação/atualização/obtenção de lugar.
#[derive(Debug, Clone, Serialize)]
pub struct CreateLocationResponse {
    pub location: Location,
}

#[derive(Debug, Clone, Serialize)]
pub struct GetLocationResponse {
    pub location: Location,
}

#[derive(Debug, Clone, Serialize)]
pub struct ListLocationsTreeResponse {
    pub locations: Vec<LocationTreeNode>,
}

#[derive(Debug, Clone, Serialize)]
pub struct GetLocationDetailsResponse {
    pub details: LocationDetails,
}

#[derive(Debug, Clone, Serialize)]
pub struct UpdateLocationResponse {
    pub location: Location,
}

#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLocationCommand {
    pub id: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct DeleteLocationResponse {
    pub id: String,
    pub success: bool,
}

/// Erro específico de domínio de lugar.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct LocationError {
    pub code: String,
    pub message: String,
}

impl LocationError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "LOCATION_NOT_FOUND".to_string(),
            message: format!("Lugar não encontrado: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "LOCATION_VALIDATION".to_string(),
            message,
        }
    }

    pub fn cycle_detected(id: &str) -> Self {
        Self {
            code: "LOCATION_CYCLE".to_string(),
            message: format!("Não é possível definir o lugar {id} como pai de si mesmo ou de seus ancestrais (ciclo na hierarquia)."),
        }
    }
}

/// Módulo de domínio `location` (marcador DDD).
pub struct LocationModule;

impl DomainModule for LocationModule {
    fn name(&self) -> &'static str {
        "location"
    }
}
