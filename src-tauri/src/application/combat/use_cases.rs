// ============================================================================
// DungeonMaster — Casos de Uso de Combate (Passo 26/50)
// Orquestração sobre BattleRepository para estado de batalha ativa.
// ============================================================================

use crate::application::combat::dto::{
    AddCombatantResponse, AddCombatantToActiveBattleCommand,
    GetActiveBattleStateCommand, GetActiveBattleStateResponse,
    MoveCombatantTokenCommand, MoveCombatantTokenResponse,
    RemoveCombatantFromBattleCommand, RemoveCombatantResponse,
    ToggleBattleDoorCommand, ToggleBattleDoorResponse,
};
use crate::infrastructure::database::combat_repository::SqliteCombatRepository;
use crate::domain::combat::repository::BattleRepository;

/// Caso de uso: obter estado da batalha ativa.
pub struct GetActiveBattleStateUseCase {
    repo: SqliteCombatRepository,
}

impl GetActiveBattleStateUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetActiveBattleStateCommand,
    ) -> Result<GetActiveBattleStateResponse, crate::error::AppError> {
        let state = self.repo.get_active_battle_state(input.into()).await?;
        Ok(GetActiveBattleStateResponse { state })
    }
}

/// Caso de uso: mover token de combatente.
pub struct MoveCombatantTokenUseCase {
    repo: SqliteCombatRepository,
}

impl MoveCombatantTokenUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: MoveCombatantTokenCommand,
    ) -> Result<MoveCombatantTokenResponse, crate::error::AppError> {
        let combatant = self.repo.update_combatant_position(input.into()).await?;
        Ok(MoveCombatantTokenResponse {
            combatant_id: combatant.id,
            grid_x: combatant.grid_x,
            grid_y: combatant.grid_y,
        })
    }
}

/// Caso de uso: alternar estado de porta.
pub struct ToggleBattleDoorUseCase {
    repo: SqliteCombatRepository,
}

impl ToggleBattleDoorUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ToggleBattleDoorCommand,
    ) -> Result<ToggleBattleDoorResponse, crate::error::AppError> {
        let state = self.repo.toggle_battle_door(input.into()).await?;
        Ok(ToggleBattleDoorResponse {
            wall_id: input.door_wall_id,
            state,
        })
    }
}

/// Caso de uso: adicionar combatente à batalha ativa.
pub struct AddCombatantToActiveBattleUseCase {
    repo: SqliteCombatRepository,
}

impl AddCombatantToActiveBattleUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: AddCombatantToActiveBattleCommand,
    ) -> Result<AddCombatantResponse, crate::error::AppError> {
        let combatant = self.repo.add_combatant(input.into()).await?;
        Ok(AddCombatantResponse {
            combatant: combatant.into(),
        })
    }
}

/// Caso de uso: remover combatente da batalha.
pub struct RemoveCombatantFromBattleUseCase {
    repo: SqliteCombatRepository,
}

impl RemoveCombatantFromBattleUseCase {
    pub fn new(repo: SqliteCombatRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: RemoveCombatantFromBattleCommand,
    ) -> Result<RemoveCombatantResponse, crate::error::AppError> {
        self.repo.remove_combatant(input.into()).await?;
        Ok(RemoveCombatantResponse {
            combatant_id: input.combatant_id,
            success: true,
        })
    }
}
