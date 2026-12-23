// ============================================================================
// DungeonMaster — Casos de Uso de NPCs (Passo 21/50 + 43/50)
// Orquestração sobre o repositório de NPCs com stat blocks compactos
// e instanciação rápida em combate.
// ============================================================================

use crate::application::npc::dto::{
    CreateNpcCommand, CreateNpcResponse, DeleteNpcCommand, DeleteNpcResponse,
    GetNpcCommand, GetNpcDetailsCommand, GetNpcDetailsResponse, GetNpcResponse,
    GetNpcStatBlockTemplateCommand, GetNpcStatBlockTemplateResponse,
    ListNpcsFilters, ListNpcsResponse, SpawnNpcIntoActiveBattleCommand,
    SpawnNpcIntoActiveBattleResponse, UpdateNpcCommand, UpdateNpcResponse,
};
use crate::error::AppError;
use crate::infrastructure::database::npc_repository::SqliteNpcRepository;

/// Caso de uso: lista NPCs de uma campanha.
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
        filters: &ListNpcsFilters,
    ) -> Result<ListNpcsResponse, AppError> {
        self.repo.list_by_campaign(campaign_id).await
    }
}

/// Caso de uso: obtém um NPC pelo ID.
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
    ) -> Result<GetNpcResponse, AppError> {
        let npc = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("NPC não encontrado: {}", input.id)))?;
        Ok(GetNpcResponse { npc })
    }
}

/// Caso de uso: cria um novo NPC.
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
    ) -> Result<CreateNpcResponse, AppError> {
        let disposition = input
            .disposition
            .as_deref()
            .and_then(|s| crate::domain::npc::NpcDisposition::from_str(s))
            .unwrap_or(crate::domain::npc::NpcDisposition::Desconhecido);
        let status = input
            .status
            .as_deref()
            .and_then(|s| crate::domain::npc::NpcStatus::from_str(s))
            .unwrap_or(crate::domain::npc::NpcStatus::Vivo);

        let domain_input = crate::domain::npc::CreateNpcInput {
            campaign_id: input.campaign_id,
            name: input.name,
            role_or_title: input.role_or_title,
            faction: input.faction,
            disposition: Some(disposition),
            status: Some(status),
            portrait_path: input.portrait_path,
            token_path: input.token_path,
            home_location_id: input.home_location_id,
            voice_and_mannerisms: input.voice_and_mannerisms,
            appearance_summary: input.appearance_summary,
            personality_traits: input.personality_traits,
            motivations: input.motivations,
            dialogue_qa_json: input.dialogue_qa_json,
            system_data_json: input.system_data_json,
            gm_secret_notes: input.gm_secret_notes,
        };

        let npc = self.repo.create(domain_input).await?;
        Ok(CreateNpcResponse { npc })
    }
}

/// Caso de uso: atualiza um NPC existente.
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
    ) -> Result<UpdateNpcResponse, AppError> {
        let disposition = input
            .disposition
            .as_deref()
            .and_then(|s| crate::domain::npc::NpcDisposition::from_str(s));
        let status = input
            .status
            .as_deref()
            .and_then(|s| crate::domain::npc::NpcStatus::from_str(s));

        let domain_input = crate::domain::npc::UpdateNpcInput {
            name: input.name,
            role_or_title: input.role_or_title,
            faction: input.faction,
            disposition,
            status,
            portrait_path: input.portrait_path,
            token_path: input.token_path,
            home_location_id: input.home_location_id,
            voice_and_mannerisms: input.voice_and_mannerisms,
            appearance_summary: input.appearance_summary,
            personality_traits: input.personality_traits,
            motivations: input.motivations,
            dialogue_qa_json: input.dialogue_qa_json,
            system_data_json: input.system_data_json,
            gm_secret_notes: input.gm_secret_notes,
        };

        let npc = self.repo.update(&input.id, domain_input).await?;
        Ok(UpdateNpcResponse { npc })
    }
}

/// Caso de uso: exclui um NPC.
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
    ) -> Result<DeleteNpcResponse, AppError> {
        self.repo.delete(&input.id).await?;
        Ok(DeleteNpcResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Caso de uso: obtém detalhes hidratados do NPC.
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
    ) -> Result<GetNpcDetailsResponse, AppError> {
        let details = self
            .repo
            .find_details_by_id(&input.npc_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("NPC não encontrado: {}", input.npc_id))
            })?;
        Ok(GetNpcDetailsResponse { details })
    }
}

/// Caso de uso: obtém o stat block compacto de um NPC (Passo 43/50).
pub struct GetNpcStatBlockTemplateUseCase {
    repo: SqliteNpcRepository,
}

impl GetNpcStatBlockTemplateUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetNpcStatBlockTemplateCommand,
    ) -> Result<GetNpcStatBlockTemplateResponse, AppError> {
        self.repo.get_stat_block_template(input).await
    }
}

/// Caso de uso: instancia um NPC na batalha ativa (Passo 43/50).
pub struct SpawnNpcIntoActiveBattleUseCase {
    repo: SqliteNpcRepository,
}

impl SpawnNpcIntoActiveBattleUseCase {
    pub fn new(repo: SqliteNpcRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SpawnNpcIntoActiveBattleCommand,
    ) -> Result<SpawnNpcIntoActiveBattleResponse, AppError> {
        self.repo.spawn_npc_into_active_battle(input).await
    }
}
