use crate::application::narration::dto::*;
use crate::domain::narration::NarrationRepository;
use crate::domain::narration::{NarrationCanvasDto, CreateNarrationCanvasInput};
use crate::error::AppError;
use chrono::Utc;

/// Caso de uso: listar todos os canvases de narração de uma campanha.
pub struct ListNarrationCanvasesUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> ListNarrationCanvasesUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
    ) -> Result<ListNarrationCanvasesResponse, AppError> {
        let canvases = self.repo.list_by_campaign(campaign_id).await?;
        Ok(ListNarrationCanvasesResponse { canvases })
    }
}

/// Caso de uso: criar um novo canvas de narração.
pub struct CreateNarrationCanvasUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> CreateNarrationCanvasUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateNarrationCanvasCommand,
    ) -> Result<CreateNarrationCanvasResponse, AppError> {
        let domain_input = CreateNarrationCanvasInput {
            campaign_id: input.campaign_id,
            title: input.title,
        };

        let canvas = self.repo.create(domain_input).await?;

        Ok(CreateNarrationCanvasResponse {
            canvas: NarrationCanvasDto {
                id: canvas.id,
                campaign_id: canvas.campaign_id,
                title: canvas.title,
                viewport_json: canvas.viewport_json,
                nodes_json: canvas.nodes_json,
                edges_json: canvas.edges_json,
                updated_at: canvas.updated_at,
            },
        })
    }
}

/// Caso de uso: obter um canvas de narração por ID.
pub struct GetNarrationCanvasUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> GetNarrationCanvasUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        canvas_id: &str,
    ) -> Result<GetNarrationCanvasResponse, AppError> {
        let canvas = self
            .repo
            .find_by_id(canvas_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("canvas não encontrado: {canvas_id}")))?;

        Ok(GetNarrationCanvasResponse {
            canvas: NarrationCanvasDto {
                id: canvas.id,
                campaign_id: canvas.campaign_id,
                title: canvas.title,
                viewport_json: canvas.viewport_json,
                nodes_json: canvas.nodes_json,
                edges_json: canvas.edges_json,
                updated_at: canvas.updated_at,
            },
        })
    }
}

/// Caso de uso: salvar o estado completo do canvas (snapshot do grafo).
pub struct SaveNarrationCanvasStateUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> SaveNarrationCanvasStateUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SaveNarrationCanvasStateCommand,
    ) -> Result<SaveNarrationCanvasStateResponse, AppError> {
        let state = crate::domain::narration::NarrationCanvasState {
            viewport_json: input.viewport_json,
            nodes_json: input.nodes_json,
            edges_json: input.edges_json,
        };

        let _canvas = self
            .repo
            .save_state(&input.canvas_id, state)
            .await?;

        Ok(SaveNarrationCanvasStateResponse {
            canvas_id: input.canvas_id,
            saved_at: Utc::now().to_rfc3339(),
        })
    }
}

/// Caso de uso: renomear um canvas de narração existente.
pub struct RenameNarrationCanvasUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> RenameNarrationCanvasUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        canvas_id: &str,
        input: UpdateNarrationCanvasCommand,
    ) -> Result<CreateNarrationCanvasResponse, AppError> {
        let title = input
            .title
            .ok_or_else(|| AppError::Domain("título é obrigatório".to_string()))?;

        let canvas = self.repo.rename(canvas_id, &title).await?;

        Ok(CreateNarrationCanvasResponse {
            canvas: NarrationCanvasDto {
                id: canvas.id,
                campaign_id: canvas.campaign_id,
                title: canvas.title,
                viewport_json: canvas.viewport_json,
                nodes_json: canvas.nodes_json,
                edges_json: canvas.edges_json,
                updated_at: canvas.updated_at,
            },
        })
    }
}

/// Caso de uso: excluir um canvas de narração.
pub struct DeleteNarrationCanvasUseCase<R: NarrationRepository> {
    repo: R,
}

impl<R: NarrationRepository> DeleteNarrationCanvasUseCase<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        id: &str,
    ) -> Result<(), AppError> {
        self.repo.delete(id).await
    }
}
