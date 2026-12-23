use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

/// Entidade pura de domínio: jogador conectado numa sessão ao vivo.
///
/// Reservado para consumo pleno nas etapas de live/VTT.
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Player {
    pub id: String,
    pub name: String,
    pub role: String,
    pub connected: bool,
}

/// Módulo de domínio `live_session` (marcador DDD).
pub struct LiveSessionModule;

impl DomainModule for LiveSessionModule {
    fn name(&self) -> &'static str {
        "live_session"
    }
}
