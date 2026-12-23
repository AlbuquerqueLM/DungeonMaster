/* ============================================================================
   DungeonMaster — Rule System Strategy Trait (Passo 06/50)
   Trait polimórfico que define o contrato de cada sistema de RPG.
   Todas as estratégias implementam esta trait, permitindo injeção
   sem acoplamento condicional (sem if/else espalhados pelo código).
   ============================================================================ */

use serde_json::Value;

use crate::domain::rule_system::types::*;

/// Trait que encapsula toda a lógica de regras de um sistema de RPG.
///
/// Cada sistema (AD&D 2E, Caçadores Caçados, Avatar Legends) implementa
/// esta trait, expondo seus próprios templates, modelos de vitalidade,
/// deslocamento, visão, iniciativa e validação de payload.
#[allow(dead_code)]
pub trait RuleSystemStrategy: Send + Sync + std::fmt::Debug {
    /// Identificador do sistema.
    fn system_type(&self) -> SystemType;

    /// Label humano para exibição em UI.
    fn label(&self) -> &'static str;

    /// Retorna o template JSON inicial de uma ficha nova deste sistema.
    fn get_default_sheet_template(&self) -> SheetTemplate;

    /// Retorna o modelo de recurso de saúde/vitalidade do sistema.
    fn get_health_resource_model(&self) -> HealthResourceModel;

    /// Retorna a configuração de deslocamento (unidade, distância base,
    /// multiplicador de terreno difícil).
    fn get_movement_config(&self) -> MovementConfig;

    /// Retorna as regras de visão padrão (modos suportados + default).
    fn get_vision_rules(&self) -> VisionRules;

    /// Calcula a ordem de iniciativa respeitando a semântica de cada sistema.
    ///
    /// Recebe a lista de combatentes (com seus dados brutos em JSON) e
    /// retorna a lista ordenada conforme as regras do sistema.
    fn calculate_initiative_order(
        &self,
        combatants: &[Value],
    ) -> Result<InitiativeOrder, RuleSystemError>;

    /// Valida a integridade estrutural do `system_data_json` antes de
    /// persistir no SQLite. Retorna erro se o payload não bater com
    /// o esquema esperado do sistema.
    fn validate_sheet_payload(&self, json: &Value) -> Result<(), RuleSystemError>;
}
