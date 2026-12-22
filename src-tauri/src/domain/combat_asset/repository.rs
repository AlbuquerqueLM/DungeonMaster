// ============================================================================
// DungeonMaster — Repositório de Ativos de Combate (Passo 24/50)
// Contrato agnóstico de framework para persistência de ativos da biblioteca
// de combate (Tokens, Cenários, Armas, Efeitos).
// ============================================================================

use crate::domain::combat_asset::repository::CombatAssetRepository;
use crate::domain::combat_asset::{
    CreateCombatAssetInput, CombatAsset, CombatAssetSummary, UpdateCombatAssetInput,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistência e consulta de ativos da Biblioteca de Combate.
#[async_trait]
pub trait CombatAssetRepository: Send + Sync {
    /// Cria um novo ativo na biblioteca e retorna a entidade criada.
    async fn create(&self, input: CreateCombatAssetInput) -> Result<CombatAsset, AppError>;

    /// Busca um ativo pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<CombatAsset>, AppError>;

    /// Lista todos os ativos de uma campanha (resumo para catálogo).
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<CombatAssetSummary>, AppError>;

    /// Atualiza um ativo existente e retorna a entidade atualizada.
    async fn update(
        &self,
        id: &str,
        input: UpdateCombatAssetInput,
    ) -> Result<CombatAsset, AppError>;

    /// Exclui um ativo pelo ID.
    async fn delete(&self, id: &str) -> Result<(), AppError>;
}
