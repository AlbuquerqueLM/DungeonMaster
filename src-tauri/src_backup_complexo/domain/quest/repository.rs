// ============================================================================
// DungeonMaster — Repositório de Missões (Quests) (Passo 13/50)
// Trait do repositório (agnóstico de framework). Implementado com SQLx.
// ============================================================================

#[allow(unused_imports)]
use crate::infrastructure::database::DatabasePool;
use crate::domain::quest::{
    CreateQuestInput, MoveReorderQuestInput, Quest, QuestDetailDto, QuestSummary,
    ResolveQuestOutcomeInput, UpdateQuestDetailsInput, UpdateQuestInput,
};
use serde::Serialize;

/// Trait de repositório de missões.
#[async_trait::async_trait]
pub trait QuestRepository: Send + Sync {
    /// Cria uma nova missão e retorna a entidade criada.
    async fn create(&self, input: CreateQuestInput) -> Result<Quest, crate::error::AppError>;

    /// Busca uma missão pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Quest>, crate::error::AppError>;

    /// Lista todas as missões de uma campanha ordenadas por sort_order ASC, updated_at DESC.
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<QuestSummary>, crate::error::AppError>;

    /// Atualiza uma missão existente.
    async fn update(&self, id: &str, input: UpdateQuestInput) -> Result<Quest, crate::error::AppError>;

    /// Move e reordena uma missão (alterna status e posição ordinal) de forma atômica.
    async fn move_and_reorder(
        &self,
        input: MoveReorderQuestInput,
    ) -> Result<Quest, crate::error::AppError>;

    /// Exclui uma missão.
    async fn delete(&self, id: &str) -> Result<(), crate::error::AppError>;

    /// Contagem de missões ativas (status = ACTIVE).
    async fn count_active(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Contagem de missões concluídas (status = COMPLETED).
    async fn count_completed(&self, campaign_id: &str) -> Result<i64, crate::error::AppError>;

    /// Busca missão detalhada (hidratada com entidades vinculadas e histórico de desfecho).
    async fn find_detail_by_id(
        &self,
        id: &str,
    ) -> Result<Option<QuestDetailDto>, crate::error::AppError>;

    /// Atualiza detalhes granulares da missão.
    async fn update_details(
        &self,
        id: &str,
        input: UpdateQuestDetailsInput,
    ) -> Result<QuestDetailDto, crate::error::AppError>;

    /// Resolve o desfecho de uma missão (encerramento com relatório real da mesa).
    async fn resolve_outcome(
        &self,
        input: ResolveQuestOutcomeInput,
    ) -> Result<QuestDetailDto, crate::error::AppError>;
}

/// DTO de resumo de progresso de missão para o dashboard.
#[derive(Debug, Clone, Serialize)]
pub struct QuestProgressDto {
    pub id: String,
    pub title: String,
    pub status: String,
    pub objectives_completed: i32,
    pub objectives_total: i32,
    pub progress_percent: f32,
}
