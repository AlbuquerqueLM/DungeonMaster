// ============================================================================
// DungeonMaster — Aplicação de Planilhas (Passo 12/50)
// DTOs de comando/resposta e casos de uso de planilhas.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::spreadsheet::repository::SpreadsheetRepository;
use crate::domain::spreadsheet::{CreateSpreadsheetInput, Spreadsheet};

/// Resposta de criação de planilha.
#[derive(Debug, Clone, Serialize)]
pub struct CreateSpreadsheetResponse {
    pub spreadsheet: Spreadsheet,
}

/// Resposta de obtenção de planilha.
#[derive(Debug, Clone, Serialize)]
pub struct GetSpreadsheetResponse {
    pub spreadsheet: Spreadsheet,
}

/// Resposta de listagem de planilhas.
#[derive(Debug, Clone, Serialize)]
pub struct ListSpreadsheetsResponse {
    pub spreadsheets: Vec<crate::domain::spreadsheet::SpreadsheetSummary>,
}

/// Resposta de salvamento de dados de planilha.
#[derive(Debug, Clone, Serialize)]
pub struct SaveSpreadsheetDataResponse {
    pub success: bool,
    pub id: String,
}

/// Comando de criação de planilha (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateSpreadsheetCommand {
    pub campaign_id: String,
    pub title: String,
    pub template_type: Option<String>,
}

/// Comando de renomeação de planilha.
#[derive(Debug, Clone, Deserialize)]
pub struct RenameSpreadsheetCommand {
    pub id: String,
    pub title: String,
}

/// Comando de salvamento de dados de planilha.
#[derive(Debug, Clone, Deserialize)]
pub struct SaveSpreadsheetDataCommand {
    pub id: String,
    pub workbook_data_json: String,
}

/// Comando de exclusão de planilha.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteSpreadsheetCommand {
    pub id: String,
}

/// Caso de uso: listar planilhas de uma campanha.
pub struct ListSpreadsheetsUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl ListSpreadsheetsUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, campaign_id: &str) -> Result<ListSpreadsheetsResponse, crate::error::AppError> {
        let spreadsheets = self.repo.list_by_campaign(campaign_id).await?;
        Ok(ListSpreadsheetsResponse { spreadsheets })
    }
}

/// Caso de uso: criar planilha.
pub struct CreateSpreadsheetUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl CreateSpreadsheetUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateSpreadsheetCommand,
    ) -> Result<CreateSpreadsheetResponse, crate::error::AppError> {
        let template_type = input
            .template_type
            .as_deref()
            .map(parse_template_type)
            .transpose()?;

        let domain_input = CreateSpreadsheetInput {
            campaign_id: input.campaign_id,
            title: input.title,
            template_type,
        };

        let spreadsheet = self.repo.create(domain_input).await?;

        Ok(CreateSpreadsheetResponse { spreadsheet })
    }
}

/// Caso de uso: obter planilha por ID.
pub struct GetSpreadsheetUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl GetSpreadsheetUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(&self, id: &str) -> Result<GetSpreadsheetResponse, crate::error::AppError> {
        let spreadsheet = self
            .repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("planilha não encontrada: {id}")))?;
        Ok(GetSpreadsheetResponse { spreadsheet })
    }
}

/// Caso de uso: salvar dados da planilha (workbook completa).
pub struct SaveSpreadsheetDataUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl SaveSpreadsheetDataUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: SaveSpreadsheetDataCommand,
    ) -> Result<SaveSpreadsheetDataResponse, crate::error::AppError> {
        // Verifica se a planilha existe
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("planilha não encontrada: {}", input.id)))?;

        self.repo
            .save_data(&input.id, &input.workbook_data_json)
            .await?;

        Ok(SaveSpreadsheetDataResponse {
            success: true,
            id: input.id,
        })
    }
}

/// Caso de uso: renomear planilha.
pub struct RenameSpreadsheetUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl RenameSpreadsheetUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RenameSpreadsheetCommand,
    ) -> Result<Spreadsheet, crate::error::AppError> {
        self.repo.rename(&input.id, &input.title).await
    }
}

/// Caso de uso: excluir planilha.
pub struct DeleteSpreadsheetUseCase {
    repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
}

impl DeleteSpreadsheetUseCase {
    pub fn new(
        repo: crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository,
    ) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteSpreadsheetCommand,
    ) -> Result<(), crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("planilha não encontrada: {}", input.id)))?;

        self.repo.delete(&input.id).await
    }
}

/// Converte string do template para TemplateType.
fn parse_template_type(s: &str) -> Result<crate::domain::spreadsheet::TemplateType, crate::error::AppError> {
    match s {
        "blank" => Ok(crate::domain::spreadsheet::TemplateType::Blank),
        "treasury_economy" => Ok(crate::domain::spreadsheet::TemplateType::TreasuryEconomy),
        "calendar_time_control" => Ok(crate::domain::spreadsheet::TemplateType::CalendarTimeControl),
        "random_encounters_d100" => Ok(crate::domain::spreadsheet::TemplateType::RandomEncountersD100),
        "xp_evolution" => Ok(crate::domain::spreadsheet::TemplateType::XpEvolution),
        other => Err(crate::error::AppError::Domain(format!(
            "tipo de template inválido: {other}"
        ))),
    }
}

impl From<CreateSpreadsheetCommand> for CreateSpreadsheetInput {
    fn from(cmd: CreateSpreadsheetCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            title: cmd.title,
            template_type: cmd
                .template_type
                .as_deref()
                .and_then(|s| parse_template_type(s).ok()),
        }
    }
}
