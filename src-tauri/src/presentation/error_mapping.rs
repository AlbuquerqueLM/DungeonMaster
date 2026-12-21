use crate::error::AppError;

/// Mapeamento de erros de domínio para respostas IPC tipadas (reserva).
#[allow(dead_code)]
pub fn to_app_error(message: String) -> AppError {
    AppError::Internal(message)
}
