use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

/// Entidade pura de domínio: um mapa de cartografia.
///
/// Reservado para consumo pleno nas etapas de worldbuilding (mapas, grids).
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Map {
    pub id: String,
    pub name: String,
    pub width_px: u32,
    pub height_px: u32,
    pub grid_size_px: u32,
}

/// Módulo de domínio `cartography` (marcador DDD).
pub struct CartographyModule;

impl DomainModule for CartographyModule {
    fn name(&self) -> &'static str {
        "cartography"
    }
}
