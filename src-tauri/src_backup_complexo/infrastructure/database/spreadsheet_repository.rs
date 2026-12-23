// ============================================================================
// DungeonMaster — Repositório SQLite de Planilhas (Passo 12/50)
// Implementação SQLx do SpreadsheetRepository + importação/exportação .xlsx/.csv.
// ============================================================================

use crate::domain::spreadsheet::repository::SpreadsheetRepository;
use crate::domain::spreadsheet::{
    CreateSpreadsheetInput, Spreadsheet, SpreadsheetSummary,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use calamine::{DataType, Range, Reader, Xlsx};
use sqlx::Row;
use std::fs::File;
use std::path::PathBuf;
#[allow(unused_imports)]
use std::io::{Read, Seek};

#[derive(Debug, Clone)]
pub struct SqliteSpreadsheetRepository {
    pool: DatabasePool,
    app_data_dir: PathBuf,
}

impl SqliteSpreadsheetRepository {
    pub fn new(pool: DatabasePool, app_data_dir: PathBuf) -> Self {
        Self { pool, app_data_dir }
    }
}

#[async_trait::async_trait]
impl SpreadsheetRepository for SqliteSpreadsheetRepository {
    async fn create(
        &self,
        input: CreateSpreadsheetInput,
    ) -> Result<Spreadsheet, AppError> {
        let id = uuid::Uuid::now_v7().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        // Dados iniciais da workbook (estrutura mínima JSON)
        let initial_workbook = serde_json::to_string(&serde_json::json!({
            "sheets": [
                {
                    "name": "Plan1",
                    "rows": [],
                    "columns": []
                }
            ],
            "template": input.template_type.map(|t| format!("{t:?}").to_lowercase()),
            "created_at": now
        }))
        .unwrap_or_else(|_| "{}".to_string());

        sqlx::query(
            r#"INSERT INTO spreadsheets (id, campaign_id, title, workbook_data_json, updated_at)
               VALUES (?1, ?2, ?3, ?4, ?5)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.title)
        .bind(&initial_workbook)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Spreadsheet {
            id,
            campaign_id: input.campaign_id,
            title: input.title,
            workbook_data_json: initial_workbook,
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<Spreadsheet>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, title, workbook_data_json, updated_at FROM spreadsheets WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| Spreadsheet {
            id: r.get("id"),
            campaign_id: r.get("campaign_id"),
            title: r.get("title"),
            workbook_data_json: r.get("workbook_data_json"),
            updated_at: r.get("updated_at"),
        }))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<SpreadsheetSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, title, updated_at,
               json_array_length(json_extract(workbook_data_json, '$.sheets')) as sheet_count
               FROM spreadsheets
               WHERE campaign_id = ?1
               ORDER BY updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| SpreadsheetSummary {
                id: r.get("id"),
                campaign_id: r.get("campaign_id"),
                title: r.get("title"),
                updated_at: r.get("updated_at"),
                sheet_count: r.get::<Option<i64>, _>("sheet_count").unwrap_or(0),
            })
            .collect())
    }

    async fn rename(&self, id: &str, title: &str) -> Result<Spreadsheet, AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("planilha não encontrada: {id}")))?;

        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE spreadsheets SET title = ?1, updated_at = ?2 WHERE id = ?3",
        )
        .bind(title)
        .bind(&now)
        .bind(id)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("planilha não encontrada: {id}")))
    }

    async fn save_data(
        &self,
        id: &str,
        workbook_data_json: &str,
    ) -> Result<(), AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("planilha não encontrada: {id}")))?;

        let now = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE spreadsheets SET workbook_data_json = ?1, updated_at = ?2 WHERE id = ?3",
        )
        .bind(workbook_data_json)
        .bind(&now)
        .bind(id)
        .execute(&self.pool.inner)
        .await?;

        Ok(())
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM spreadsheets WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }
}

/// Importa uma planilha de um arquivo (.xlsx, .xls, .ods, .csv) para JSON de workbook.
pub fn import_workbook_from_file(file_path: &str) -> Result<String, AppError> {
    let path = std::path::Path::new(file_path);
    let extension = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();

    let workbook_json = match extension.as_str() {
        "xlsx" | "xls" => import_from_xlsx(file_path)?,
        "csv" => import_from_csv(file_path)?,
        other => {
            return Err(AppError::Domain(format!(
                "formato de arquivo não suportado: {other}"
            )))
        }
    };

    Ok(workbook_json)
}

/// Exporta JSON de workbook para um arquivo .xlsx.
pub fn export_workbook_to_xlsx(
    workbook_data_json: &str,
    output_path: &str,
) -> Result<(), AppError> {
    let workbook: serde_json::Value =
        serde_json::from_str(workbook_data_json).map_err(|e| {
            AppError::Domain(format!("workbook_data_json inválido: {e}"))
        })?;

    let mut xlsx = rust_xlsxwriter::Workbook::new();

    if let Some(sheets) = workbook.get("sheets").and_then(|s| s.as_array()) {
        for sheet_value in sheets {
            let sheet_name = sheet_value
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or("Plan1");

            let worksheet = xlsx.add_worksheet();
            worksheet.set_name(sheet_name).map_err(|e| {
                AppError::Infrastructure(format!("erro ao criar aba: {e}"))
            })?;

            if let Some(rows) = sheet_value.get("rows").and_then(|r| r.as_array()) {
                for (row_idx, row_value) in rows.iter().enumerate() {
                    if let Some(cells) = row_value.get("cells").and_then(|c| c.as_array()) {
                        for (col_idx, cell_value) in cells.iter().enumerate() {
                            write_cell(worksheet, row_idx as u32, col_idx as u16, cell_value)?;
                        }
                    }
                }
            }
        }
    } else {
        // Workbook sem abas definidas — cria uma aba padrão com dados brutos
        let worksheet = xlsx.add_worksheet();
        worksheet.set_name("Plan1").map_err(|e| {
            AppError::Infrastructure(format!("erro ao criar aba: {e}"))
        })?;
        let s = workbook_data_json.to_string();
        let default_format = rust_xlsxwriter::Format::default();
        worksheet
            .write_string(0, 0, &s, &default_format)
            .map_err(|e| AppError::Infrastructure(format!("erro ao escrever célula: {e}")))?;
    }

    xlsx.save(output_path).map_err(|e| {
        AppError::Infrastructure(format!("erro ao salvar arquivo .xlsx: {e}"))
    })?;

    Ok(())
}

fn write_cell(
    worksheet: &mut rust_xlsxwriter::Worksheet,
    row: u32,
    col: u16,
    cell: &serde_json::Value,
) -> Result<(), AppError> {
    let value = cell.get("v");
    let default_format = rust_xlsxwriter::Format::default();

    if let Some(v) = value {
        match v {
            serde_json::Value::String(s) => {
                worksheet
                    .write_string(row, col, s, &default_format)
                    .map_err(|e| AppError::Infrastructure(format!("erro ao escrever célula: {e}")))?;
            }
            serde_json::Value::Number(n) => {
                if n.is_i64() {
                    worksheet
                        .write_number(row, col, n.as_i64().unwrap() as f64, &default_format)
                        .map_err(|e| {
                            AppError::Infrastructure(format!("erro ao escrever célula: {e}"))
                        })?;
                } else {
                    worksheet
                        .write_number(row, col, n.as_f64().unwrap(), &default_format)
                        .map_err(|e| {
                            AppError::Infrastructure(format!("erro ao escrever célula: {e}"))
                        })?;
                }
            }
            serde_json::Value::Bool(b) => {
                worksheet
                    .write_boolean(row, col, *b, &default_format)
                    .map_err(|e| AppError::Infrastructure(format!("erro ao escrever célula: {e}")))?;
            }
            serde_json::Value::Null => {}
            _ => {
                let s = v.to_string();
                worksheet
                    .write_string(row, col, &s, &default_format)
                    .map_err(|e| AppError::Infrastructure(format!("erro ao escrever célula: {e}")))?;
            }
        }
    }

    Ok(())
}

fn import_from_xlsx(file_path: &str) -> Result<String, AppError> {
    let file = File::open(file_path).map_err(|e| {
        AppError::Domain(format!("erro ao abrir .xlsx: {e}"))
    })?;
    let mut xlsx: Xlsx<File> = Xlsx::new(file).map_err(|e| {
        AppError::Domain(format!("erro ao ler .xlsx: {e}"))
    })?;

    let mut sheets_json = Vec::new();

    let sheet_names: Vec<String> = xlsx.sheet_names().to_vec();
    for sheet_name in &sheet_names {
        if let Some(Ok(range)) = xlsx.worksheet_range(sheet_name.as_str()) {
            let sheet_json = range_to_json(&range, sheet_name.as_str());
            sheets_json.push(sheet_json);
        }
    }

    let now = chrono::Utc::now().to_rfc3339();
    let workbook = serde_json::json!({
        "sheets": sheets_json,
        "imported_from": file_path,
        "imported_at": now,
        "template": "imported"
    });

    serde_json::to_string(&workbook).map_err(|e| {
        AppError::Domain(format!("erro ao serializar workbook: {e}"))
    })
}

fn import_from_csv(file_path: &str) -> Result<String, AppError> {
    // Leitura simples de CSV: separador por vírgula, quebra de linha por \n
    let content = std::fs::read_to_string(file_path).map_err(|e| {
        AppError::Domain(format!("erro ao ler .csv: {e}"))
    })?;

    let mut rows_json = Vec::new();
    for line in content.lines() {
        let cells: Vec<serde_json::Value> = line
            .split(',')
            .map(|c| {
                let trimmed = c.trim();
                if let Ok(n) = trimmed.parse::<f64>() {
                    serde_json::json!({"v": n, "t": "number"})
                } else if trimmed.eq_ignore_ascii_case("true") {
                    serde_json::json!({"v": true, "t": "boolean"})
                } else if trimmed.eq_ignore_ascii_case("false") {
                    serde_json::json!({"v": false, "t": "boolean"})
                } else {
                    serde_json::json!({"v": trimmed, "t": "string"})
                }
            })
            .collect();
        rows_json.push(serde_json::json!({"cells": cells}));
    }

    let width = rows_json
        .first()
        .and_then(|r| r.get("cells").and_then(|c| c.as_array()).map(|a| a.len()))
        .unwrap_or(0);

    let sheet_json = serde_json::json!({
        "name": "Plan1",
        "rows": rows_json,
        "width": width,
        "height": rows_json.len()
    });

    let now = chrono::Utc::now().to_rfc3339();
    let workbook = serde_json::json!({
        "sheets": [sheet_json],
        "imported_from": file_path,
        "imported_at": now,
        "template": "imported"
    });

    serde_json::to_string(&workbook).map_err(|e| {
        AppError::Domain(format!("erro ao serializar workbook: {e}"))
    })
}

fn range_to_json(range: &Range<DataType>, sheet_name: &str) -> serde_json::Value {
    let mut rows_json = Vec::new();

    for row_idx in 0..range.height() {
        let mut cells_json = Vec::new();
        for col_idx in 0..range.width() {
            if let Some(cell) = range.get_value((row_idx as u32, col_idx as u32)) {
                let cell_json = match cell {
                    DataType::String(s) => serde_json::json!({"v": s, "t": "string"}),
                    DataType::Float(n) => serde_json::json!({"v": n, "t": "number"}),
                    DataType::Int(n) => serde_json::json!({"v": n, "t": "number"}),
                    DataType::Bool(b) => serde_json::json!({"v": b, "t": "boolean"}),
                    DataType::DateTime(dt) => serde_json::json!({"v": dt.to_string(), "t": "datetime"}),
                    DataType::DateTimeIso(s) => serde_json::json!({"v": s, "t": "datetime"}),
                    DataType::Duration(d) => serde_json::json!({"v": d.to_string(), "t": "duration"}),
                    DataType::DurationIso(s) => serde_json::json!({"v": s, "t": "duration"}),
                    DataType::Error(e) => serde_json::json!({"v": e.to_string(), "t": "error"}),
                    DataType::Empty => serde_json::json!({"v": null, "t": "empty"}),
                };
                cells_json.push(cell_json);
            } else {
                cells_json.push(serde_json::json!({"v": null, "t": "empty"}));
            }
        }
        rows_json.push(serde_json::json!({"cells": cells_json}));
    }

    serde_json::json!({
        "name": sheet_name,
        "rows": rows_json,
        "width": range.width(),
        "height": range.height()
    })
}

// Tipos de erro de importação para uso no domínio
#[allow(dead_code)]
pub enum ImportErrorKind {
    InvalidFormat,
    ReadError,
    ParseError,
}
