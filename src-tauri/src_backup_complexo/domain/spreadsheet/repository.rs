// ============================================================================
// DungeonMaster — Repositório de Planilhas (Passo 12/50)
// Trait do repositório (agnóstico de framework). Implementado com SQLx.
// ============================================================================

#[allow(unused_imports)]
use crate::domain::spreadsheet::{
    CreateSpreadsheetInput, Spreadsheet, SpreadsheetSummary, TemplateType, UpdateSpreadsheetInput,
};
use serde::Serialize;

/// Trait de repositório de planilhas.
#[async_trait::async_trait]
pub trait SpreadsheetRepository: Send + Sync {
    /// Cria uma nova planilha e retorna a entidade criada.
    async fn create(
        &self,
        input: CreateSpreadsheetInput,
    ) -> Result<Spreadsheet, crate::error::AppError>;

    /// Busca uma planilha pelo ID (inclui workbook_data_json).
    async fn find_by_id(&self, id: &str) -> Result<Option<Spreadsheet>, crate::error::AppError>;

    /// Lista todas as planilhas de uma campanha (somente resumo).
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<SpreadsheetSummary>, crate::error::AppError>;

    /// Renomeia uma planilha existente.
    async fn rename(
        &self,
        id: &str,
        title: &str,
    ) -> Result<Spreadsheet, crate::error::AppError>;

    /// Salva os dados completos da workbook (JSON).
    async fn save_data(
        &self,
        id: &str,
        workbook_data_json: &str,
    ) -> Result<(), crate::error::AppError>;

    /// Exclui uma planilha.
    async fn delete(&self, id: &str) -> Result<(), crate::error::AppError>;
}

/// DTO resumido de template para listagem de templates disponíveis.
#[derive(Debug, Clone, Serialize)]
pub struct TemplateSummary {
    pub key: String,
    pub label: String,
    pub description: String,
}

impl TemplateSummary {
    pub fn all() -> Vec<Self> {
        use crate::domain::spreadsheet::TemplateType;
        TemplateType::all()
            .into_iter()
            .map(|t| {
                let key = format!("{t:?}").to_lowercase();
                Self {
                    key,
                    label: t.label().to_string(),
                    description: t.description().to_string(),
                }
            })
            .collect()
    }
}

impl TemplateType {
    pub fn description(self) -> &'static str {
        match self {
            TemplateType::Blank => "Planilha vazia, sem estrutura pré-definida.",
            TemplateType::TreasuryEconomy => "Controle de tesouro, moedas (PO/PP/PC) e divisão de itens entre a party.",
            TemplateType::CalendarTimeControl => "Calendário de campanha com controle de tempo, estações e datas importantes.",
            TemplateType::RandomEncountersD100 => "Tabela de encontros aleatórios com d100, criaturas e probabilidades.",
            TemplateType::XpEvolution => "Controle de experiência (XP) e evolução de nível dos personagens.",
        }
    }
}
