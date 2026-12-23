// ============================================================================
// DungeonMaster — Casos de Uso de Lugares (Passo 20/50)
// Orquestração sobre LocationRepository para a Wiki de Worldbuilding.
// ============================================================================

use crate::application::location::dto::{
    CreateLocationCommand, CreateLocationResponse, DeleteLocationCommand, DeleteLocationResponse,
    GetLocationCommand, GetLocationDetailsCommand, GetLocationDetailsResponse,
    GetLocationResponse, ListLocationsFlatResponse, ListLocationsTreeResponse,
    UpdateLocationCommand, UpdateLocationResponse,
};
use crate::domain::location::repository::LocationRepository;
use crate::domain::location::{
    CreateLocationInput, LocationError, LocationType, UpdateLocationInput,
};
use crate::infrastructure::database::location_repository::SqliteLocationRepository;

/// Caso de uso: criar lugar.
pub struct CreateLocationUseCase {
    repo: SqliteLocationRepository,
}

impl CreateLocationUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateLocationCommand,
    ) -> Result<CreateLocationResponse, crate::error::AppError> {
        let domain_input: CreateLocationInput = input.into();

        if domain_input.name.trim().is_empty() {
            return Err(crate::error::AppError::Domain(
                "O nome do lugar não pode ser vazio.".to_string(),
            ));
        }

        // Se há um lugar pai, valida que ele existe e pertence à mesma campanha.
        if let Some(parent_id) = &domain_input.parent_location_id {
            let parent = self
                .repo
                .find_by_id(parent_id)
                .await?
                .ok_or_else(|| {
                    crate::error::AppError::NotFound(format!(
                        "Lugar pai não encontrado: {parent_id}"
                    ))
                })?;
            if parent.campaign_id != domain_input.campaign_id {
                return Err(crate::error::AppError::Domain(
                    "O lugar pai deve pertencer à mesma campanha.".to_string(),
                ));
            }
        }

        // Previne ciclo: o lugar não pode ser seu próprio pai (criação sempre
        // cria um novo nó, então o pai deve ser um nó já existente diferente).
        let location = self.repo.create(domain_input).await?;

        Ok(CreateLocationResponse { location })
    }
}

/// Caso de uso: obter lugar pelo ID.
pub struct GetLocationUseCase {
    repo: SqliteLocationRepository,
}

impl GetLocationUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetLocationCommand,
    ) -> Result<GetLocationResponse, crate::error::AppError> {
        let location = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("lugar não encontrado: {}", input.id)))?;
        Ok(GetLocationResponse { location })
    }
}

/// Caso de uso: listar lugares de uma campanha em árvore hierárquica.
pub struct ListLocationsTreeUseCase {
    repo: SqliteLocationRepository,
}

impl ListLocationsTreeUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
    ) -> Result<ListLocationsTreeResponse, crate::error::AppError> {
        let locations = self.repo.list_locations_tree(campaign_id).await?;
        Ok(ListLocationsTreeResponse { locations })
    }
}

/// Caso de uso: listar lugares de forma plana.
pub struct ListLocationsFlatUseCase {
    repo: SqliteLocationRepository,
}

impl ListLocationsFlatUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
    ) -> Result<ListLocationsFlatResponse, crate::error::AppError> {
        let locations = self.repo.list_locations_flat(campaign_id).await?;
        Ok(ListLocationsFlatResponse {
            locations: locations.into_iter().map(Into::into).collect(),
        })
    }
}

/// Caso de uso: atualizar lugar.
pub struct UpdateLocationUseCase {
    repo: SqliteLocationRepository,
}

impl UpdateLocationUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateLocationCommand,
    ) -> Result<UpdateLocationResponse, crate::error::AppError> {
        // Carrega o lugar existente.
        let existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!("lugar não encontrado: {}", input.id))
            })?;

        // Se está alterando o lugar pai, previne ciclos.
        if let Some(new_parent) = &input.parent_location_id {
            match new_parent {
                Some(parent_id) => {
                    if parent_id == &input.id {
                        return Err(crate::error::AppError::Domain(
                            LocationError::cycle_detected(&input.id).message,
                        ));
                    }
                    let would_cycle = self
                        .repo
                        .would_create_cycle(&input.id, parent_id)
                        .await?;
                    if would_cycle {
                        return Err(crate::error::AppError::Domain(
                            LocationError::cycle_detected(&input.id).message,
                        ));
                    }                    // Valida que o novo pai pertence à mesma campanha.
                    let parent = self
                        .repo
                        .find_by_id(parent_id)
                        .await?
                        .ok_or_else(|| {
                            crate::error::AppError::NotFound(format!(
                                "Lugar pai não encontrado: {parent_id}"
                            ))
                        })?;
                    if parent.campaign_id != existing.campaign_id {
                        return Err(crate::error::AppError::Domain(
                            "O lugar pai deve pertencer à mesma campanha.".to_string(),
                        ));
                    }
                }
                None => {
                    // Desvincula do pai (tornar raiz) - sempre permitido.
                }
            }
        }

        // Se está alterando o tipo de lugar, valida.
        if let Some(loc_type) = &input.location_type {
            let _ = LocationType::from_str(loc_type).ok_or_else(|| {
                crate::error::AppError::Domain(format!("tipo de lugar inválido: {loc_type}"))
            })?;
        }

        let domain_input: UpdateLocationInput = input.into();
        let location = self.repo.update(&input.id, domain_input).await?;

        Ok(UpdateLocationResponse { location })
    }
}

/// Caso de uso: excluir lugar.
pub struct DeleteLocationUseCase {
    repo: SqliteLocationRepository,
}

impl DeleteLocationUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteLocationCommand,
    ) -> Result<DeleteLocationResponse, crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!("lugar não encontrado: {}", input.id))
            })?;

        // Se houver sub-lugares, eles são reparentados para null (raiz) pelo
        // comportamento ON DELETE SET NULL do banco. Impede excluir se houver
        // NPCs residentes? A regra de negócio permite exclusão; NPCs ficam sem lar.
        self.repo.delete(&input.id).await?;

        Ok(DeleteLocationResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Caso de uso: obter detalhes hidratados de lugar (página da wiki).
pub struct GetLocationDetailsUseCase {
    repo: SqliteLocationRepository,
}

impl GetLocationDetailsUseCase {
    pub fn new(repo: SqliteLocationRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetLocationDetailsCommand,
    ) -> Result<GetLocationDetailsResponse, crate::error::AppError> {
        let details = self
            .repo
            .find_details_by_id(&input.location_id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!(
                    "lugar não encontrado: {}",
                    input.location_id
                ))
            })?;

        Ok(GetLocationDetailsResponse {
            details: LocationDetailsResponse {
                location: details.location,
                ancestors: details
                    .ancestors
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                children: details
                    .children
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                resident_npcs: details
                    .resident_npcs
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                linked_quests: details
                    .linked_quests
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                linked_regional_map: details
                    .linked_regional_map
                    .map(Into::into),
            },
        })
    }
}
