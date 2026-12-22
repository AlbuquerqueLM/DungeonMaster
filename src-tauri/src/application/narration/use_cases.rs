use crate::application::narration::dto::*;
use crate::domain::narration::NarrationRepository;
use crate::domain::narration::{NarrationCanvasDto, CreateNarrationCanvasInput};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use sqlx::Row;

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

/// Caso de uso: hidratação em lote de entidades vinculadas ao canvas.
///
/// Executa queries otimizadas por tipo no SQLite e retorna dados vivos
/// atualizados de cada entidade, incluindo status de exclusão.
pub struct HydrateCanvasEntitiesUseCase {
    pool: DatabasePool,
}

impl HydrateCanvasEntitiesUseCase {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        refs: &[EntityRef],
    ) -> Result<HydrateCanvasEntitiesResponse, AppError> {
        let mut results: Vec<HydratedEntitySummary> = Vec::new();

        for ref_item in refs {
            let entity: Option<HydratedEntitySummary> = match ref_item.entity_type.as_str() {
                "SHEET" | "CHARACTER" => self.hydrate_sheet(campaign_id, &ref_item.entity_id).await,
                "NPC" => self.hydrate_npc(campaign_id, &ref_item.entity_id).await,
                "LOCATION" => self.hydrate_location(campaign_id, &ref_item.entity_id).await,
                "QUEST" => self.hydrate_quest(campaign_id, &ref_item.entity_id).await,
                "MAP" | "GRID" => self.hydrate_map(campaign_id, &ref_item.entity_id).await,
                _ => None,
            };
            if let Some(e) = entity {
                results.push(e);
            }
        }

        Ok(HydrateCanvasEntitiesResponse { entities: results })
    }

    // --- Queries individuais por tipo de entidade ---

    async fn hydrate_sheet(
        &self,
        campaign_id: &str,
        entity_id: &str,
    ) -> Option<HydratedEntitySummary> {
        let row = sqlx::query(
            "SELECT cs.id, cs.name, cs.player_name, cs.is_npc, cs.portrait_path, cs.updated_at,
                    nm.status, nm.home_location_id
             FROM character_sheets cs
             LEFT JOIN npcs_metadata nm ON nm.sheet_id = cs.id
             WHERE cs.id = ?1 AND cs.campaign_id = ?2",
        )
        .bind(entity_id)
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await.ok()??;

        let is_deleted: bool = false; // Se a linha existe, não está deletada
        let is_npc: bool = row.get::<Option<bool>, _>("is_npc").unwrap_or(false);
        let entity_type = if is_npc { "NPC" } else { "SHEET" };
        let title: String = row.get::<String, _>("name");
        let status: Option<String> = row.get::<Option<String>, _>("status");
        let portrait_path: Option<String> = row.get::<Option<String>, _>("portrait_path");
        let player_name: Option<String> = row.get::<Option<String>, _>("player_name");

        let extra = serde_json::json!({
            "player_name": player_name,
            "is_npc": is_npc,
            "home_location_id": row.get::<Option<String>, _>("home_location_id"),
        });

        Some(HydratedEntitySummary {
            entity_type: entity_type.to_string(),
            entity_id: entity_id.to_string(),
            title,
            subtitle: player_name.filter(|p| !p.is_empty()),
            status,
            is_deleted,
            portrait_path,
            extra,
        })
    }

    async fn hydrate_npc(
        &self,
        campaign_id: &str,
        entity_id: &str,
    ) -> Option<HydratedEntitySummary> {
        self.hydrate_sheet(campaign_id, entity_id).await
    }

    async fn hydrate_location(
        &self,
        campaign_id: &str,
        entity_id: &str,
    ) -> Option<HydratedEntitySummary> {
        let row = sqlx::query(
            "SELECT id, name, location_type, government_economy, description, arrival_narration, updated_at
             FROM locations WHERE id = ?1 AND campaign_id = ?2",
        )
        .bind(entity_id)
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await.ok()??;

        let title: String = row.get::<String, _>("name");
        let location_type: String = row.get::<String, _>("location_type");
        let government_economy: Option<String> = row.get::<Option<String>, _>("government_economy");
        let _description: Option<String> = row.get::<Option<String>, _>("description");
        let arrival_narration: Option<String> = row.get::<Option<String>, _>("arrival_narration");

        let extra = serde_json::json!({
            "location_type": location_type,
            "government_economy": government_economy,
            "arrival_narration": arrival_narration,
        });

        Some(HydratedEntitySummary {
            entity_type: "LOCATION".to_string(),
            entity_id: entity_id.to_string(),
            title,
            subtitle: Some(location_type),
            status: None,
            is_deleted: false,
            portrait_path: None,
            extra,
        })
    }

    async fn hydrate_quest(
        &self,
        campaign_id: &str,
        entity_id: &str,
    ) -> Option<HydratedEntitySummary> {
        let row = sqlx::query(
            "SELECT id, title, status, priority, difficulty, description, objectives_json,
                    positive_consequences, negative_consequences
             FROM quests WHERE id = ?1 AND campaign_id = ?2",
        )
        .bind(entity_id)
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await.ok()??;

        let title: String = row.get::<String, _>("title");
        let status: String = row.get::<String, _>("status");
        let priority: i32 = row.get::<Option<i64>, _>("priority").unwrap_or(0) as i32;
        let _description: Option<String> = row.get::<Option<String>, _>("description");
        let objectives_json: Option<String> = row.get::<Option<String>, _>("objectives_json");

        let objectives_count: i64 = objectives_json
            .as_deref()
            .and_then(|s| serde_json::from_str::<Vec<serde_json::Value>>(s).ok())
            .map(|v| v.len() as i64)
            .unwrap_or(0);

        let extra = serde_json::json!({
            "priority": priority,
            "difficulty": row.get::<Option<i64>, _>("difficulty").unwrap_or(0),
            "objectives_count": objectives_count,
            "description": _description,
            "positive_consequences": row.get::<Option<String>, _>("positive_consequences"),
            "negative_consequences": row.get::<Option<String>, _>("negative_consequences"),
        });

        Some(HydratedEntitySummary {
            entity_type: "QUEST".to_string(),
            entity_id: entity_id.to_string(),
            title,
            subtitle: Some(format!("Prioridade {priority}")),
            status: Some(status),
            is_deleted: false,
            portrait_path: None,
            extra,
        })
    }

    async fn hydrate_map(
        &self,
        campaign_id: &str,
        entity_id: &str,
    ) -> Option<HydratedEntitySummary> {
        let row = sqlx::query(
            "SELECT id, name, map_type, image_path, width_px, height_px
             FROM maps WHERE id = ?1 AND campaign_id = ?2",
        )
        .bind(entity_id)
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await.ok()??;

        let title: String = row.get::<String, _>("name");
        let map_type: String = row.get::<String, _>("map_type");
        let image_path: Option<String> = row.get::<Option<String>, _>("image_path");
        let width_px: i32 = row.get::<Option<i64>, _>("width_px").unwrap_or(0) as i32;
        let height_px: i32 = row.get::<Option<i64>, _>("height_px").unwrap_or(0) as i32;

        let extra = serde_json::json!({
            "map_type": map_type,
            "width_px": width_px,
            "height_px": height_px,
        });

        Some(HydratedEntitySummary {
            entity_type: if map_type == "TACTICAL_GRID" { "GRID" } else { "MAP" }.to_string(),
            entity_id: entity_id.to_string(),
            title,
            subtitle: Some(map_type),
            status: None,
            is_deleted: false,
            portrait_path: image_path.map(|p| format!("dm-media://localhost/maps/{p}")),
            extra,
        })
    }
}
