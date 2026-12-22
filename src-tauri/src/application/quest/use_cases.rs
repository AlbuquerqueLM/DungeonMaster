// ============================================================================
// DungeonMaster — Casos de Uso de Missões (Quests) (Passo 13/50)
// Orquestração sobre QuestRepository (generico sobre o trait).
// ============================================================================

use crate::application::quest::dto::{
    CreateQuestCommand, CreateQuestResponse, DeleteQuestCommand, GetQuestResponse,
    ListQuestsResponse, MoveReorderQuestCommand, MoveReorderQuestResponse,
    QuickCreateQuestCommand, QuickCreateQuestResponse, UpdateQuestCommand,
};
use crate::domain::quest::repository::QuestRepository;
use crate::domain::quest::{QuestStatus, QuickCreateQuestInput};
use crate::infrastructure::database::quest_repository::SqliteQuestRepository;
/// Caso de uso: listar missões de uma campanha (ordenadas por sort_order).
pub struct ListQuestsUseCase {
    repo: SqliteQuestRepository,
}

impl ListQuestsUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
    ) -> Result<ListQuestsResponse, crate::error::AppError> {
        let quests = self.repo.list_by_campaign(campaign_id).await?;
        Ok(ListQuestsResponse {
            quests: quests.into_iter().map(|q| q.into()).collect(),
        })
    }
}

/// Caso de uso: criar missão.
pub struct CreateQuestUseCase {
    repo: SqliteQuestRepository,
}

impl CreateQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateQuestCommand,
    ) -> Result<CreateQuestResponse, crate::error::AppError> {
        let domain_input: crate::domain::quest::CreateQuestInput = input.into();
        let quest = self.repo.create(domain_input).await?;
        Ok(CreateQuestResponse { quest: quest.into() })
    }
}

/// Caso de uso: obter missão por ID.
pub struct GetQuestUseCase {
    repo: SqliteQuestRepository,
}

impl GetQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, id: &str) -> Result<GetQuestResponse, crate::error::AppError> {
        let quest = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("missão não encontrada: {id}")))?;
        Ok(GetQuestResponse { quest: quest.into() })
    }
}

/// Caso de uso: atualizar missão.
pub struct UpdateQuestUseCase {
    repo: SqliteQuestRepository,
}

impl UpdateQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateQuestCommand,
    ) -> Result<GetQuestResponse, crate::error::AppError> {
        let domain_input: crate::domain::quest::UpdateQuestInput = input.clone().into();
        let quest = self.repo.update(&input.id, domain_input).await?;
        Ok(GetQuestResponse { quest: quest.into() })
    }
}

/// Caso de uso: mover e reordenar missão (drag-and-drop entre colunas).
pub struct MoveReorderQuestUseCase {
    repo: SqliteQuestRepository,
}

impl MoveReorderQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: MoveReorderQuestCommand,
    ) -> Result<MoveReorderQuestResponse, crate::error::AppError> {
        let domain_input: crate::domain::quest::MoveReorderQuestInput = input.into();
        let quest = self.repo.move_and_reorder(domain_input).await?;
        Ok(MoveReorderQuestResponse { quest: quest.into() })
    }
}

/// Caso de uso: criação relâmpago inline (rodape da coluna do Kanban).
pub struct QuickCreateQuestUseCase {
    repo: SqliteQuestRepository,
}

impl QuickCreateQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: QuickCreateQuestCommand,
    ) -> Result<QuickCreateQuestResponse, crate::error::AppError> {
        let domain_input: QuickCreateQuestInput = input.into();
        let quest = self.repo.create(domain_input.into()).await?;
        Ok(QuickCreateQuestResponse { quest: quest.into() })
    }
}

/// Caso de uso: excluir missão.
pub struct DeleteQuestUseCase {
    repo: SqliteQuestRepository,
}

impl DeleteQuestUseCase {
    pub fn new(repo: SqliteQuestRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, input: DeleteQuestCommand) -> Result<(), crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("missão não encontrada: {}", input.id)))?;
        self.repo.delete(&input.id).await
    }
}

/// Converte QuickCreateQuestInput (domain) para CreateQuestInput (domain).
impl From<QuickCreateQuestInput> for crate::domain::quest::CreateQuestInput {
    fn from(input: QuickCreateQuestInput) -> Self {
        Self {
            campaign_id: input.campaign_id,
            title: input.title,
            status: Some(input.status),
            priority: None,
            difficulty: None,
            description: None,
            faction_or_patron: None,
            icon_name: None,
        }
    }
}

/// Converte QuestStatus para string para uso em casos de uso.
pub fn quest_status_to_str(status: QuestStatus) -> &'static str {
    status.as_str()
}
