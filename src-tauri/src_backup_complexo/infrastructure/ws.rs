use crate::error::AppError;

/// Servidor WebSocket/HTTP embarcado (Axum) para transmissão ao vivo (reserva).
#[allow(dead_code)]
pub struct LiveWebSocketServer;

#[allow(dead_code)]
impl LiveWebSocketServer {
    pub async fn listen(_port: u16) -> Result<(), AppError> {
        Ok(())
    }
}
