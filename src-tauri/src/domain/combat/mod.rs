use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

/// Entidade pura de domínio: combatente de uma batalha.
///
/// Reservado para consumo pleno nas etapas de combate.
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Combatant {
    pub id: String,
    pub name: String,
    pub initiative: i32,
    pub hp: i32,
    pub max_hp: i32,
    pub ac: i32,
    pub is_alive: bool,
}

/// Módulo de domínio `combat` (marcador DDD).
pub struct CombatModule;

impl DomainModule for CombatModule {
    fn name(&self) -> &'static str {
        "combat"
    }
}
