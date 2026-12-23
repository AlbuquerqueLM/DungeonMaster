// ============================================================================
// DungeonMaster — Domínio de Planilhas (Passo 12/50)
// Entidades puras, Value Objects e trait de repositório (agnóstico de framework).
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Tipo de template de planilha pré-estruturado para RPG.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TemplateType {
    Blank,
    TreasuryEconomy,
    CalendarTimeControl,
    RandomEncountersD100,
    XpEvolution,
}

impl TemplateType {
    pub fn label(self) -> &'static str {
        match self {
            TemplateType::Blank => "Planilha em Branco",
            TemplateType::TreasuryEconomy => "Tesouro & Economia da Party",
            TemplateType::CalendarTimeControl => "Calendário & Controle de Tempo",
            TemplateType::RandomEncountersD100 => "Tabela de Encontros Aleatórios (d100)",
            TemplateType::XpEvolution => "Controle de XP & Evolução",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            TemplateType::Blank,
            TemplateType::TreasuryEconomy,
            TemplateType::CalendarTimeControl,
            TemplateType::RandomEncountersD100,
            TemplateType::XpEvolution,
        ]
    }
}

/// Entidade pura de domínio: uma pasta de trabalho (workbook) de planilha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Spreadsheet {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub workbook_data_json: String, // JSON da workbook (células, fórmulas, formatação, abas)
    pub updated_at: String,
}

/// Resumo de planilha para listagem.
#[derive(Debug, Clone, Serialize)]
pub struct SpreadsheetSummary {
    pub id: String,
    pub campaign_id: String,
    pub title: String,
    pub updated_at: String,
    pub sheet_count: i64,
}

/// DTO de entrada para criação de planilha.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateSpreadsheetInput {
    pub campaign_id: String,
    pub title: String,
    pub template_type: Option<TemplateType>,
}

/// DTO de entrada para atualização de metadados de planilha.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateSpreadsheetInput {
    pub title: Option<String>,
}

/// Comando de salvamento de dados da planilha (workbook completa).
#[derive(Debug, Clone, Deserialize)]
pub struct SaveSpreadsheetDataCommand {
    pub id: String,
    pub workbook_data_json: String,
}

/// Erro específico de domínio de planilha.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct SpreadsheetError {
    pub code: String,
    pub message: String,
}

impl SpreadsheetError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "SPREADSHEET_NOT_FOUND".to_string(),
            message: format!("Planilha não encontrada: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "SPREADSHEET_VALIDATION".to_string(),
            message,
        }
    }

    pub fn import_error(message: String) -> Self {
        Self {
            code: "SPREADSHEET_IMPORT_ERROR".to_string(),
            message,
        }
    }

    pub fn export_error(message: String) -> Self {
        Self {
            code: "SPREADSHEET_EXPORT_ERROR".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `spreadsheet` (marcador DDD).
pub struct SpreadsheetModule;

impl DomainModule for SpreadsheetModule {
    fn name(&self) -> &'static str {
        "spreadsheet"
    }
}
