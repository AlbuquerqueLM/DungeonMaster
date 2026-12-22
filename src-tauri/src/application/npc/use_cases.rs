// ============================================================================
// DungeonMaster — Casos de Uso de NPCs (Passo 21/50)
// Orquestração sobre NpcRepository para a Wiki de Personagens Não-Jogadores.
// ============================================================================

use crate::application::npc::dto::{
    CreateNpcCommand, CreateNpcResponse, DeleteNpcCommand, DeleteNpcResponse,
    GetNpcCommand, GetNpcDetailsCommand, GetNpcDetailsResponse, GetNpcResponse,
    ListNpcsFilters, ListNpcsResponse, UpdateNpcCommand, UpdateNpcResponse,
};
use crate::application::npc::dto::NpcSummaryDto;
use crate::domain::npc::repository::NpcRepository;
use crate::domain::npc::{
    CreateNpcInput, DialogueQaEntry, NpcDisposition, NpcStatus, UpdateNpcInput,
};
use crate::infrastructure::database::npc_repository::SqliteNpcRepository;

/// Caso de uso: criar NPC.
pub struct CreateNpcUseCase {
    repo: SqliteNpcRepository,
}

impl CreateNpcUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateNpcCommand,
    ) -> Result<CreateNpcResponse, crate::error::AppError> {
        let domain_input: CreateNpcInput = input.into();

        if domain_input.name.trim().is_empty() {
            return Err(crate::error::AppError::Domain(
                "O nome do NPC não pode ser vazio.".to_string(),
            ));
        }

        // Se há um lugar de residência, valida que ele existe e pertence à mesma campanha.
        if let Some(location_id) = &domain_input.home_location_id {
            // Validação de existência feita no repositório (find_by_id do lugar).
        }

        let npc = self.repo.create(domain_input).await?;
        Ok(CreateNpcResponse { npc: npc.into() })
    }
}

/// Caso de uso: obter NPC pelo ID.
pub struct GetNpcUseCase {
    repo: SqliteNpcRepository,
}

impl GetNpcUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetNpcCommand,
    ) -> Result<GetNpcResponse, crate::error::AppError> {
        let npc = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!("NPC não encontrado: {}", input.id))
            })?;
        Ok(GetNpcResponse {
            npc: npc.into(),
        })
    }
}

/// Caso de uso: listar NPCs de uma campanha (com filtros opcionais).
pub struct ListNpcsUseCase {
    repo: SqliteNpcRepository,
}

impl ListNpcsUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        filters: Option<ListNpcsFilters>,
    ) -> Result<ListNpcsResponse, crate::error::AppError> {
        let npcs = self.repo.list_by_campaign(campaign_id).await?;

        let mut npcs: Vec<NpcSummaryDto> = npcs
            .into_iter()
            .map(Into::into)
            .collect();

        // Aplica filtros no frontend-friendly.
        if let Some(f) = filters {
            if let Some(disposition) = &f.disposition {
                npcs.retain(|n| n.disposition == *disposition);
            }
            if let Some(status) = &f.status {
                npcs.retain(|n| n.status == *status);
            }
            if let Some(home_location_id) = &f.home_location_id {
                npcs.retain(|n| n.home_location_id.as_deref() == Some(home_location_id));
            }
            if let Some(query) = &f.query {
                let q = query.to_lowercase();
                npcs.retain(|npc| {
                    npc.name.to_lowercase().contains(&q)
                        || npc
                            .role_or_title
                            .as_deref()
                            .map(|r| r.to_lowercase().contains(&q))
                            .unwrap_or(false)
                        || npc
                            .faction
                            .as_deref()
                            .map(|f| f.to_lowercase().contains(&q))
                            .unwrap_or(false)
                });
            }
        }

        Ok(ListNpcsResponse { npcs })
    }
}

/// Caso de uso: atualizar NPC.
pub struct UpdateNpcUseCase {
    repo: SqliteNpcRepository,
}

impl UpdateNpcUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateNpcCommand,
    ) -> Result<UpdateNpcResponse, crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!("NPC não encontrado: {}", input.id))
            })?;

        let domain_input: UpdateNpcInput = input.into();
        let npc = self.repo.update(&input.id, domain_input).await?;

        Ok(UpdateNpcResponse {
            npc: npc.into(),
        })
    }
}

/// Caso de uso: excluir NPC.
pub struct DeleteNpcUseCase {
    repo: SqliteNpcRepository,
}

impl DeleteNpcUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteNpcCommand,
    ) -> Result<DeleteNpcResponse, crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!("NPC não encontrado: {}", input.id))
            })?;

        self.repo.delete(&input.id).await?;

        Ok(DeleteNpcResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Caso de uso: obter detalhes hidratados do NPC (dossiê de interpretação).
pub struct GetNpcDetailsUseCase {
    repo: SqliteNpcRepository,
}

impl GetNpcDetailsUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetNpcDetailsCommand,
    ) -> Result<GetNpcDetailsResponse, crate::error::AppError> {
        let details = self
            .repo
            .find_details_by_id(&input.npc_id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!(
                    "NPC não encontrado: {}",
                    input.npc_id
                ))
            })?;

        Ok(GetNpcDetailsResponse {
            details: NpcDetailsResponse {
                npc: details.npc.into(),
                home_location: details.home_location.map(Into::into),
                linked_quests: details
                    .linked_quests
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                dialogue_qa: details
                    .dialogue_qa
                    .into_iter()
                    .map(Into::into)
                    .collect(),
            },
        })
    }
}

/// Converte DialogueQaEntry (domain) para DialogueQaEntryDto.
impl From<crate::domain::npc::DialogueQaEntry> for crate::application::npc::dto::DialogueQaEntryDto {
    fn from(e: crate::domain::npc::DialogueQaEntry) -> Self {
        Self {
            id: e.id,
            question: e.question,
            answer: e.answer,
            topic: e.topic,
            reveal_condition: e.reveal_condition,
            revealed: e.revealed,
            created_at: e.created_at,
            updated_at: e.updated_at,
        }
    }
}

/// Converte NpcHomeLocation (domain) para NpcHomeLocationDto.
impl From<crate::domain::npc::NpcHomeLocation> for crate::application::npc::dto::NpcHomeLocationDto {
    fn from(l: crate::domain::npc::NpcHomeLocation) -> Self {
        Self {
            id: l.id,
            name: l.name,
            location_type: l.location_type,
        }
    }
}

/// Converte LinkedNpcQuest (domain) para LinkedNpcQuestDto.
impl From<crate::domain::npc::LinkedNpcQuest> for crate::application::npc::dto::LinkedNpcQuestDto {
    fn from(q: crate::domain::npc::LinkedNpcQuest) -> Self {
        Self {
            id: q.id,
            title: q.title,
            status: q.status,
        }
    }
}

/// Converte NpcDisposition para string para uso em casos de uso.
pub fn npc_disposition_to_str(disposition: NpcDisposition) -> &'static str {
    disposition.as_str()
}

/// Converte NpcStatus para string para uso em casos de uso.
pub fn npc_status_to_str(status: NpcStatus) -> &'static str {
    status.as_str()
}
