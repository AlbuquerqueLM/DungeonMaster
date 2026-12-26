/* ============================================================================
   DungeonMaster — Domain: Rule System (Passo 06/50)
   Motor polimórfico de sistemas de RPG (Strategy Pattern + Registry).
   Suporta estritamente: AD&D 2E, Caçadores Caçados, Avatar Legends.
   ============================================================================ */

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod add_2e;
pub mod avatar_legends;
pub mod hunters_hunted;
pub mod registry;
pub mod strategy;
pub mod types;

/// Entidade pura de domínio: sistema de regras (ex. D&D 5e, Pathfinder, Tormenta).
///
/// Mantida para compatibilidade com o schema do banco de dados.
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuleSet {
    pub id: String,
    pub name: String,
    pub version: String,
    pub system: String,
}

/// Módulo de domínio `rule_system` (marcador DDD).
pub struct RuleSystemModule;

impl DomainModule for RuleSystemModule {
    fn name(&self) -> &'static str {
        "rule_system"
    }
}
