/* ============================================================================
   DungeonMaster — Rule System Registry (Passo 06/50)
   Registro centralizado de todas as estratégias de sistemas de RPG.
   Permite consulta por SystemType e listagem completa dos sistemas suportados.
   ============================================================================ */

use std::collections::HashMap;
use std::sync::OnceLock;

use crate::domain::rule_system::strategy::RuleSystemStrategy;
use crate::domain::rule_system::types::*;
use crate::domain::rule_system::{
    add_2e::Add2eStrategy,
    avatar_legends::AvatarLegendsStrategy,
    hunters_hunted::HuntersHuntedStrategy,
};

/// Instância única do registro (singleton thread-safe).
static REGISTRY: OnceLock<RuleSystemRegistry> = OnceLock::new();

/// Registro de todas as estratégias de sistemas de RPG disponíveis.
#[derive(Debug, Default)]
pub struct RuleSystemRegistry {
    strategies: HashMap<SystemType, Box<dyn RuleSystemStrategy>>,
}

impl RuleSystemRegistry {
    /// Retorna a instância singleton do registro.
    pub fn get() -> &'static RuleSystemRegistry {
        REGISTRY.get_or_init(|| {
            let mut strategies: HashMap<SystemType, Box<dyn RuleSystemStrategy>> =
                HashMap::new();
            strategies.insert(SystemType::Add2e, Box::new(Add2eStrategy));
            strategies.insert(
                SystemType::HuntersHunted,
                Box::new(HuntersHuntedStrategy),
            );
            strategies.insert(
                SystemType::AvatarLegends,
                Box::new(AvatarLegendsStrategy),
            );
            RuleSystemRegistry { strategies }
        })
    }

    /// Retorna a estratégia para um SystemType, se existir.
    pub fn get_strategy(&self, system_type: SystemType) -> Option<&dyn RuleSystemStrategy> {
        self.strategies.get(&system_type).map(|s| s.as_ref())
    }

    /// Lista todos os sistemas suportados com seus metadados.
    pub fn list_systems(&self) -> Vec<RuleSystemDto> {
        self.strategies
            .iter()
            .map(|(st, s)| RuleSystemDto {
                system_type: *st,
                label: s.label().to_string(),
                health_color: s.get_health_resource_model().bar_color.clone(),
                icon: s.system_type().icon().to_string(),
                movement_unit: match s.get_movement_config().unit {
                    MovementUnit::Feet => "feet".to_string(),
                    MovementUnit::Meters => "meters".to_string(),
                },
                base_distance: s.get_movement_config().base_distance,
                vision_modes: s
                    .get_vision_rules()
                    .modes
                    .iter()
                    .map(|m| m.label.clone())
                    .collect(),
            })
            .collect()
    }
}
