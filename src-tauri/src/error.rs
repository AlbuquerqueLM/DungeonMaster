use serde::Serialize;
use thiserror::Error;

/// Tipo de erro unificado do DungeonMaster.
///
/// Serializável via `serde` para consumo seguro pelo TypeScript através de IPC.
/// Todas as variantes mapeiam para um código estável (`code`) e uma mensagem legível (`message`).
#[derive(Error, Debug, Serialize)]
#[serde(tag = "code", content = "message")]
pub enum AppError {
    #[error("IPC inválido: {0}")]
    #[allow(dead_code)]
    InvalidIpc(String),

    #[error("Regra de negócio: {0}")]
    #[allow(dead_code)]
    Domain(String),

    #[error("Recurso não encontrado: {0}")]
    #[allow(dead_code)]
    NotFound(String),

    #[error("Infraestrutura: {0}")]
    Infrastructure(String),

    #[error("Erro interno: {0}")]
    Internal(String),
}

/// Metadados estáticos de erro. Reservados para consumo pleno pelo frontend e
/// servidor Axum embarcado nas próximas etapas.
#[allow(dead_code)]
impl AppError {
    /// Código estável de erro, independente da mensagem localizada.
    pub fn code(&self) -> &'static str {
        match self {
            AppError::InvalidIpc(_) => "INVALID_IPC",
            AppError::Domain(_) => "DOMAIN_ERROR",
            AppError::NotFound(_) => "NOT_FOUND",
            AppError::Infrastructure(_) => "INFRASTRUCTURE_ERROR",
            AppError::Internal(_) => "INTERNAL_ERROR",
        }
    }

    /// Código de status HTTP equivalente (útil para o servidor Axum embarcado).
    pub fn http_status(&self) -> u16 {
        match self {
            AppError::NotFound(_) => 404,
            AppError::InvalidIpc(_) => 400,
            _ => 500,
        }
    }
}

impl From<std::io::Error> for AppError {
    fn from(err: std::io::Error) -> Self {
        AppError::Infrastructure(err.to_string())
    }
}

impl From<serde_json::Error> for AppError {
    fn from(err: serde_json::Error) -> Self {
        AppError::Internal(err.to_string())
    }
}

impl From<zip::result::ZipError> for AppError {
    fn from(err: zip::result::ZipError) -> Self {
        AppError::Infrastructure(format!("erro de compactação zip: {err}"))
    }
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        AppError::Infrastructure(format!("erro de banco de dados: {err}"))
    }
}
