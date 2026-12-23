// ============================================================================
// DungeonMaster — Domínio de Dados de Rolagem (Passo 40/50)
// Entidades puras, Value Objects e traços de repositório para o motor global
// de rolagem de dados com suporte polimórfico aos três sistemas de RPG
// (ADD_2E, HUNTERS_HUNTED, AVATAR_LEGENDS) e projeção opcional para clientes
// conectados na Live.
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Marcador DDD do módulo `dice`.
pub struct DiceModule;

impl DomainModule for DiceModule {
    fn name(&self) -> &'static str {
        "dice"
    }
}

/// Resultado de uma rolagem individual de um dado.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DieRollResult {
    pub die_size: u32,
    pub rolled_value: u32,
    pub is_critical: bool,      // true se é o valor máximo (d20=20, d6=6, etc.)
    pub is_fumble: bool,        // true se é o valor mínimo (d20=1, d6=1, etc.)
    pub is_exploded: bool,      // true se é um dado explosivo que rolou o máximo
    pub kept: bool,             // true se o dado foi mantido (após kh/kl/dl)
    pub dropped: bool,          // true se o dado foi descartado (após kh/kl/dl)
}

/// Resultado completo de uma rolagem de dados.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiceRollResult {
    pub expression: String,               // Expressão original (ex: "2d20+5kh1")
    pub total: i32,                     // Resultado final após todos os modificadores
    pub rolls: Vec<DieRollResult>,      // Detalhamento dado-a-dado
    pub modifier_sum: i32,              // Soma dos modificadores estáticos (+5, -2, etc.)
    pub is_critical_success: bool,      // True se foi sucesso crítico (20 natural em d20)
    pub is_critical_failure: bool,      // True se foi falha crítica (1 natural em d20)
    pub kept_count: usize,              // Quantidade de dados mantidos
    pub dropped_count: usize,           // Quantidade de dados descartados
}

/// Resultado da avaliação de uma rolagem no contexto de um sistema de RPG.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RuleSystemRollResult {
    pub dice_roll: DiceRollResult,
    pub system_type: String,
    pub evaluation: DiceEvaluationResult,
}

/// Resultado da avaliação de um sistema de RPG específico.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DiceEvaluationResult {
    /// ADD_2E: Rolagem Under / THAC0 Check
    Add2e {
        target_value: i32,
        roll_value: i32,
        success: bool,
        ac_hit: Option<i32>, // CA atingida se for ataque
    },
    /// HUNTERS_HUNTED: Dice Pool d10
    HuntersHunted {
        pool_size: u32,
        difficulty: u32,
        is_specialized: bool,
        successes: i32,
        botch: bool,
        result: HuntersHuntedResult,
    },
    /// AVATAR_LEGENDS: 2d6 PbtA
    AvatarLegends {
        stat_modifier: i32,
        roll_value: i32,
        result: AvatarLegendsResult,
    },
}

/// Resultado classificado para HUNTERS_HUNTED.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum HuntersHuntedResult {
    Botch,
    Failure,
    Success(i32),
}

/// Resultado classificado para AVATAR_LEGENDS.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AvatarLegendsResult {
    StrongHit,
    WeakHit,
    Miss,
}

/// Comando: rolar dados com expressão polimórfica.
#[derive(Debug, Clone, Deserialize)]
pub struct RollDiceCommand {
    /// Expressão de dados (ex: "2d20+5kh1", "4d6dl1", "1d100")
    pub expression: String,
    /// Sistema de RPG ativo para avaliação polimórfica
    pub system_type: String,
    /// Difficulty para HUNTERS_HUNTED (opcional)
    pub difficulty: Option<u32>,
    /// Se especializado para HUNTERS_HUNTED
    pub is_specialized: Option<bool>,
    /// Se TRUE, emite evento para a Live (espectador + navegadores)
    pub broadcast_to_live: bool,
    /// ID da batalha para logar no CombatLog (opcional)
    pub battle_id: Option<String>,
    /// ID do combatente que está rolando (opcional)
    pub combatant_id: Option<String>,
    /// Nome do jogador que está rolando
    pub roller_name: String,
}

/// Resposta: resultado da rolagem de dados.
#[derive(Debug, Clone, Serialize)]
pub struct RollDiceResponse {
    pub success: bool,
    pub roll_result: DiceRollResult,
    pub rule_system_result: Option<RuleSystemRollResult>,
    pub message: String,
}

/// DTO para envio via WebSocket para clientes conectados na Live.
#[derive(Debug, Clone, Serialize)]
pub struct LiveDiceRollDto {
    pub roller_name: String,
    pub expression: String,
    pub total: i32,
    pub rolls: Vec<DieRollResult>,
    pub rule_system_result: Option<RuleSystemRollResult>,
    pub timestamp: String,
}

/// Comando: obter histórico de rolagens da sessão.
#[derive(Debug, Clone, Deserialize)]
pub struct GetDiceHistoryCommand {
    pub limit: Option<u32>,
}

/// Resposta: histórico de rolagens.
#[derive(Debug, Clone, Serialize)]
pub struct GetDiceHistoryResponse {
    pub rolls: Vec<LiveDiceRollDto>,
}

/// Entrada de histórico de rolagem para persistência em memória.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiceRollHistoryEntry {
    pub roller_name: String,
    pub expression: String,
    pub total: i32,
    pub timestamp: String,
    pub rule_system_result: Option<RuleSystemRollResult>,
}