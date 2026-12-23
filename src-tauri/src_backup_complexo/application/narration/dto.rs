use serde::{Deserialize, Serialize};

use crate::domain::narration::{
    NarrationCanvasDto, NarrationCanvasSummary, CreateNarrationCanvasInput,
    UpdateNarrationCanvasInput,
};

/// Resposta de criação de canvas de narração.
#[derive(Debug, Clone, Serialize)]
pub struct CreateNarrationCanvasResponse {
    pub canvas: NarrationCanvasDto,
}

/// Resposta de listagem de canvases de narração.
#[derive(Debug, Clone, Serialize)]
pub struct ListNarrationCanvasesResponse {
    pub canvases: Vec<NarrationCanvasSummary>,
}

/// Resposta de obtenção de canvas de narração.
#[derive(Debug, Clone, Serialize)]
pub struct GetNarrationCanvasResponse {
    pub canvas: NarrationCanvasDto,
}

/// Comando de criação de canvas (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateNarrationCanvasCommand {
    pub campaign_id: String,
    pub title: String,
}

/// Comando de atualização de título de canvas.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateNarrationCanvasCommand {
    pub title: Option<String>,
}

/// Comando de exclusão de canvas.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteNarrationCanvasCommand {
    pub id: String,
}

/// Comando de salvamento de estado do canvas (snapshot do grafo).
#[derive(Debug, Clone, Deserialize)]
pub struct SaveNarrationCanvasStateCommand {
    pub canvas_id: String,
    pub viewport_json: String,
    pub nodes_json: String,
    pub edges_json: String,
}

/// Resposta de salvamento de estado do canvas.
#[derive(Debug, Clone, Serialize)]
pub struct SaveNarrationCanvasStateResponse {
    pub canvas_id: String,
    pub saved_at: String,
}

/// Implementa conversão de CreateNarrationCanvasCommand para CreateNarrationCanvasInput.
impl From<CreateNarrationCanvasCommand> for CreateNarrationCanvasInput {
    fn from(cmd: CreateNarrationCanvasCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            title: cmd.title,
        }
    }
}

/// Implementa conversão de UpdateNarrationCanvasCommand para UpdateNarrationCanvasInput.
impl From<UpdateNarrationCanvasCommand> for UpdateNarrationCanvasInput {
    fn from(cmd: UpdateNarrationCanvasCommand) -> Self {
        Self {
            title: cmd.title,
        }
    }
}

/// Referência a uma entidade do sistema para hidratação em lote.
#[derive(Debug, Clone, Deserialize)]
pub struct EntityRef {
    pub entity_type: String, // 'NPC' | 'SHEET' | 'LOCATION' | 'QUEST' | 'MAP' | 'GRID'
    pub entity_id: String,
}

/// Resumo de entidade hidratada (dados vivos para exibição no canvas).
#[derive(Debug, Clone, Serialize)]
pub struct HydratedEntitySummary {
    pub entity_type: String,
    pub entity_id: String,
    pub title: String,
    pub subtitle: Option<String>,
    pub status: Option<String>, // 'alive' | 'dead' | 'missing' | 'ACTIVE' | 'COMPLETED' | etc.
    pub is_deleted: bool,
    pub portrait_path: Option<String>, // dm-media:// URI para retrato/thumbnail
    pub extra: serde_json::Value, // Dados específicos do tipo (ex: objetivos, governo, etc.)
}

/// Comando de hidratação em lote de entidades do canvas.
#[derive(Debug, Clone, Deserialize)]
pub struct HydrateCanvasEntitiesCommand {
    pub campaign_id: String,
    pub refs: Vec<EntityRef>,
}

/// Resposta da hidratação em lote.
#[derive(Debug, Clone, Serialize)]
pub struct HydrateCanvasEntitiesResponse {
    pub entities: Vec<HydratedEntitySummary>,
}
