// ============================================================================
// DungeonMaster — Repositório de Lugares (Passo 20/50)
// Contrato agnóstico de framework para persistência e hidratação de lugares
// com árvore hierárquica e vínculo bidirecional com mapas regionais.
// ============================================================================

use crate::domain::location::repository::LocationRepository;
use crate::domain::location::{
    CreateLocationInput, Location, LocationDetails, LocationSummary, LocationTreeNode,
    UpdateLocationInput,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistência e hidratação de lugares da Wiki de Worldbuilding.
#[async_trait]
pub trait LocationRepository: Send + Sync {
    /// Cria um novo lugar e retorna a entidade criada.
    async fn create(&self, input: CreateLocationInput) -> Result<Location, AppError>;

    /// Busca um lugar pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Location>, AppError>;

    /// Lista todos os lugares de uma campanha em árvore hierárquica
    /// (nós raiz com filhos recursivos), incluindo contagem de sub-lugares
    /// e contagem de NPCs residentes.
    async fn list_locations_tree(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<LocationTreeNode>, AppError>;

    /// Lista lugares de forma plana (para seletores e vinculamento).
    async fn list_locations_flat(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<LocationSummary>, AppError>;

    /// Atualiza um lugar existente e retorna a entidade atualizada.
    async fn update(
        &self,
        id: &str,
        input: UpdateLocationInput,
    ) -> Result<Location, AppError>;

    /// Exclui um lugar pelo ID (prevenção de ciclo já é feita antes no caso de uso).
    async fn delete(&self, id: &str) -> Result<(), AppError>;

    /// Retorna a página da wiki do lugar totalmente hidratada:
    /// trilha de ancestrais, sub-lugares, NPCs residentes, missões relacionadas
    /// e mapa regional vinculado.
    async fn find_details_by_id(
        &self,
        location_id: &str,
    ) -> Result<Option<LocationDetails>, AppError>;

    /// Verifica se definir `parent_id` como pai de `location_id` criaria um ciclo
    /// na hierarquia (um lugar não pode ser pai de si mesmo nem de seus ancestrais).
    async fn would_create_cycle(
        &self,
        location_id: &str,
        parent_id: &str,
    ) -> Result<bool, AppError>;

    /// Conta o número de sub-lugares diretos de um lugar.
    async fn count_children(
        &self,
        parent_location_id: &str,
    ) -> Result<u32, AppError>;

    /// Conta o número de NPCs residentes em um lugar.
    async fn count_resident_npcs(
        &self,
        location_id: &str,
    ) -> Result<u32, AppError>;
}
