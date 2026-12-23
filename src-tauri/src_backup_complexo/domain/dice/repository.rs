// ============================================================================
// DungeonMaster — Trait de Repositório de Dados (Passo 40/50)
// Contrato agnóstico de framework para o motor de rolagem de dados com
// avaliação polimórfica por sistema de RPG.
// ============================================================================

use crate::domain::dice::{
    DiceRollResponse, GetDiceHistoryResponse, RollDiceCommand,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato para avaliação de rolagens de dados com suporte a sistemas de RPG
/// polimórficos e projeção opcional para clientes Live.
#[async_trait]
pub trait DiceRepository: Send + Sync {
    /// Avalia uma expressão de dados com validação polimórfica por sistema de RPG.
    /// Se broadcast_to_live for true, também difunde o resultado para clientes
    //  WebSocket conectados na Live.
    async fn roll_dice(
        &self,
        input: RollDiceCommand,
    ) -> Result<DiceRollResponse, AppError>;

    /// Retorna o histórico de rolagens da sessão atual.
    async fn get_dice_history(
        &self,
        input: GetDiceHistoryCommand,
    ) -> Result<GetDiceHistoryResponse, AppError>;
}