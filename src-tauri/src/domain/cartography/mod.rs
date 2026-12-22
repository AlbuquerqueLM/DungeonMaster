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
    pub icon_name: Option<String>, // ícone RPG (game-icons / rpg-awesome)
    pub color: Option<String>,
    pub discovery_status: Option<String>, // "UNKNOWN" | "RUMORED" | "DISCOVERED" | "VISITED"
    pub linked_location_id: Option<String>, // link 1:1 com tabela locations
    pub gm_notes: Option<String>, // notas secretas do GM
    pub visible_to_players: bool, // visível no Modo Live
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
    pub linked_location_id: Option<String>,
    pub linked_location_name: Option<String>,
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
    pub linked_location_id: Option<String>,
    pub linked_location_name: Option<String>,
    pub pin_count: u32,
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

/// Status de exploração de um pin/localidade.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DiscoveryStatus {
    Unknown,
    Rumored,
    Discovered,
    Visited,
}

impl DiscoveryStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            DiscoveryStatus::Unknown => "UNKNOWN",
            DiscoveryStatus::Rumored => "RUMORED",
            DiscoveryStatus::Discovered => "DISCOVERED",
            DiscoveryStatus::Visited => "VISITED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "UNKNOWN" => Some(DiscoveryStatus::Unknown),
            "RUMORED" => Some(DiscoveryStatus::Rumored),
            "DISCOVERED" => Some(DiscoveryStatus::Discovered),
            "VISITED" => Some(DiscoveryStatus::Visited),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            DiscoveryStatus::Unknown => "Desconhecido",
            DiscoveryStatus::Rumored => "Rumor",
            DiscoveryStatus::Discovered => "Descoberto",
            DiscoveryStatus::Visited => "Visitado",
        }
    }
}

/// Modo de transporte para cálculo de tempo de viagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TransportMode {
    Foot,
    ForcedMarch,
    Mount,
    Cart,
    Ship,
    Custom,
}

impl TransportMode {
    pub fn as_str(self) -> &'static str {
        match self {
            TransportMode::Foot => "foot",
            TransportMode::ForcedMarch => "forced_march",
            TransportMode::Mount => "mount",
            TransportMode::Cart => "cart",
            TransportMode::Ship => "ship",
            TransportMode::Custom => "custom",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "foot" => Some(TransportMode::Foot),
            "forced_march" => Some(TransportMode::ForcedMarch),
            "mount" => Some(TransportMode::Mount),
            "cart" => Some(TransportMode::Cart),
            "ship" => Some(TransportMode::Ship),
            "custom" => Some(TransportMode::Custom),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            TransportMode::Foot => "A Pé",
            TransportMode::ForcedMarch => "Marcha Forçada",
            TransportMode::Mount => "Cavalo / Montaria",
            TransportMode::Cart => "Carroça / Caravana",
            TransportMode::Ship => "Navio à Vela",
            TransportMode::Custom => "Personalizado",
        }
    }

    /// Velocidade base em unidades por hora (default: km/h).
    pub fn base_speed(self) -> f64 {
        match self {
            TransportMode::Foot => 4.0,
            TransportMode::ForcedMarch => 6.0,
            TransportMode::Mount => 8.0,
            TransportMode::Cart => 4.0,
            TransportMode::Ship => 10.0,
            TransportMode::Custom => 5.0,
        }
    }
}

/// Modificador de terreno para cálculo de tempo de viagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TerrainModifier {
    PavedRoad,
    OpenField,
    ForestHills,
    MountainsSwamp,
    Custom,
}

impl TerrainModifier {
    pub fn as_str(self) -> &'static str {
        match self {
            TerrainModifier::PavedRoad => "paved_road",
            TerrainModifier::OpenField => "open_field",
            TerrainModifier::ForestHills => "forest_hills",
            TerrainModifier::MountainsSwamp => "mountains_swamp",
            TerrainModifier::Custom => "custom",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "paved_road" => Some(TerrainModifier::PavedRoad),
            "open_field" => Some(TerrainModifier::OpenField),
            "forest_hills" => Some(TerrainModifier::ForestHills),
            "mountains_swamp" => Some(TerrainModifier::MountainsSwamp),
            "custom" => Some(TerrainModifier::Custom),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            TerrainModifier::PavedRoad => "Estrada Pavimentada",
            TerrainModifier::OpenField => "Planície / Campo Aberto",
            TerrainModifier::ForestHills => "Floresta Densa / Colinas",
            TerrainModifier::MountainsSwamp => "Montanhas / Pântano",
            TerrainModifier::Custom => "Personalizado",
        }
    }

    /// Multiplicador de velocidade (1.0 = sem modificador).
    pub fn multiplier(self) -> f64 {
        match self {
            TerrainModifier::PavedRoad => 1.00,
            TerrainModifier::OpenField => 0.85,
            TerrainModifier::ForestHills => 0.60,
            TerrainModifier::MountainsSwamp => 0.40,
            TerrainModifier::Custom => 1.00,
        }
    }
}

/// Vértice de um polígono ou waypoint de uma rota.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapVertex {
    pub x: f64,
    pub y: f64,
}

/// Marcador de localidade (pin) no mapa.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapPin {
    pub id: String,
    pub label: String,
    pub x: f64,
    pub y: f64,
    pub icon_name: Option<String>,
    pub color: Option<String>,
    pub discovery_status: String, // "UNKNOWN" | "RUMORED" | "DISCOVERED" | "VISITED"
    pub linked_location_id: Option<String>,
    pub gm_notes: Option<String>,
    pub visible_to_players: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Polígono de território / facção.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapTerritory {
    pub id: String,
    pub name: String,
    pub faction_name: Option<String>,
    pub fill_color: Option<String>,
    pub border_color: Option<String>,
    pub opacity: Option<f64>,
    pub vertices: Vec<MapVertex>,
    pub notes: Option<String>,
    pub visible_to_players: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Rota traçada persistente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapRoute {
    pub id: String,
    pub name: String,
    pub waypoints: Vec<MapVertex>,
    pub transport_mode: String,
    pub terrain_modifier: String,
    pub total_distance: Option<f64>,
    pub estimated_travel_hours: Option<f64>,
    pub created_at: String,
    pub updated_at: String,
}

/// Payload de anotações do mapa (pins, territórios, rotas).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MapAnnotationsDto {
    pub pins: Vec<MapPin>,
    pub territories: Vec<MapTerritory>,
    pub saved_routes: Vec<MapRoute>,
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

/// Tipo de malha tática para grids de combate.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum GridType {
    Square,
    HexPointy,
    HexFlat,
    None,
}

impl GridType {
    pub fn as_str(self) -> &'static str {
        match self {
            GridType::Square => "SQUARE",
            GridType::HexPointy => "HEX_POINTY",
            GridType::HexFlat => "HEX_FLAT",
            GridType::None => "NONE",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "SQUARE" => Some(GridType::Square),
            "HEX_POINTY" => Some(GridType::HexPointy),
            "HEX_FLAT" => Some(GridType::HexFlat),
            "NONE" => Some(GridType::None),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            GridType::Square => "Quadrada",
            GridType::HexPointy => "Hexagonal (Vértice no Topo)",
            GridType::HexFlat => "Hexagonal (Lado no Topo)",
            GridType::None => "Sem Malha",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            GridType::Square,
            GridType::HexPointy,
            GridType::HexFlat,
            GridType::None,
        ]
    }
}

/// Modo de exploração do grid tático.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ExplorationMode {
    OpenAll,
    FogOfWar,
}

impl ExplorationMode {
    pub fn as_str(self) -> &'static str {
        match self {
            ExplorationMode::OpenAll => "OPEN_ALL",
            ExplorationMode::FogOfWar => "FOG_OF_WAR",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "OPEN_ALL" => Some(ExplorationMode::OpenAll),
            "FOG_OF_WAR" => Some(ExplorationMode::FogOfWar),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            ExplorationMode::OpenAll => "Mapa Aberto (Visível a Todos)",
            ExplorationMode::FogOfWar => "Névoa de Guerra (Exploração)",
        }
    }
}

/// Nível de iluminação ambiente do grid tático.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AmbientLight {
    BrightDay,
    DimTwilight,
    PitchDark,
}

impl AmbientLight {
    pub fn as_str(self) -> &'static str {
        match self {
            AmbientLight::BrightDay => "BRIGHT_DAY",
            AmbientLight::DimTwilight => "DIM_TWILIGHT",
            AmbientLight::PitchDark => "PITCH_DARK",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "BRIGHT_DAY" => Some(AmbientLight::BrightDay),
            "DIM_TWILIGHT" => Some(AmbientLight::DimTwilight),
            "PITCH_DARK" => Some(AmbientLight::PitchDark),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            AmbientLight::BrightDay => "Dia Claro",
            AmbientLight::DimTwilight => "Penumbra",
            AmbientLight::PitchDark => "Escuridão Total",
        }
    }
}

/// Configuração matemática e visual de um grid tático (armazenada em `grid_config_json`).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GridConfig {
    pub grid_type: GridType,
    pub cell_size_px: f64,
    pub offset_x_px: f64,
    pub offset_y_px: f64,
    pub line_color: String,
    pub line_opacity: f64,
    pub scale_per_cell: f64,
    pub scale_unit: String,
    pub exploration_mode: ExplorationMode,
    pub ambient_light: AmbientLight,
}

impl Default for GridConfig {
    fn default() -> Self {
        Self {
            grid_type: GridType::Square,
            cell_size_px: 70.0,
            offset_x_px: 0.0,
            offset_y_px: 0.0,
            line_color: "#4B5563".to_string(),
            line_opacity: 0.5,
            scale_per_cell: 1.5,
            scale_unit: "metros".to_string(),
            exploration_mode: ExplorationMode::FogOfWar,
            ambient_light: AmbientLight::DimTwilight,
        }
    }
}

/// DTO de entrada para atualização de configuração de grid tático.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateGridConfigInput {
    pub map_id: String,
    pub grid_config_json: String,
}

/// Comando de upload de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UploadTacticalGridCommand {
    pub campaign_id: String,
    pub name: String,
    pub image_bytes: Vec<u8>,
    pub tags_json: Option<String>,
}

/// Comando de duplicação de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DuplicateTacticalGridCommand {
    pub map_id: String,
    pub new_name: String,
}

/// Comando de exclusão de grid tático (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteTacticalGridCommand {
    pub id: String,
}

/// Filtros de listagem de grids táticos.
#[derive(Debug, Clone, Deserialize)]
pub struct ListTacticalGridsFilters {
    pub grid_type: Option<String>,
    pub exploration_mode: Option<String>,
    pub ambient_light: Option<String>,
}

/// Resposta de criação de grid tático.
#[derive(Debug, Clone, Serialize)]
pub struct CreateTacticalGridResponse {
    pub map: Map,
    pub tile_metadata: TileMetadata,
}

/// Resposta de upload de grid tático.
#[derive(Debug, Clone, Serialize)]
pub struct UploadTacticalGridResponse {
    pub map: Map,
    pub tile_metadata: TileMetadata,
}

/// Resposta de duplicação de grid tático.
#[derive(Debug, Clone, Serialize)]
pub struct DuplicateTacticalGridResponse {
    pub map: Map,
}

/// Resposta de atualização de configuração de grid.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateGridConfigResponse {
    pub map: Map,
}

/// Tipo de segmento de parede vetorial no grid tático.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WallType {
    /// Parede sólida — bloqueia visão e iluminação completamente.
    SolidWall,
    /// Porta — pode ser aberta, fechada ou trancada.
    Door,
    /// Grade / janela / gradeamento — permite visão parcial, bloqueia movimento.
    WindowOrGrate,
    /// Parede de terreno (rocha, árvore, etc.) — bloqueia visão mas pode não bloquear tudo.
    TerrainWall,
}

impl WallType {
    pub fn as_str(self) -> &'static str {
        match self {
            WallType::SolidWall => "SOLID_WALL",
            WallType::Door => "DOOR",
            WallType::WindowOrGrate => "WINDOW_OR_GRATE",
            WallType::TerrainWall => "TERRAIN_WALL",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "SOLID_WALL" => Some(WallType::SolidWall),
            "DOOR" => Some(WallType::Door),
            "WINDOW_OR_GRATE" => Some(WallType::WindowOrGrate),
            "TERRAIN_WALL" => Some(WallType::TerrainWall),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            WallType::SolidWall => "Parede Sólida",
            WallType::Door => "Porta",
            WallType::WindowOrGrate => "Janela / Grade",
            WallType::TerrainWall => "Parede de Terreno",
        }
    }

    /// Se este tipo de parede bloqueia completamente a visão (opaca).
    pub fn is_opaque(self) -> bool {
        matches!(self, WallType::SolidWall | WallType::TerrainWall)
    }

    /// Se este tipo de parede bloqueia completamente a luz.
    pub fn blocks_light(self) -> bool {
        matches!(self, WallType::SolidWall | WallType::Door)
    }
}

/// Estado de uma porta no grid tático.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DoorState {
    Closed,
    Open,
    Locked,
}

impl DoorState {
    pub fn as_str(self) -> &'static str {
        match self {
            DoorState::Closed => "CLOSED",
            DoorState::Open => "OPEN",
            DoorState::Locked => "LOCKED",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "CLOSED" => Some(DoorState::Closed),
            "OPEN" => Some(DoorState::Open),
            "LOCKED" => Some(DoorState::Locked),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            DoorState::Closed => "Fechada",
            DoorState::Open => "Aberta",
            DoorState::Locked => "Trancada",
        }
    }

    /// Se a porta aberta permite passagem de visão.
    pub fn is_open(self) -> bool {
        matches!(self, DoorState::Open)
    }
}

/// Modo de propagação de luz de uma fonte luminosa.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LightTransportMode {
    /// Luz brilha igualmente em todas as direções até o raio.
    Omnidirectional,
    /// Luz em cone (spotlight) com ângulo de abertura.
    Cone,
    /// Luz em linha (feixe).
    Ray,
}

impl LightTransportMode {
    pub fn as_str(self) -> &'static str {
        match self {
            LightTransportMode::Omnidirectional => "OMNIDIRECTIONAL",
            LightTransportMode::Cone => "CONE",
            LightTransportMode::Ray => "RAY",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "OMNIDIRECTIONAL" => Some(LightTransportMode::Omnidirectional),
            "CONE" => Some(LightTransportMode::Cone),
            "RAY" => Some(LightTransportMode::Ray),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LightTransportMode::Omnidirectional => "Todas as direções",
            LightTransportMode::Cone => "Cone (spotlight)",
            LightTransportMode::Ray => "Feixe (linha)",
        }
    }
}

/// Modo de animação de uma fonte de luz.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LightAnimation {
    None,
    Flicker,       // vela / tocha
    Pulse,         // luz mágica constante
    Strobe,        // alarme / luz de emergência
}

impl LightAnimation {
    pub fn as_str(self) -> &'static str {
        match self {
            LightAnimation::None => "NONE",
            LightAnimation::Flicker => "FLICKER",
            LightAnimation::Pulse => "PULSE",
            LightAnimation::Strobe => "STROBE",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "NONE" => Some(LightAnimation::None),
            "FLICKER" => Some(LightAnimation::Flicker),
            "PULSE" => Some(LightAnimation::Pulse),
            "STROBE" => Some(LightAnimation::Strobe),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            LightAnimation::None => "Estática",
            LightAnimation::Flicker => "Cintilante",
            LightAnimation::Pulse => "Pulsante",
            LightAnimation::Strobe => "Estroboscópica",
        }
    }
}

/// Segmento de parede vetorial (aresta entre dois vértices).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WallSegment {
    pub id: String,
    pub map_id: String,
    /// Tipo de parede (sólida, porta, janela, terreno).
    pub wall_type: String, // serialized as WallType::as_str()
    /// Estado da porta (aplica-se apenas se wall_type = DOOR).
    pub door_state: Option<String>, // serialized as DoorState::as_str()
    /// Vértice inicial (coordenadas em pixels da imagem do grid).
    pub x1: f64,
    pub y1: f64,
    /// Vértice final.
    pub x2: f64,
    pub y2: f64,
    /// Espessura da parede em pixels (para renderização e colisão).
    pub thickness_px: f64,
    /// Se o segmento é ativo (bloqueia visão/luz).
    pub is_active: bool,
    /// Nota do GM sobre este segmento.
    pub gm_notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Fonte de luz dinâmica no grid tático.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LightSource {
    pub id: String,
    pub map_id: String,
    /// Nome descritivo (ex: "Tocha do Guardião", "Lanterna do Grupo").
    pub name: String,
    /// Posição da fonte (coordenadas em pixels da imagem do grid).
    pub x: f64,
    pub y: f64,
    /// Modo de propagação da luz.
    pub transport_mode: String, // serialized as LightTransportMode::as_str()
    /// Raio de luz brilhante (em pixels).
    pub bright_radius_px: f64,
    /// Raio de penumbra / luz fraca (em pixels, >= bright_radius_px).
    pub dim_radius_px: f64,
    /// Cor da luz em hex (ex: "#FFD700").
    pub color: String,
    /// Intensidade da luz brilhante (0.0 a 1.0).
    pub bright_intensity: f64,
    /// Intensidade da penumbra (0.0 a 1.0).
    pub dim_intensity: f64,
    /// Ângulo de abertura do cone (graus), apenas para CONE.
    pub cone_angle_deg: Option<f64>,
    /// Direção do cone em graus, apenas para CONE/RAY.
    pub cone_direction_deg: Option<f64>,
    /// Modo de animação.
    pub animation: String, // serialized as LightAnimation::as_str()
    /// Velocidade da animação (ciclos por segundo).
    pub animation_speed: f64,
    /// Se a fonte de luz está ativa.
    pub is_active: bool,
    /// ID do token/NPC que carrega esta luz (opcional).
    pub carrier_token_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Configuração de Fog of War para um grid tático (armazenada em fog_of_war_json).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FogOfWarConfig {
    /// Modo de exploração do grid.
    pub exploration_mode: String, // serialized as ExplorationMode::as_str()
    /// Iluminação ambiente base.
    pub ambient_light: String, // serialized as AmbientLight::as_str()
    /// Raio de visão padrão dos tokens (em pixels, 0 = iluminação apenas por fontes).
    pub default_vision_radius_px: f64,
    /// Se tokens emitem própria luz (visão própria).
    pub tokens_emit_light: bool,
    /// Se só o GM vê o mapa completo (players veem apenas área explorada).
    pub gm_only_full_vision: bool,
    /// Cor da névoa não explorada (hex).
    pub unexplored_color: String,
    /// Cor da névoa explorada mas não visível (hex).
    pub explored_color: String,
    /// Opacidade da névoa (0.0 a 1.0).
    pub fog_opacity: f64,
    /// Segmentos de parede configurados neste grid.
    pub wall_segments: Vec<WallSegment>,
    /// Fontes de luz configuradas neste grid.
    pub light_sources: Vec<LightSource>,
}

impl Default for FogOfWarConfig {
    fn default() -> Self {
        Self {
            exploration_mode: ExplorationMode::FogOfWar.as_str().to_string(),
            ambient_light: AmbientLight::DimTwilight.as_str().to_string(),
            default_vision_radius_px: 0.0,
            tokens_emit_light: false,
            gm_only_full_vision: true,
            unexplored_color: "#000000".to_string(),
            explored_color: "#2a2a2a".to_string(),
            fog_opacity: 0.85,
            wall_segments: Vec::new(),
            light_sources: Vec::new(),
        }
    }
}

/// Comando de entrada: atualiza fog_of_war_json com paredes e luzes.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateGridFogAndLightingCommand {
    pub map_id: String,
    pub fog_of_war_json: String,
}

/// Comando de entrada: cria segmento de parede.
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

/// Comando de entrada: atualiza segmento de parede.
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

/// Comando de entrada: exclui segmento de parede.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteWallSegmentCommand {
    pub id: String,
}

/// Comando de entrada: lista segmentos de parede de um grid.
#[derive(Debug, Clone, Deserialize)]
pub struct ListWallSegmentsCommand {
    pub map_id: String,
}

/// Resposta de listagem de segmentos de parede.
#[derive(Debug, Clone, Serialize)]
pub struct ListWallSegmentsResponse {
    pub walls: Vec<WallSegment>,
}

/// Comando de entrada: cria fonte de luz.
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

/// Comando de entrada: atualiza fonte de luz.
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

/// Comando de entrada: exclui fonte de luz.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLightSourceCommand {
    pub id: String,
}

/// Comando de entrada: lista fontes de luz de um grid.
#[derive(Debug, Clone, Deserialize)]
pub struct ListLightSourcesCommand {
    pub map_id: String,
}

/// Resposta de listagem de fontes de luz.
#[derive(Debug, Clone, Serialize)]
pub struct ListLightSourcesResponse {
    pub lights: Vec<LightSource>,
}

/// Resposta de atualização de fog e iluminação.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateGridFogAndLightingResponse {
    pub map_id: String,
}

/// Módulo de domínio `cartography` (marcador DDD).
pub struct CartographyModule;

impl DomainModule for CartographyModule {
    fn name(&self) -> &'static str {
        "cartography"
    }
}
