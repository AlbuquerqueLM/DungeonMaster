use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

/// Entidade pura de domínio: um quadro de narração (canvas) pertencente a uma campanha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NarrationCanvas {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub viewport_json: String,
    pub nodes_json: String,
    pub edges_json: String,
    pub updated_at: String,
}

/// Resumo de canvas de narração para listagem.
#[derive(Debug, Clone, Serialize)]
pub struct NarrationCanvasSummary {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub updated_at: String,
    pub node_count: i64,
    pub edge_count: i64,
}

/// DTO de entrada para criação de canvas de narração.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateNarrationCanvasInput {
    pub campaign_id: String,
    pub title: String,
}

/// DTO de entrada para atualização de título de canvas.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateNarrationCanvasInput {
    pub title: Option<String>,
}

/// DTO de saída para canvas de narração.
#[derive(Debug, Clone, Serialize)]
pub struct NarrationCanvasDto {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub viewport_json: String,
    pub nodes_json: String,
    pub edges_json: String,
    pub updated_at: String,
}

/// DTO de nó do canvas (posição, dados, estilo).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NarrationCanvasNode {
    pub id: String,
    pub r#type: String,
    pub position_x: f64,
    pub position_y: f64,
    pub width: Option<f64>,
    pub height: Option<f64>,
    pub data: serde_json::Value,
    pub style: Option<serde_json::Value>,
}

/// DTO de aresta do canvas (conexão entre nós).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NarrationCanvasEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub source_handle: Option<String>,
    pub target_handle: Option<String>,
    pub label: Option<String>,
    pub animated: Option<bool>,
    pub style: Option<serde_json::Value>,
}

/// Estado completo do canvas para persistência (snapshot).
#[derive(Debug, Clone, Deserialize)]
pub struct NarrationCanvasState {
    pub viewport_json: String,
    pub nodes_json: String,
    pub edges_json: String,
}

/// Erro específico de domínio de narração.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct NarrationCanvasError {
    pub code: String,
    pub message: String,
}

impl NarrationCanvasError {
    #[allow(dead_code)]
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "NARRATION_CANVAS_NOT_FOUND".to_string(),
            message: format!("Canvas de narração não encontrado: {id}"),
        }
    }

    #[allow(dead_code)]
    pub fn validation(message: String) -> Self {
        Self {
            code: "NARRATION_CANVAS_VALIDATION".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `narration` (marcador DDD).
pub struct NarrationModule;

impl DomainModule for NarrationModule {
    fn name(&self) -> &'static str {
        "narration"
    }
}

/// Trait de repositório de canvas de narração (agnóstico de framework).
#[async_trait::async_trait]
pub trait NarrationRepository: Send + Sync {
    /// Cria um novo canvas de narração e retorna a entidade criada.
    async fn create(
        &self,
        input: CreateNarrationCanvasInput,
    ) -> Result<NarrationCanvas, crate::error::AppError>;

    /// Busca um canvas pelo ID.
    async fn find_by_id(
        &self,
        id: &str,
    ) -> Result<Option<NarrationCanvas>, crate::error::AppError>;

    /// Lista todos os canvases de uma campanha ordenados por updated_at DESC.
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<NarrationCanvasSummary>, crate::error::AppError>;

    /// Persiste o estado completo do grafo (snapshot transacional).
    async fn save_state(
        &self,
        canvas_id: &str,
        input: NarrationCanvasState,
    ) -> Result<NarrationCanvas, crate::error::AppError>;

    /// Renomeia um canvas existente.
    async fn rename(
        &self,
        canvas_id: &str,
        title: &str,
    ) -> Result<NarrationCanvas, crate::error::AppError>;

    /// Exclui um canvas e todos os seus dados vinculados.
    async fn delete(&self, id: &str) -> Result<(), crate::error::AppError>;
}
