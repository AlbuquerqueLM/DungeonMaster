// ============================================================================
// DungeonMaster — Repositorio SQLite de Combate (Passo 26/50)
// Implementacao SQLx do BattleRepository para estado de batalha ativa
// e movimentacao de tokens no tabuleiro tático.
// ============================================================================

use crate::domain::combat::repository::BattleRepository;
use crate::domain::combat::{
    ActiveBattleState, AddCombatantToActiveBattleCommand, AdvanceCombatTurnCommand,
    Battle, Combatant, GetActiveBattleStateCommand, InitiativeQueueEntry,
    MoveCombatantTokenCommand, PreviousCombatTurnCommand,
    RemoveCombatantFromBattleCommand, ReorderInitiativeQueueCommand,
    RollBattleInitiativeCommand, SetCombatantInitiativeManualCommand,
    SetCombatantTurnActionStateCommand, ToggleBattleDoorCommand,
    BattleDoorState, BattleDoorStateDto, InitiativeMode, TurnActionState,
    InitiativeRollResult, AdvanceCombatTurnResponse, PreviousCombatTurnResponse,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use rand::Rng;
use sqlx::Row;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct SqliteCombatRepository {
    pool: DatabasePool,
}

impl SqliteCombatRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl BattleRepository for SqliteCombatRepository {
    async fn find_active_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Option<Battle>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, status, current_round, grid_map_id,\n             combatants_json, active_effects_json, door_states_json,\n             created_at, updated_at\n             FROM battles\n             WHERE campaign_id = ?1 AND status = 'ACTIVE'\n             LIMIT 1",
        )
        .bind(campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_battle(&r)))
    }

    async fn get_active_battle_state(
        &self,
        input: GetActiveBattleStateCommand,
    ) -> Result<ActiveBattleState, AppError> {
        let battle = self
            .find_active_by_campaign(&input.campaign_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "nenhuma batalha ativa encontrada para a campanha: {}",
                    input.campaign_id
                ))
            })?;

        // Desserializa combatentes.
        let combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        // Tenta obter o grid tático associado.
        let grid_map = if let Some(map_id) = &battle.grid_map_id {
            let map_row = sqlx::query(
                "SELECT id, campaign_id, name, map_type, image_path, width_px, height_px,\n                 scale_config_json, grid_config_json, fog_of_war_json, markers_json,\n                 tile_metadata_json, linked_location_id, linked_location_name,\n                 created_at, updated_at\n                 FROM maps WHERE id = ?1",
            )
            .bind(map_id)
            .fetch_optional(&self.pool.inner)
            .await?;

            map_row.map(|r| self.row_to_cartography_map(&r))
        } else {
            None
        };

        // Desserializa efeitos ativos.
        let active_effects: Vec<serde_json::Value> =
            serde_json::from_str(&battle.active_effects_json).unwrap_or_default();

        // Desserializa estados de porta.
        let door_states: Vec<BattleDoorStateDto> =
            serde_json::from_str(&battle.door_states_json).unwrap_or_default();

        Ok(ActiveBattleState {
            battle,
            grid_map,
            combatants,
            active_effects,
            door_states,
        })
    }

    async fn update_combatant_position(
        &self,
        input: MoveCombatantTokenCommand,
    ) -> Result<Combatant, AppError> {
        // Verifica se a batalha existe e está ativa.
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        // Verifica se o combatente existe nesta batalha.
        let existing = self
            .find_combatant_by_id(&input.combatant_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente não encontrado: {}",
                    input.combatant_id
                ))
            })?;

        let now = Utc::now().to_rfc3339();

        // Atualiza a posição do combatente.
        sqlx::query(
            "UPDATE combatants\n               SET grid_x = ?3, grid_y = ?4, updated_at = ?5\n               WHERE id = ?1 AND battle_id = ?2",
        )
        .bind(&input.combatant_id)
        .bind(&input.battle_id)
        .bind(input.target_grid_x)
        .bind(input.target_grid_y)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        // Retorna o combatente atualizado.
        self.find_combatant_by_id(&input.combatant_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente não encontrado após atualização: {}",
                    input.combatant_id
                ))
            })
    }

    async fn toggle_battle_door(
        &self,
        input: ToggleBattleDoorCommand,
    ) -> Result<String, AppError> {
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        // Carrega os estados de porta atuais.
        let battle = self.find_active_by_id(&input.battle_id).await?.unwrap();
        let mut door_states: Vec<BattleDoorStateDto> =
            serde_json::from_str(&battle.door_states_json).unwrap_or_default();

        // Encontra ou cria o estado da porta.
        let new_state = if let Some(ds) = door_states
            .iter_mut()
            .find(|ds| ds.wall_id == input.door_wall_id)
        {
            let current: BattleDoorState =
                BattleDoorState::from_str(&ds.state).unwrap_or(BattleDoorState::Closed);
            let toggled = current.toggle();
            ds.state = toggled.as_str().to_string();
            toggled
        } else {
            // Porta não existe ainda, cria como aberta por padrão.
            let new_state = BattleDoorState::Open;
            door_states.push(BattleDoorStateDto {
                wall_id: input.door_wall_id.clone(),
                state: new_state.as_str().to_string(),
            });
            new_state
        };

        let door_states_json = serde_json::to_string(&door_states).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar estados de porta: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET door_states_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&door_states_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(new_state.as_str().to_string())
    }

    async fn add_combatant(
        &self,
        input: AddCombatantToActiveBattleCommand,
    ) -> Result<Combatant, AppError> {
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        let faction = input.faction;
        let width_cells = input.width_cells.unwrap_or(1);
        let height_cells = input.height_cells.unwrap_or(1);
        let hp = input.hp.unwrap_or(0);
        let max_hp = input.max_hp.unwrap_or(0);
        let ac = input.ac.unwrap_or(10);
        let initiative = input.initiative.unwrap_or(0);
        let conditions_json = input.conditions_json.unwrap_or_else(|| "[]".to_string());

        sqlx::query(
            r#"INSERT INTO combatants (
                id, battle_id, name, faction, grid_x, grid_y,
                width_cells, height_cells, token_path, hp, max_hp,
                ac, initiative, conditions_json, is_alive, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)"#,
        )
        .bind(&id)
        .bind(&input.battle_id)
        .bind(&input.name)
        .bind(&faction)
        .bind(input.grid_x)
        .bind(input.grid_y)
        .bind(width_cells)
        .bind(height_cells)
        .bind(&input.token_path)
        .bind(hp)
        .bind(max_hp)
        .bind(ac)
        .bind(initiative)
        .bind(&conditions_json)
        .bind(true)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Combatant {
            id,
            battle_id: input.battle_id,
            name: input.name,
            faction,
            grid_x: input.grid_x,
            grid_y: input.grid_y,
            width_cells,
            height_cells,
            token_path: input.token_path,
            hp,
            max_hp,
            ac,
            initiative,
            conditions_json,
            is_alive: true,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn remove_combatant(
        &self,
        input: RemoveCombatantFromBattleCommand,
    ) -> Result<(), AppError> {
        sqlx::query("DELETE FROM combatants WHERE id = ?1 AND battle_id = ?2")
            .bind(&input.combatant_id)
            .bind(&input.battle_id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    /// Rola iniciativa para os combatentes da batalha.
    async fn roll_battle_initiative(
        &self,
        input: RollBattleInitiativeCommand,
    ) -> Result<Vec<InitiativeRollResult>, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mode: InitiativeMode =
            InitiativeMode::from_str(&input.mode).unwrap_or(InitiativeMode::All);

        // Busca o system_type da campanha para regras de iniciativa.
        let campaign_row = sqlx::query(
            "SELECT system_type FROM campaigns WHERE id = ?1",
        )
        .bind(&battle.campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        let system_type = campaign_row
            .and_then(|r| r.get::<Option<String>, _>("system_type"))
            .unwrap_or_else(|| "ADD_2E".to_string());

        // Carrega combatentes atuais.
        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let mut results = Vec::new();
        let mut rng = rand::thread_rng();

        for combatant in combatants.iter_mut() {
            // Pula combatentes derrotados (DEFEATED) na rolagem, exceto se modo for RESET.
            if combatant.turn_action_state == TurnActionState::Defeated.as_str()
                && mode != InitiativeMode::Reset
            {
                continue;
            }

            // Pula NPCs se modo for NPCS_ONLY e combatente não é NPC (faction != ENEMY/NEUTRAL).
            if mode == InitiativeMode::NpcsOnly
                && combatant.faction != "ENEMY"
                && combatant.faction != "NEUTRAL"
            {
                continue;
            }

            // Se modo for RESET, limpa valores.
            if mode == InitiativeMode::Reset {
                combatant.initiative = 0;
                combatant.initiative_roll_value = 0;
                combatant.initiative_bonus = 0;
                combatant.turn_action_state = TurnActionState::Normal.as_str().to_string();
                results.push(InitiativeRollResult {
                    combatant_id: combatant.id.clone(),
                    initiative_value: 0,
                    roll_raw: 0,
                    modifier: 0,
                });
                continue;
            }

            // Rolagem baseada no sistema de regras.
            let (roll_raw, modifier) = match system_type.as_str() {
                "ADD_2E" => {
                    // 1d10 + speed_factor (initiative_bonus como speed factor)
                    let roll: i32 = rng.gen_range(1..=10);
                    (roll, combatant.initiative_bonus)
                }
                "HUNTERS_HUNTED" => {
                    // 1d10 + Dexterity + Wits (initiative_bonus como Dex+Wits)
                    let roll: i32 = rng.gen_range(1..=10);
                    (roll, combatant.initiative_bonus)
                }
                "AVATAR_LEGENDS" => {
                    // Iniciativa por fases de troca de golpes - não rola dado, usa valor base
                    (0, combatant.initiative_bonus)
                }
                _ => {
                    // Default: 1d20 + bonus (D&D 5e style)
                    let roll: i32 = rng.gen_range(1..=20);
                    (roll, combatant.initiative_bonus)
                }
            };

            let total = roll_raw + modifier;
            combatant.initiative = total;
            combatant.initiative_roll_value = roll_raw;
            combatant.turn_action_state = TurnActionState::Normal.as_str().to_string();

            results.push(InitiativeRollResult {
                combatant_id: combatant.id.clone(),
                initiative_value: total,
                roll_raw,
                modifier,
            });
        }

        // Ordena combatentes por iniciativa.
        match system_type.as_str() {
            "ADD_2E" => {
                // Ordem crescente (menor valor age primeiro).
                combatants.sort_by(|a, b| a.initiative.cmp(&b.initiative));
            }
            "HUNTERS_HUNTED" => {
                // Ordem decrescente (maior valor age primeiro), desempate por Dex+Wits.
                combatants.sort_by(|a, b| {
                    b.initiative
                        .cmp(&a.initiative)
                        .then_with(|| b.initiative_bonus.cmp(&a.initiative_bonus))
                });
            }
            _ => {
                // Ordem decrescente por padrão.
                combatants.sort_by(|a, b| b.initiative.cmp(&a.initiative));
            }
        }

        // Serializa combatentes atualizados.
        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, initiative_mode = ?3,\n                   current_turn_index = 0, updated_at = ?4\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(mode.as_str())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(results)
    }

    /// Avança para o próximo turno elegível.
    async fn advance_combat_turn(
        &self,
        input: AdvanceCombatTurnCommand,
    ) -> Result<AdvanceCombatTurnResponse, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        if combatants.is_empty() {
            return Ok(AdvanceCombatTurnResponse {
                current_turn_index: 0,
                current_round: battle.current_round,
                active_combatant_id: None,
                turned_advanced: false,
            });
        }

        let system_type = battle
            .initiative_mode
            .as_str()
            .to_string(); // usado apenas para referência, ordenação já está no JSON

        let current_index = battle.current_turn_index as usize;
        let mut next_index = current_index + 1;
        let mut new_round = battle.current_round;
        let mut turned_advanced = true;

        // Avança pulando combatentes DEFEATED (a menos que todos estejam DEFEATED).
        let all_defeated = combatants.iter().all(|c| {
            c.turn_action_state == TurnActionState::Defeated.as_str() || !c.is_alive
        });

        if all_defeated {
            turned_advanced = false;
            return Ok(AdvanceCombatTurnResponse {
                current_turn_index: current_index as i32,
                current_round: new_round,
                active_combatant_id: None,
                turned_advanced: false,
            });
        }

        // Procura o próximo combatente não-DEFEATED.
        while next_index < combatants.len() {
            let c = &combatants[next_index];
            if c.turn_action_state != TurnActionState::Defeated.as_str() && c.is_alive {
                break;
            }
            next_index += 1;
        }

        // Se chegou ao fim da fila, incrementa rodada e volta ao início.
        if next_index >= combatants.len() {
            new_round += 1;
            next_index = 0;
            // Procura o primeiro combatente não-DEFEATED na nova rodada.
            while next_index < combatants.len() {
                let c = &combatants[next_index];
                if c.turn_action_state != TurnActionState::Defeated.as_str() && c.is_alive {
                    break;
                }
                next_index += 1;
            }
        }

        let active_combatant_id = if next_index < combatants.len() {
            Some(combatants[next_index].id.clone())
        } else {
            None
        };

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET current_turn_index = ?2, current_round = ?3,\n                   round_started_at = ?4, updated_at = ?5\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(next_index as i32)
        .bind(new_round)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(AdvanceCombatTurnResponse {
            current_turn_index: next_index as i32,
            current_round: new_round,
            active_combatant_id,
            turned_advanced,
        })
    }

    /// Volta ao turno anterior.
    async fn previous_combat_turn(
        &self,
        input: PreviousCombatTurnCommand,
    ) -> Result<PreviousCombatTurnResponse, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        if combatants.is_empty() {
            return Ok(PreviousCombatTurnResponse {
                current_turn_index: 0,
                current_round: battle.current_round,
                active_combatant_id: None,
            });
        }

        let current_index = battle.current_turn_index as usize;
        let mut prev_index = if current_index == 0 {
            combatants.len() - 1
        } else {
            current_index - 1
        };

        // Procura o anterior combatente não-DEFEATED.
        let mut attempts = 0;
        while attempts < combatants.len() {
            let c = &combatants[prev_index];
            if c.turn_action_state != TurnActionState::Defeated.as_str() && c.is_alive {
                break;
            }
            if prev_index == 0 {
                prev_index = combatants.len() - 1;
            } else {
                prev_index -= 1;
            }
            attempts += 1;
        }

        let active_combatant_id = if attempts < combatants.len() {
            Some(combatants[prev_index].id.clone())
        } else {
            None
        };

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET current_turn_index = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(prev_index as i32)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(PreviousCombatTurnResponse {
            current_turn_index: prev_index as i32,
            current_round: battle.current_round,
            active_combatant_id,
        })
    }

    /// Define o valor de iniciativa manualmente.
    async fn set_combatant_initiative_manual(
        &self,
        input: SetCombatantInitiativeManualCommand,
    ) -> Result<Combatant, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente não encontrado: {}",
                    input.combatant_id
                ))
            })?;

        combatants[combatant_idx].initiative = input.new_initiative;
        combatants[combatant_idx].initiative_roll_value = input.new_initiative;
        combatants[combatant_idx].turn_action_state =
            TurnActionState::Normal.as_str().to_string();
        combatants[combatant_idx].updated_at = Utc::now().to_rfc3339();

        // Reordena por iniciativa (ordem decrescente por padrão).
        combatants.sort_by(|a, b| b.initiative.cmp(&a.initiative));

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(combatants[combatant_idx].clone())
    }

    /// Reordena a fila de iniciativa por IDs ordenados.
    async fn reorder_initiative_queue(
        &self,
        input: ReorderInitiativeQueueCommand,
    ) -> Result<Vec<String>, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        // Reordena combatentes conforme a lista de IDs fornecida.
        let mut reordered: Vec<Combatant> = Vec::new();
        for id in &input.ordered_combatant_ids {
            if let Some(c) = combatants.iter().find(|c| c.id == *id) {
                reordered.push(c.clone());
            }
        }
        // Adiciona combatentes não listados no final.
        for c in &combatants {
            if !reordered.iter().any(|r| r.id == c.id) {
                reordered.push(c.clone());
            }
        }

        let combatants_json = serde_json::to_string(&reordered).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(reordered.iter().map(|c| c.id.clone()).collect())
    }

    /// Define o estado de ação de turno de um combatente.
    async fn set_combatant_turn_action_state(
        &self,
        input: SetCombatantTurnActionStateCommand,
    ) -> Result<TurnActionState, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente não encontrado: {}",
                    input.combatant_id
                ))
            })?;

        let new_state: TurnActionState =
            TurnActionState::from_str(&input.state).unwrap_or(TurnActionState::Normal);
        combatants[combatant_idx].turn_action_state = new_state.as_str().to_string();
        combatants[combatant_idx].updated_at = Utc::now().to_rfc3339();

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        let now = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(new_state)
    }

    /// Obtém a fila de iniciativa ordenada com estados de turno.
    async fn get_initiative_queue(
        &self,
        battle_id: &str,
    ) -> Result<Vec<InitiativeQueueEntry>, AppError> {
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha não encontrada: {}", battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        // Ordena por iniciativa (decrescente por padrão).
        combatants.sort_by(|a, b| b.initiative.cmp(&a.initiative));

        let active_index = battle.current_turn_index as usize;

        Ok(combatants
            .into_iter()
            .enumerate()
            .map(|(i, c)| InitiativeQueueEntry {
                combatant_id: c.id,
                name: c.name,
                initiative: c.initiative,
                turn_action_state: c.turn_action_state,
                is_active_turn: i == active_index,
                is_defeated: c.turn_action_state == TurnActionState::Defeated.as_str()
                    || !c.is_alive,
            })
            .collect())
    }
}

impl SqliteCombatRepository {
    async fn find_active_by_id(&self, battle_id: &str) -> Result<Option<Battle>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, status, current_round, grid_map_id,\n             combatants_json, active_effects_json, door_states_json,\n             created_at, updated_at\n             FROM battles\n             WHERE id = ?1 AND status = 'ACTIVE'",
        )
        .bind(battle_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_battle(&r)))
    }

    async fn find_combatant_by_id(&self, combatant_id: &str) -> Result<Option<Combatant>, AppError> {
        let row = sqlx::query(
            "SELECT id, battle_id, name, faction, grid_x, grid_y, width_cells, height_cells,\n             token_path, hp, max_hp, ac, initiative, conditions_json, is_alive,\n             created_at, updated_at\n             FROM combatants\n             WHERE id = ?1",
        )
        .bind(combatant_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_combatant(&r)))
    }

    fn row_to_battle(&self, r: &sqlx::sqlite::SqliteRow) -> Battle {
        Battle {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            status: r.get::<String, _>("status"),
            current_round: r.get::<i32, _>("current_round"),
            grid_map_id: r.get::<Option<String>, _>("grid_map_id"),
            combatants_json: r.get::<String, _>("combatants_json"),
            active_effects_json: r.get::<String, _>("active_effects_json"),
            door_states_json: r.get::<String, _>("door_states_json"),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }

    fn row_to_combatant(&self, r: &sqlx::sqlite::SqliteRow) -> Combatant {
        Combatant {
            id: r.get::<String, _>("id"),
            battle_id: r.get::<String, _>("battle_id"),
            name: r.get::<String, _>("name"),
            faction: r.get::<String, _>("faction"),
            grid_x: r.get::<i32, _>("grid_x"),
            grid_y: r.get::<i32, _>("grid_y"),
            width_cells: r.get::<i32, _>("width_cells"),
            height_cells: r.get::<i32, _>("height_cells"),
            token_path: r.get::<Option<String>, _>("token_path"),
            hp: r.get::<i32, _>("hp"),
            max_hp: r.get::<i32, _>("max_hp"),
            ac: r.get::<i32, _>("ac"),
            initiative: r.get::<i32, _>("initiative"),
            conditions_json: r.get::<String, _>("conditions_json"),
            is_alive: r.get::<bool, _>("is_alive"),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }

    fn row_to_cartography_map(
        &self,
        r: &sqlx::sqlite::SqliteRow,
    ) -> crate::domain::cartography::Map {
        crate::domain::cartography::Map {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            map_type: crate::domain::cartography::MapType::from_str(
                &r.get::<String, _>("map_type"),
            )
            .unwrap_or(crate::domain::cartography::MapType::TacticalGrid),
            image_path: r.get::<String, _>("image_path"),
            width_px: r.get::<i32, _>("width_px") as u32,
            height_px: r.get::<i32, _>("height_px") as u32,
            scale_config_json: r.get::<String, _>("scale_config_json"),
            grid_config_json: r.get::<String, _>("grid_config_json"),
            fog_of_war_json: r.get::<String, _>("fog_of_war_json"),
            markers_json: r.get::<String, _>("markers_json"),
            tile_metadata_json: r.get::<Option<String>, _>("tile_metadata_json"),
            linked_location_id: r.get::<Option<String>, _>("linked_location_id"),
            linked_location_name: r.get::<Option<String>, _>("linked_location_name"),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }
}
