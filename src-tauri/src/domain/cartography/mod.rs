// ============================================================================
// DungeonMaster — Domínio de Cartografia (Passo 17/50)
// Entidades puras, Value Objects e trait de repositório para mapas
// (Mapa Mundi, Mapas Regionais, Grids Táticos).
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Tipo de mapa.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum MapType {
    /// Mapa Mundi (um por campanha, alta resolução com tiles).
    World,
    /// Mapa Regional.
    Regional,
    /// Grid Tático de Combate.
    TacticalGrid,
}

impl MapType {
    pub fn as_str(self) -> &'static str {
        match self {
            MapType::World => "WORLD",
            MapType::Regional => "REGIONAL",
            MapType::TacticalGrid => "TACTICAL_GRID",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "WORLD" => Some(MapType::World),
            "REGIONAL" => Some(MapType::Regional),
            "TACTICAL_GRID" => Some(MapType::TacticalGrid),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            MapType::World => "Mapa Mundi",
            MapType::Regional => "Mapa Regional",
            MapType::TacticalGrid => "Grid Tático",
        }
    }
}

/// Configuração de calibragem de escala de um mapa.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScaleConfig {
    /// Pixels por unidade de distância do mundo.
    pub pixels_per_unit: f64,
    /// Nome da unidade (ex: "km", "milhas", "léguas").
    pub unit_name: String,
    /// Velocidades de deslocamento por tipo de terreno (unidades por hora).
    pub travel_speeds_json: String,
}

impl Default for ScaleConfig {
    fn default() -> Self {
        Self {
            pixels_per_unit: 10.0,
            unit_name: "km".to_string(),
            travel_speeds_json: "{}".to_string(),
        }
    }
}

/// Marcador posicionável no mapa (ex: posição da party, local de interesse).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapMarker {
    pub id: String,
    pub label: String,
    pub x: f64, // coordenada X em pixels da imagem original
    pub y: f64, // coordenada Y em pixels da imagem original
    pub marker_type: String, // ex: "party", "city", "dungeon", "camp"
    pub color: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Metadados da matriz de tiles gerada para um mapa.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TileMetadata {
    pub cols: u32,
    pub rows: u32,
    pub tile_size: u32,
    pub total_width_px: u32,
    pub total_height_px: u32,
    pub tile_dir: String,
}

/// Entidade pura de domínio: um mapa de cartografia.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Map {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub map_type: MapType,
    pub image_path: String,
    pub width_px: u32,
    pub height_px: u32,
    pub scale_config_json: String,
    pub grid_config_json: String,
    pub fog_of_war_json: String,
    pub markers_json: String,
    pub tile_metadata_json: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Resumo de mapa para listagem.
#[derive(Debug, Clone, Serialize)]
pub struct MapSummary {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub map_type: MapType,
    pub image_path: String,
    pub width_px: u32,
    pub height_px: u32,
    pub thumbnail_path: Option<String>,
    pub updated_at: String,
}

/// DTO de entrada para criação de mapa.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateMapInput {
    pub campaign_id: String,
    pub name: String,
    pub map_type: MapType,
    pub image_path: String,
    pub width_px: u32,
    pub height_px: u32,
}

/// DTO de entrada para atualização de escala de mapa.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateMapScaleConfigInput {
    pub map_id: String,
    pub scale_config_json: String,
}

/// DTO de entrada para atualização da posição da party.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdatePartyPositionInput {
    pub map_id: String,
    pub x: f64,
    pub y: f64,
    pub current_location_id: Option<String>,
}

/// Resposta de obtenção de mapa.
#[derive(Debug, Clone, Serialize)]
pub struct GetMapResponse {
    pub map: Map,
}

/// Resposta de listagem de mapas.
#[derive(Debug, Clone, Serialize)]
pub struct ListMapsResponse {
    pub maps: Vec<MapSummary>,
}

/// Erro específico de domínio de cartografia.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct MapError {
    pub code: String,
    pub message: String,
}

impl MapError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "MAP_NOT_FOUND".to_string(),
            message: format!("Mapa não encontrado: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "MAP_VALIDATION".to_string(),
            message,
        }
    }

    pub fn import_error(message: String) -> Self {
        Self {
            code: "MAP_IMPORT_ERROR".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `cartography` (marcador DDD).
pub struct CartographyModule;

impl DomainModule for CartographyModule {
    fn name(&self) -> &'static str {
        "cartography"
    }
}
