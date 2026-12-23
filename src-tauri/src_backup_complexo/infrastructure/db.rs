use crate::error::AppError;

/// Pool de banco de dados embarcado SQLite (reserva para etapas futuras).
#[allow(dead_code)]
pub struct DatabasePool;

#[allow(dead_code)]
impl DatabasePool {
    pub async fn connect(_uri: &str) -> Result<Self, AppError> {
        Ok(Self)
    }
}
