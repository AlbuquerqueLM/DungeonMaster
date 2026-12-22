// ============================================================================
// DungeonMaster — Trait de Repositório de Cartografia (Passo 17/50)
// Contrato agnostico de framework para persistencia de mapas.
// ============================================================================

use crate::domain::cartography::{
    CreateMapInput, Map, MapSummary, UpdateMapScaleConfigInput,
    UpdatePartyPositionInput,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistencia de mapas (Mapa Mundi, Regionais, Grids Taticos).
#[async_trait]
pub trait MapRepository: Send + Sync {
    /// Busca um mapa pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Map>, AppError>;

    /// Lista todos os mapas de uma campanha.
    async fn list_by_campaign(&self, campaign_id: &str) -> Result<Vec<MapSummary>, AppError>;

    /// Lista apenas os Mapas Mundi (map_type = WORLD) de uma campanha.
    async fn list_world_maps(&self, campaign_id: &str) -> Result<Vec<MapSummary>, AppError>;

    /// Cria um novo mapa e retorna a entidade persistida.
    async fn create(&self, input: CreateMapInput) -> Result<Map, AppError>;

    /// Atualiza campos de um mapa existente e retorna a entidade atualizada.
    #[allow(clippy::too_many_arguments)]
    async fn update(
        &self,
        id: &str,
        name: Option<String>,
        image_path: Option<String>,
        scale_config_json: Option<String>,
        grid_config_json: Option<String>,
        fog_of_war_json: Option<String>,
        markers_json: Option<String>,
        tile_metadata_json: Option<String>,
    ) -> Result<Map, AppError>;

    /// Atualiza a calibragem de escala de um mapa.
    async fn update_scale_config(
        &self,
        input: UpdateMapScaleConfigInput,
    ) -> Result<Map, AppError>;

    /// Atualiza a posição da party no mapa.
    async fn update_party_position(
        &self,
        input: UpdatePartyPositionInput,
    ) -> Result<Map, AppError>;

    /// Exclui um mapa pelo ID.
    async fn delete(&self, id: &str) -> Result<(), AppError>;

    /// Lista os IDs dos mapas usados como referência por outras entidades
    /// (para evitar exclusão de mapas em uso).
    async fn count_references(&self, map_id: &str) -> Result<u32, AppError>;
}
