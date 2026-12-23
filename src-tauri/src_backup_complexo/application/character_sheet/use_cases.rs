// ============================================================================
// DungeonMaster - Casos de Uso de Fichas (Passo 15/50)
// Orquestracao sobre CharacterSheetRepository (generico sobre o trait).
// ============================================================================

use crate::application::character_sheet::dto::{
    AppendEvolutionLogCommand, AppendEvolutionLogResponse,
    CreateCharacterSheetCommand, CreateCharacterSheetResponse,
    DeleteCharacterSheetCommand, GetCharacterSheetResponse,
    ListCharacterSheetsResponse, UpdateCharacterSheetCommand,
    UpdateCharacterSheetResponse, UploadSheetPortraitCommand,
    UploadSheetPortraitResponse, UploadSheetTokenCommand,
    UploadSheetTokenResponse,
};
use crate::domain::character_sheet::repository::CharacterSheetRepository;
use crate::domain::character_sheet::{
    AppendEvolutionLogInput, CreateCharacterSheetInput,
    UpdateCharacterSheetInput, UploadSheetPortraitInput, UploadSheetTokenInput,
};
use crate::infrastructure::database::character_sheet_repository::SqliteCharacterSheetRepository;

/// Caso de uso: listar fichas de uma campanha.
pub struct ListCharacterSheetsUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl ListCharacterSheetsUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        is_npc: Option<bool>,
    ) -> Result<ListCharacterSheetsResponse, crate::error::AppError> {
        let sheets = match is_npc {
            Some(true) => self.repo.list_all_by_campaign(campaign_id).await?,
            Some(false) => self.repo.list_player_sheets(campaign_id).await?,
            None => self.repo.list_by_campaign(campaign_id).await?,
        };
        Ok(ListCharacterSheetsResponse {
            sheets,
        })
    }
}

/// Caso de uso: criar ficha.
pub struct CreateCharacterSheetUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl CreateCharacterSheetUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateCharacterSheetCommand,
    ) -> Result<CreateCharacterSheetResponse, crate::error::AppError> {
        let domain_input: CreateCharacterSheetInput = input.into();
        let sheet = self.repo.create(domain_input).await?;
        Ok(CreateCharacterSheetResponse {
            sheet,
        })
    }
}

/// Caso de uso: obter ficha por ID.
pub struct GetCharacterSheetUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl GetCharacterSheetUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        id: &str,
    ) -> Result<GetCharacterSheetResponse, crate::error::AppError> {
        let sheet = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("ficha não encontrada: {id}")))?;
        Ok(GetCharacterSheetResponse { sheet })
    }
}

/// Caso de uso: atualizar ficha.
pub struct UpdateCharacterSheetUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl UpdateCharacterSheetUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateCharacterSheetCommand,
    ) -> Result<UpdateCharacterSheetResponse, crate::error::AppError> {
        let sheet_id = input.id.clone();
        let domain_input: UpdateCharacterSheetInput = input.into();
        let sheet = self.repo.update(&sheet_id, domain_input).await?;
        Ok(UpdateCharacterSheetResponse {
            sheet,
        })
    }
}

/// Caso de uso: anexar entrada de evolução/XP.
pub struct AppendEvolutionLogUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl AppendEvolutionLogUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AppendEvolutionLogCommand,
    ) -> Result<AppendEvolutionLogResponse, crate::error::AppError> {
        let domain_input: AppendEvolutionLogInput = input.into();
        let response = self.repo.append_evolution_log(domain_input).await?;
        Ok(AppendEvolutionLogResponse {
            sheet_id: response.sheet_id,
            xp_total: response.xp_total,
            new_level: response.new_level,
        })
    }
}

/// Caso de uso: upload de retrato.
pub struct UploadSheetPortraitUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl UploadSheetPortraitUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UploadSheetPortraitCommand,
    ) -> Result<UploadSheetPortraitResponse, crate::error::AppError> {
        let domain_input: UploadSheetPortraitInput = input.into();
        let response = self.repo.upload_portrait(domain_input).await?;
        Ok(UploadSheetPortraitResponse {
            sheet_id: response.sheet_id,
            portrait_path: response.portrait_path,
            thumbnail_path: response.thumbnail_path,
        })
    }
}

/// Caso de uso: upload de token de batalha.
pub struct UploadSheetTokenUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl UploadSheetTokenUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UploadSheetTokenCommand,
    ) -> Result<UploadSheetTokenResponse, crate::error::AppError> {
        let domain_input: UploadSheetTokenInput = input.into();
        let response = self.repo.upload_token(domain_input).await?;
        Ok(UploadSheetTokenResponse {
            sheet_id: response.sheet_id,
            token_path: response.token_path,
            thumbnail_path: response.thumbnail_path,
        })
    }
}

/// Caso de uso: excluir ficha.
pub struct DeleteCharacterSheetUseCase {
    repo: SqliteCharacterSheetRepository,
}

impl DeleteCharacterSheetUseCase {
    pub fn new(repo: SqliteCharacterSheetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteCharacterSheetCommand,
    ) -> Result<(), crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("ficha não encontrada: {}", input.id)))?;
        self.repo.delete(&input.id).await
    }
}
