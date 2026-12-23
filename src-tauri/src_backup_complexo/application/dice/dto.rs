// ============================================================================
// DungeonMaster — DTOs de Dados de Rolagem (Passo 40/50)
// Comandos e respostas serializados via serde para IPC de rolagem de dados.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::dice::{
    DiceRollResponse, DieRollResult, GetDiceHistoryResponse, HuntersHuntedResult,
    RollDiceCommand, RollDiceResponse, RuleSystemRollResult,
    AvatarLegendsResult,
};

// Re-exporta tipos de domínio para conveniência do frontend.
pub use crate::domain::dice::{
    DiceRollResult as DiceRollResultDto, DieRollResult as DieRollResultDto,
    RuleSystemRollResult as RuleSystemRollResultDto,
    HuntersHuntedResult as HuntersHuntedResultDto,
    AvatarLegendsResult as AvatarLegendsResultDto,
    DiceEvaluationResult as DiceEvaluationResultDto,
};

/// Comando de entrada: rolar dados com expressão polimórfica.
#[derive(Debug, Clone, Deserialize)]
pub struct RollDiceCommandDto {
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
pub struct RollDiceResponseDto {
    pub success: bool,
    pub roll_result: DiceRollResultDto,
    pub rule_system_result: Option<RuleSystemRollResultDto>,
    pub message: String,
}

/// Comando: obter histórico de rolagens da sessão.
#[derive(Debug, Clone, Deserialize)]
pub struct GetDiceHistoryCommandDto {
    pub limit: Option<u32>,
}

/// Resposta: histórico de rolagens.
#[derive(Debug, Clone, Serialize)]
pub struct GetDiceHistoryResponseDto {
    pub rolls: Vec<crate::domain::dice::DiceRollHistoryEntry>,
}

/// Conversão de DTO de domínio para DTO de aplicação.
impl From<DiceRollResponse> for RollDiceResponseDto {
    fn from(r: DiceRollResponse) -> Self {
        Self {
            success: r.success,
            roll_result: r.roll_result.into(),
            rule_system_result: r.rule_system_result.map(|r| r.into()),
            message: r.message,
        }
    }
}