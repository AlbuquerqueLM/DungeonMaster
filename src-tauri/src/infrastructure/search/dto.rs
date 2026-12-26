use serde::{Deserialize, Serialize};

/// Resultado de busca global com destaque (snippet com <mark>) e score BM25.
#[derive(Debug, Clone, Serialize)]
pub struct SearchResultDto {
    pub content_type: String, // 'campaign' | 'character' | 'npc' | 'location' | 'quest' | 'narration' | 'spreadsheet' | 'map'
    pub entity_id: String,
    pub campaign_id: String,
    pub title: String,
    pub snippet: String,
    pub bm25_score: f64,
}

/// Comando de busca global via IPC.
#[derive(Debug, Clone, Deserialize)]
pub struct GlobalSearchCommand {
    pub campaign_id: String,
    pub query: String,
    #[allow(dead_code)]
    pub entity_filters: Option<Vec<String>>, // filtro por content_type (ex: ['npc', 'location'])
    #[allow(dead_code)]
    pub limit: Option<i64>,
}

/// Resposta da busca global.
#[derive(Debug, Clone, Serialize)]
pub struct GlobalSearchResponse {
    pub results: Vec<SearchResultDto>,
    pub total: i64,
}
