use crate::application::campaign::dto::*;
use crate::domain::campaign::repository::CampaignRepository;
use crate::domain::campaign::{CampaignDto, CreateCampaignInput};
use crate::error::AppError;
use crate::infrastructure::media::processor::{
    ImageProcessorService, MediaCategory, MediaProfile,
};

/// Caso de uso: criar uma nova campanha.
pub struct CreateCampaignUseCase<R: CampaignRepository> {
    pub repo: R,
    pub media_processor: ImageProcessorService,
}

impl<R: CampaignRepository> CreateCampaignUseCase<R> {
    pub fn new(repo: R, media_processor: ImageProcessorService) -> Self {
        Self {
            repo,
            media_processor,
        }
    }

    pub async fn execute(
        &self,
        input: CreateCampaignCommand,
    ) -> Result<CreateCampaignResponse, AppError> {
        let valid_types = ["ADD_2E", "HUNTERS_HUNTED", "AVATAR_LEGENDS"];
        if !valid_types.contains(&input.system_type.as_str()) {
            return Err(AppError::Infrastructure(format!(
                "sistema de regras inválido: {}", input.system_type
            )));
        }

        let mut cover_path = input.cover_image_path.clone();
        if let Some(image_bytes) = input.image_bytes {
            let profile = MediaProfile::CampaignCover;
            let processed = self
                .media_processor
                .ingest_image(
                    &image_bytes,
                    MediaCategory::Campaigns,
                    profile,
                    input.crop,
                )
                .await?;
            cover_path = Some(processed.file_path.clone());
        }

        let domain_input = CreateCampaignInput {
            name: input.name,
            narrator: input.narrator,
            system_type: input.system_type,
            cover_image_path: cover_path,
        };

        let campaign = self.repo.create(domain_input).await?;

        Ok(CreateCampaignResponse {
            campaign: CampaignDto {
                id: campaign.id,
                name: campaign.name,
                narrator: campaign.narrator,
                system_type: campaign.system_type,
                cover_image_path: campaign.cover_image_path,
                active_battle_id: campaign.active_battle_id,
                settings_json: campaign.settings_json,
                created_at: campaign.created_at,
                updated_at: campaign.updated_at,
            },
        })
    }
}

/// Caso de uso: listar todas as campanhas.
pub struct ListCampaignsUseCase<R: CampaignRepository> {
    repo: R,
}

impl<R: CampaignRepository> ListCampaignsUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(&self) -> Result<ListCampaignsResponse, AppError> {
        let campaigns = self.repo.list_all().await?;
        Ok(ListCampaignsResponse { campaigns })
    }
}

/// Caso de uso: obter uma campanha por ID.
pub struct GetCampaignUseCase<R: CampaignRepository> {
    repo: R,
}

impl<R: CampaignRepository> GetCampaignUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, id: &str) -> Result<GetCampaignResponse, AppError> {
        let campaign = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))?;

        Ok(GetCampaignResponse {
            campaign: CampaignDto {
                id: campaign.id,
                name: campaign.name,
                narrator: campaign.narrator,
                system_type: campaign.system_type,
                cover_image_path: campaign.cover_image_path,
                active_battle_id: campaign.active_battle_id,
                settings_json: campaign.settings_json,
                created_at: campaign.created_at,
                updated_at: campaign.updated_at,
            },
        })
    }
}

/// Caso de uso: atualizar uma campanha existente.
pub struct UpdateCampaignUseCase<R: CampaignRepository> {
    repo: R,
    media_processor: ImageProcessorService,
}

impl<R: CampaignRepository> UpdateCampaignUseCase<R> {
    pub fn new(repo: R, media_processor: ImageProcessorService) -> Self {
        Self {
            repo,
            media_processor,
        }
    }

    pub async fn execute(
        &self,
        id: &str,
        input: UpdateCampaignCommand,
    ) -> Result<CreateCampaignResponse, AppError> {
        let mut cover_path: Option<String> = None;
        if let Some(image_bytes) = input.image_bytes {
            let profile = MediaProfile::CampaignCover;
            let processed = self
                .media_processor
                .ingest_image(
                    &image_bytes,
                    MediaCategory::Campaigns,
                    profile,
                    input.crop,
                )
                .await?;
            cover_path = Some(processed.file_path.clone());
        }

        let domain_input = crate::domain::campaign::UpdateCampaignInput {
            name: input.name,
            narrator: input.narrator,
            cover_image_path: cover_path.or(input.cover_image_path),
            settings_json: input.settings_json,
        };

        let campaign = self.repo.update(id, domain_input).await?;

        Ok(CreateCampaignResponse {
            campaign: CampaignDto {
                id: campaign.id,
                name: campaign.name,
                narrator: campaign.narrator,
                system_type: campaign.system_type,
                cover_image_path: campaign.cover_image_path,
                active_battle_id: campaign.active_battle_id,
                settings_json: campaign.settings_json,
                created_at: campaign.created_at,
                updated_at: campaign.updated_at,
            },
        })
    }
}

/// Caso de uso: excluir uma campanha.
pub struct DeleteCampaignUseCase<R: CampaignRepository> {
    repo: R,
    media_processor: ImageProcessorService,
}

impl<R: CampaignRepository> DeleteCampaignUseCase<R> {
    pub fn new(repo: R, media_processor: ImageProcessorService) -> Self {
        Self {
            repo,
            media_processor,
        }
    }

    pub async fn execute(
        &self,
        id: &str,
        confirmation_name: &str,
    ) -> Result<(), AppError> {
        // Busca campanha para verificar nome de confirmação
        let campaign = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))?;

        if campaign.name != confirmation_name {
            return Err(AppError::Domain(
                "nome de confirmação não corresponde ao nome da campanha".to_string(),
            ));
        }

        self.repo.delete(id).await
    }
}

/// Caso de uso: atualizar timestamp de último acesso.
pub struct TouchCampaignAccessUseCase<R: CampaignRepository> {
    repo: R,
}

impl<R: CampaignRepository> TouchCampaignAccessUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, id: &str) -> Result<(), AppError> {
        self.repo.touch_access(id).await
    }
}

#[allow(dead_code)]
pub struct CombatantDTO {
    pub id: String,
    pub name: String,
    pub initiative: i32,
}
