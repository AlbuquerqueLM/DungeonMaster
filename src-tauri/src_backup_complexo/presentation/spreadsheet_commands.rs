// ============================================================================
// DungeonMaster — Comandos IPC de Planilhas (Passo 12/50)
// Comandos Tauri para CRUD, importação e exportação de planilhas.
// ============================================================================

use crate::app_state::AppState;
use crate::application::spreadsheet::use_cases::{
    CreateSpreadsheetCommand, CreateSpreadsheetResponse, CreateSpreadsheetUseCase,
    DeleteSpreadsheetCommand, DeleteSpreadsheetUseCase, GetSpreadsheetResponse,
    GetSpreadsheetUseCase, ListSpreadsheetsResponse, ListSpreadsheetsUseCase,
    RenameSpreadsheetCommand, RenameSpreadsheetUseCase, SaveSpreadsheetDataCommand,
    SaveSpreadsheetDataResponse, SaveSpreadsheetDataUseCase,
};
use crate::domain::spreadsheet::repository::SpreadsheetRepository;
use crate::error::AppError;
use crate::infrastructure::database::spreadsheet_repository::{
    export_workbook_to_xlsx, import_workbook_from_file,
};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Resposta de listagem de templates disponíveis.
#[derive(Debug, Clone, Serialize)]
pub struct ListTemplatesResponse {
    pub templates: Vec<crate::domain::spreadsheet::repository::TemplateSummary>,
}

/// Comando de importação de planilha (caminho do arquivo no sistema).
#[derive(Debug, Clone, Deserialize)]
pub struct ImportSpreadsheetCommand {
    pub campaign_id: String,
    pub title: String,
    pub file_path: String,
}

/// Resposta de importação de planilha.
#[derive(Debug, Clone, Serialize)]
pub struct ImportSpreadsheetResponse {
    pub spreadsheet: crate::domain::spreadsheet::Spreadsheet,
}

/// Comando de exportação de planilha (caminho de destino).
#[derive(Debug, Clone, Deserialize)]
pub struct ExportSpreadsheetCommand {
    pub id: String,
    pub output_path: String,
}

/// Resposta de exportação de planilha.
#[derive(Debug, Clone, Serialize)]
pub struct ExportSpreadsheetResponse {
    pub success: bool,
    pub output_path: String,
}

/// Comando IPC: lista todas as planilhas de uma campanha.
#[tauri::command]
pub async fn list_spreadsheets(
    state: tauri::State<'_, AppState>,
    campaign_id: String,
) -> Result<ListSpreadsheetsResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = ListSpreadsheetsUseCase::new(repo);
    use_case.execute(&campaign_id).await
}

/// Comando IPC: cria uma nova planilha.
#[tauri::command]
pub async fn create_spreadsheet(
    state: tauri::State<'_, AppState>,
    input: CreateSpreadsheetCommand,
) -> Result<CreateSpreadsheetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = CreateSpreadsheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: obtém uma planilha por ID.
#[tauri::command]
pub async fn get_spreadsheet(
    state: tauri::State<'_, AppState>,
    id: String,
) -> Result<GetSpreadsheetResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = GetSpreadsheetUseCase::new(repo);
    use_case.execute(&id).await
}

/// Comando IPC: salva os dados completos da planilha (workbook JSON).
#[tauri::command]
pub async fn save_spreadsheet_data(
    state: tauri::State<'_, AppState>,
    input: SaveSpreadsheetDataCommand,
) -> Result<SaveSpreadsheetDataResponse, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = SaveSpreadsheetDataUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: renomeia uma planilha.
#[tauri::command]
pub async fn rename_spreadsheet(
    state: tauri::State<'_, AppState>,
    input: RenameSpreadsheetCommand,
) -> Result<crate::domain::spreadsheet::Spreadsheet, AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = RenameSpreadsheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: exclui uma planilha.
#[tauri::command]
pub async fn delete_spreadsheet(
    state: tauri::State<'_, AppState>,
    input: DeleteSpreadsheetCommand,
) -> Result<(), AppError> {
    let app_state = state.inner();
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let use_case = DeleteSpreadsheetUseCase::new(repo);
    use_case.execute(input).await
}

/// Comando IPC: lista templates de planilha disponíveis.
#[tauri::command]
pub async fn list_spreadsheet_templates() -> Result<ListTemplatesResponse, AppError> {
    let templates = crate::domain::spreadsheet::repository::TemplateSummary::all();
    Ok(ListTemplatesResponse { templates })
}

/// Comando IPC: importa uma planilha de arquivo externo (.xlsx, .xls, .ods, .csv).
#[tauri::command]
pub async fn import_spreadsheet(
    state: tauri::State<'_, AppState>,
    input: ImportSpreadsheetCommand,
) -> Result<ImportSpreadsheetResponse, AppError> {
    let app_state = state.inner();

    // 1. Importa o arquivo para JSON de workbook
    let workbook_data_json = import_workbook_from_file(&input.file_path)?;

    // 2. Cria a planilha no banco com os dados importados
    let id = uuid::Uuid::now_v7().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"INSERT INTO spreadsheets (id, campaign_id, title, workbook_data_json, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5)"#,
    )
    .bind(&id)
    .bind(&input.campaign_id)
    .bind(&input.title)
    .bind(&workbook_data_json)
    .bind(&now)
    .execute(&app_state.db.inner)
    .await?;

    let spreadsheet = crate::domain::spreadsheet::Spreadsheet {
        id,
        campaign_id: input.campaign_id,
        title: input.title,
        workbook_data_json,
        updated_at: now,
    };

    Ok(ImportSpreadsheetResponse { spreadsheet })
}

/// Comando IPC: exporta uma planilha para arquivo .xlsx.
#[tauri::command]
pub async fn export_spreadsheet(
    state: tauri::State<'_, AppState>,
    input: ExportSpreadsheetCommand,
) -> Result<ExportSpreadsheetResponse, AppError> {
    let app_state = state.inner();

    // 1. Busca a planilha para obter os dados
    let repo = crate::infrastructure::database::spreadsheet_repository::SqliteSpreadsheetRepository::new(
        app_state.db.clone(),
        app_state.storage.app_data_dir.clone(),
    );
    let spreadsheet = repo
        .find_by_id(&input.id)
        .await?
        .ok_or_else(|| AppError::NotFound(format!("planilha não encontrada: {}", input.id)))?;

    // 2. Exporta para .xlsx
    export_workbook_to_xlsx(&spreadsheet.workbook_data_json, &input.output_path)?;

    Ok(ExportSpreadsheetResponse {
        success: true,
        output_path: input.output_path,
    })
}

/// Resolve o caminho de destino padrão para exportação dentro do diretório de dados do usuário.
pub fn default_export_path(app_data_dir: &std::path::Path, spreadsheet_title: &str) -> PathBuf {
    let exports_dir = app_data_dir.join("db").join("spreadsheet_exports");
    let _ = std::fs::create_dir_all(&exports_dir);
    let safe_name = spreadsheet_title
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ' || *c == '-')
        .collect::<String>()
        .replace(' ', "_");
    exports_dir.join(format!("{safe_name}.xlsx"))
}
