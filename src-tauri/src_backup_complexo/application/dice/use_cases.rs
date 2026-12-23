// ============================================================================
// DungeonMaster — Casos de Uso de Dados (Passo 40/50)
// Orquestração sobre DiceRepository para rolagem de dados com
// avaliação polimórfica por sistema de RPG.
// ============================================================================

use crate::application::dice::dto::{
    RollDiceCommandDto, RollDiceResponseDto,
    GetDiceHistoryCommandDto, GetDiceHistoryResponseDto,
};
use crate::domain::dice::RollDiceCommand;
use crate::error::AppError;

/// Caso de uso: rolar dados com avaliação polimórfica por sistema de RPG.
pub struct RollDiceUseCase {
    repo: crate::infrastructure::dice::dice_repository::DiceRepositoryImpl,
}

impl RollDiceUseCase {
    pub fn new(repo: crate::infrastructure::dice::dice_repository::DiceRepositoryImpl) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RollDiceCommandDto,
    ) -> Result<RollDiceResponseDto, AppError> {
        let domain_cmd = RollDiceCommand {
            expression: input.expression,
            system_type: input.system_type,
            difficulty: input.difficulty,
            is_specialized: input.is_specialized,
            broadcast_to_live: input.broadcast_to_live,
            battle_id: input.battle_id,
            combatant_id: input.combatant_id,
            roller_name: input.roller_name,
        };
        let response = self.repo.roll_dice(domain_cmd).await?;
        Ok(RollDiceResponseDto::from(response))
    }
}

/// Caso de uso: obter histórico de rolagens da sessão.
pub struct GetDiceHistoryUseCase {
    repo: crate::infrastructure::dice::dice_repository::DiceRepositoryImpl,
}

impl GetDiceHistoryUseCase {
    pub fn new(repo: crate::infrastructure::dice::dice_repository::DiceRepositoryImpl) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetDiceHistoryCommandDto,
    ) -> Result<GetDiceHistoryResponseDto, AppError> {
        self.repo.get_dice_history(input).await
    }
}