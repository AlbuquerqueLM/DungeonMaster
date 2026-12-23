use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;

use crate::infrastructure::search::dto::SearchResultDto;
use sqlx::Row;

/// Serviço de busca global sobre o índice FTS5 `global_search_fts`.
///
/// Utiliza a função nativa `bm25()` do SQLite para ranqueamento e `snippet()`
/// para destacar trechos onde o termo foi encontrado.
#[derive(Debug, Clone)]
pub struct GlobalSearchService {
    pool: DatabasePool,
}

impl GlobalSearchService {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }

    /// Executa uma busca global na campanha especificada.
    ///
    /// - Higieniza a query do usuário para prevenir erros de sintaxe FTS5.
    /// - Aplica busca por prefixo (`*`) no último termo para instant search.
    /// - Ordena por `bm25()` (relevância).
    /// - Retorna snippets com marcadores `<mark>`.
    /// - Filtra estritamente por `campaign_id`.
    pub async fn search(
        &self,
        campaign_id: &str,
        query: &str,
        entity_filters: Option<&[String]>,
        limit: Option<i64>,
    ) -> Result<Vec<SearchResultDto>, AppError> {
        let sanitized = sanitize_fts_query(query);
        let fts_query = if sanitized.is_empty() {
            String::new()
        } else {
            // Aplica prefixo no último termo para instant search enquanto o usuário digita
            let terms: Vec<&str> = sanitized.split_whitespace().collect();
            let last = terms.last().unwrap_or(&"");
            let mut prefixed: Vec<String> = terms
                .iter()
                .take(terms.len().saturating_sub(1))
                .map(|t| t.to_string())
                .collect();
            prefixed.push(format!("{last}*"));
            prefixed.join(" ")
        };

        let mut query_builder = String::from(
            "SELECT content_type, entity_id, campaign_id, title, \
             snippet(global_search_fts, 1, '<mark>', '</mark>') as snippet, \
             bm25(global_search_fts) as bm25_score \
             FROM global_search_fts \
             WHERE campaign_id = ?1",
        );

        let mut param_idx = 2;

        if !fts_query.is_empty() {
            query_builder.push_str(&format!(" AND global_search_fts MATCH ?{}", param_idx));
            param_idx += 1;
        }

        if let Some(filters) = entity_filters {
            if !filters.is_empty() {
                let placeholders: Vec<String> = (param_idx..param_idx + filters.len())
                    .map(|i| format!("?{}", i))
                    .collect();
                query_builder.push_str(&format!(
                    " AND content_type IN ({})",
                    placeholders.join(", ")
                ));
            }
        }

        query_builder.push_str(" ORDER BY bm25_score ASC");

        let lim = limit.unwrap_or(50);
        query_builder.push_str(&format!(" LIMIT {lim}"));

        let mut sqlx_query = sqlx::query(&query_builder).bind(campaign_id);

        if !fts_query.is_empty() {
            sqlx_query = sqlx_query.bind(&fts_query);
        }

        if let Some(filters) = entity_filters {
            for f in filters {
                sqlx_query = sqlx_query.bind(f);
            }
        }

        let rows = sqlx_query.fetch_all(&self.pool.inner).await?;

        let mut results: Vec<SearchResultDto> = Vec::new();
        for row in rows {
            results.push(SearchResultDto {
                content_type: row.try_get::<String, _>("content_type")?,
                entity_id: row.try_get::<String, _>("entity_id")?,
                campaign_id: row.try_get::<String, _>("campaign_id")?,
                title: row.try_get::<String, _>("title")?,
                snippet: row.try_get::<String, _>("snippet")?,
                bm25_score: row.try_get::<f64, _>("bm25_score")?,
            });
        }

        Ok(results)
    }
}

/// Higieniza uma string de consulta do usuário para uso no parser FTS5.
///
/// - Remove operadores inválidos que poderiam causar erro de sintaxe.
/// - Escapa aspas duplas.
/// - Remove caracteres especiais que não são termos de busca válidos.
fn sanitize_fts_query(query: &str) -> String {
    // Remove aspas que poderiam quebrar a sintaxe FTS5
    let sanitized = query.replace(['"', '\''], " ");

    // Mantém apenas alfanuméricos, espaços, hífen e operadores FTS5 válidos
    let cleaned: String = sanitized
        .chars()
        .filter(|c| {
            let ch = *c;
            ch.is_alphanumeric()
                || ch.is_whitespace()
                || ch == '-'
                || ch == ':'
                || ch == '*'
        })
        .collect();

    // Colapsa espaços múltiplos
    let collapsed: Vec<&str> = cleaned.split_whitespace().collect();
    collapsed.join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitize_removes_quotes() {
        let result = sanitize_fts_query(r#"dragão "vermelho""#);
        assert!(!result.contains('"'));
        assert!(!result.contains('\''));
    }

    #[test]
    fn sanitize_keeps_alphanumeric_and_spaces() {
        let result = sanitize_fts_query("Dragão Vermelho!");
        assert_eq!(result, "Dragão Vermelho");
    }

    #[test]
    fn sanitize_collapses_whitespace() {
        let result = sanitize_fts_query("  dragão    vermelho  ");
        assert_eq!(result, "dragão vermelho");
    }

    #[test]
    fn sanitize_empty_query() {
        let result = sanitize_fts_query("");
        assert_eq!(result, "");
    }
}
