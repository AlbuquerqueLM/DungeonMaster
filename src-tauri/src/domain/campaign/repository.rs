use crate::domain::campaign::{
    Campaign, CampaignSummary, CreateCampaignInput, UpdateCampaignInput,
};

/// Trait de repositório de campanha (agnóstico de framework).
///
/// Implementado na camada infrastructure com SQLx.
#[async_trait::async_trait]
pub trait CampaignRepository: Send + Sync {
    /// Cria uma nova campanha e retorna a entidade criada.
    async fn create(&self, input: CreateCampaignInput) -> Result<Campaign, crate::error::AppError>;

    /// Busca uma campanha pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Campaign>, crate::error::AppError>;

    /// Lista todas as campanhas ordenadas por updated_at DESC.
    async fn list_all(&self) -> Result<Vec<CampaignSummary>, crate::error::AppError>;

    /// Atualiza uma campanha existente.
    async fn update(&self, id: &str, input: UpdateCampaignInput) -> Result<Campaign, crate::error::AppError>;

    /// Exclui uma campanha e todas as entidades vinculadas (cascade).
    async fn delete(&self, id: &str) -> Result<(), crate::error::AppError>;

    /// Atualiza o timestamp de último acesso da campanha.
    async fn touch_access(&self, id: &str) -> Result<(), crate::error::AppError>;
}
