use crate::application::campaign::dto::*;
use crate::domain::campaign::repository::CampaignRepository;
use crate::domain::campaign::{CampaignDto, CampaignError};
use crate::error::AppError;
use crate::infrastructure::media::processor::{
    ImageProcessorService, MediaCategory, MediaProfile,
};

/// Caso de uso: criar uma nova campanha.
pub struct CreateCampaignUseCase<R: CampaignRepository> {
    repo: R,
    media_processor: ImageProcessorService,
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
        // Valida system_type
        let valid_types = ["ADD_2E", "HUNTERS_HUNTED", "AVATAR_LEGENDS"];
        if !valid_types.contains(&input.system_type.as_str()) {
            return Err(AppError::Infrastructure(format!(
                "sistema de regras inválido: {}", input.system_type
            )));
        }

        // Processa imagem de capa se fornecida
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

        let domain_input = crate::domain::campaign::CreateCampaignInput {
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

/// Caso de uso: obter campanha por ID.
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

/// Caso de uso: atualizar campanha.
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
        // Busca campanha existente
        let existing = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))?;

        // Regra de integridade: system_type não pode ser alterado (já validado
        // pelo CHECK constraint do banco de dados).

        // Processa nova imagem de capa se fornecida
        let mut cover_path = existing.cover_image_path.clone();
        if let Some(image_bytes) = input.image_bytes {
            // Remove a imagem antiga se existir
            if let Some(old_path) = &existing.cover_image_path {
                let _ = self
                    .media_processor
                    .delete_media(old_path, None)
                    .await;
            }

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
            cover_image_path: cover_path,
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

/// Caso de uso: excluir campanha.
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
        let campaign = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("campanha não encontrada: {id}")))?;

        // Verifica confirmação de nome
        if campaign.name != confirmation_name {
            return Err(AppError::Domain(
                CampaignError::confirmation_mismatch().message,
            ));
        }

        // Remove arquivos de mídia associados
        if let Some(cover_path) = &campaign.cover_image_path {
            let _ = self.media_processor.delete_media(cover_path, None).await;
        }

        // Exclui do banco (cascade remove entidades vinculadas)
        self.repo.delete(id).await
    }
}

/// Caso de uso: atualizar timestamp de acesso.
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
