use thiserror::Error;

#[derive(Error, Debug, serde::Serialize)]
pub enum AppError {
    #[error("Falha de infraestrutura: {0}")]
    Infrastructure(String),

    #[error("Não encontrado: {0}")]
    NotFound(String),

    #[error("Erro de domínio: {0}")]
    Domain(String),
}
