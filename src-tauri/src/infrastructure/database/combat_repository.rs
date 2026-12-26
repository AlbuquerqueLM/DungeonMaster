// ============================================================================
// DungeonMaster ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Repositorio SQLite de Combate (Passo 26/50)
// Implementacao SQLx do BattleRepository para estado de batalha ativa
// e movimentacao de tokens no tabuleiro tÃƒÆ’Ã‚Â¡tico.
// ============================================================================

use crate::domain::combat::repository::BattleRepository;
use crate::domain::combat::{
    ActiveBattleState, AddCombatantToActiveBattleCommand, AdvanceCombatTurnCommand,
    AdvanceCombatTurnResponse, ApplyCombatantHealthDeltaCommand,
    ApplyCombatantHealthDeltaResponse, ApplyConditionToCombatantsCommand,
    ApplyConditionToCombatantsResponse, Battle, Combatant,
    CombatLogEntryDto, ExportCombatLogMarkdownCommand, ExportCombatLogMarkdownResponse,
    GetActiveBattleStateCommand, HealthMutationType, HealthMutationResultDto, HistoryEntry, BattleHistorySnapshot,
    InitiativeQueueEntry, MoveCombatantTokenCommand, PreviousCombatTurnCommand,
    PreviousCombatTurnResponse, RemoveCombatantFromBattleCommand,
    ReorderInitiativeQueueCommand, RollBattleInitiativeCommand,
    SetCombatantInitiativeManualCommand, SetCombatantTurnActionStateCommand,
    ToggleBattleDoorCommand,
    BattleDoorState, BattleDoorStateDto, DamageType,
    InitiativeMode, TurnActionState,
    InitiativeRollResult, ConditionCategory, ConditionDurationType,
    ConditionTickTiming, ExpiredConditionAlert, RecurringEffectAlert,
    TurnTransitionResult, ConditionPayload, ConditionTarget,
    ConditionApplicationResult, UpdateCombatantConditionCommand,
    UpdateCombatantConditionResponse, RemoveCombatantConditionCommand,
    RemoveCombatantConditionResponse,
    UndoLastBattleActionCommand, UndoLastBattleActionResponse,
    RedoBattleActionCommand, RedoBattleActionResponse,
    AppendCustomLogNoteCommand, AppendCustomLogNoteResponse,
    UndoRedoStatus,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use fastrand::Rng;
use sqlx::Row;
use std::collections::VecDeque;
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

/// Pilha de histÃ³rico (Memento) para Undo/Redo, limitada a 25 entradas por batalha.
#[derive(Debug, Clone)]
pub struct BattleHistoryStack {
    /// Pilha de aÃ§Ãµes nÃ£o desfeitas (topo = mais recente).
    undo_stack: VecDeque<HistoryEntry>,
    /// Pilha de aÃ§Ãµes desfeitas (topo = mais recente desfeita).
    redo_stack: VecDeque<HistoryEntry>,
    /// Limite mÃ¡ximo de entradas na pilha de desfazer.
    max_size: usize,
}

impl BattleHistoryStack {
    pub fn new() -> Self {
        Self {
            undo_stack: VecDeque::new(),
            redo_stack: VecDeque::new(),
            max_size: 25,
        }
    }

    pub fn push(&mut self, entry: HistoryEntry) {
        // Quando uma nova aÃ§Ã£o Ã© empilhada, a pilha de refazer Ã© limpa.
        self.redo_stack.clear();
        if self.undo_stack.len() >= self.max_size {
            self.undo_stack.pop_front();
        }
        self.undo_stack.push_back(entry);
    }

    pub fn peek_undo(&self) -> Option<&HistoryEntry> {
        self.undo_stack.back()
    }

    pub fn peek_redo(&self) -> Option<&HistoryEntry> {
        self.redo_stack.back()
    }

    pub fn pop_undo(&mut self) -> Option<HistoryEntry> {
        self.undo_stack.pop_back()
    }

    pub fn pop_redo(&mut self) -> Option<HistoryEntry> {
        self.redo_stack.pop_back()
    }

    pub fn push_redo(&mut self, entry: HistoryEntry) {
        self.redo_stack.push_back(entry);
    }

    pub fn push_undo(&mut self, entry: HistoryEntry) {
        self.undo_stack.push_back(entry);
    }

    pub fn pending_undo_label(&self) -> Option<String> {
        self.undo_label()
    }

    pub fn pending_redo_label(&self) -> Option<String> {
        self.redo_label()
    }

    pub fn history_size(&self) -> usize {
        self.len()
    }

    pub fn can_undo(&self) -> bool {
        !self.undo_stack.is_empty()
    }

    pub fn can_redo(&self) -> bool {
        !self.redo_stack.is_empty()
    }

    pub fn len(&self) -> usize {
        self.undo_stack.len()
    }

    pub fn undo_label(&self) -> Option<String> {
        self.undo_stack.back().map(|e| e.action_label.clone())
    }

    pub fn redo_label(&self) -> Option<String> {
        self.redo_stack.back().map(|e| e.action_label.clone())
    }
}

// Armazenamento em memÃ³ria das pilhas de histÃ³rico por battle_id.
// Em produÃ§Ã£o isto poderia ser movido para um serviÃ§o dedicado com TTL.
use std::collections::HashMap;
use std::sync::Mutex;
use once_cell::sync::Lazy;

static HISTORY_STACKS: Lazy<Mutex<HashMap<String, BattleHistoryStack>>> =
    Lazy::new(|| Mutex::new(HashMap::new()));

fn get_history_stack(battle_id: &str) -> BattleHistoryStack {
    let stacks = HISTORY_STACKS.lock().unwrap();
    stacks
        .get(battle_id)
        .cloned()
        .unwrap_or_else(|| BattleHistoryStack::new())
}

fn set_history_stack(battle_id: &str, stack: BattleHistoryStack) {
    let mut stacks = HISTORY_STACKS.lock().unwrap();
    stacks.insert(battle_id.to_string(), stack);
}

#[async_trait::async_trait]
impl BattleRepository for SqliteCombatRepository {
    async fn find_active_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Option<Battle>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, status, current_round, current_turn_index, grid_map_id,\n             combatants_json, active_effects_json, door_states_json, combat_log_json,\n             initiative_mode, round_started_at,\n             created_at, updated_at\n             FROM battles\n             WHERE campaign_id = ?1 AND status = 'ACTIVE'\n             LIMIT 1",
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

        // Tenta obter o grid tÃƒÆ’Ã‚Â¡tico associado.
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
        // Verifica se a batalha existe e estÃƒÆ’Ã‚Â¡ ativa.
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        // Verifica se o combatente existe nesta batalha.
        let existing = self
            .find_combatant_by_id(&input.combatant_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado: {}",
                    input.combatant_id
                ))
            })?;

        let now = Utc::now().to_rfc3339();

        // Atualiza a posiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o do combatente usando prepared statement (Passo 44/50).
        let start = std::time::Instant::now();
        let mut stmt = sqlx::query(
            "UPDATE combatants\n               SET grid_x = ?3, grid_y = ?4, updated_at = ?5\n               WHERE id = ?1 AND battle_id = ?2",
        )
        .prepare(&self.pool.inner)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao preparar statement: {e}")))?;
        stmt.bind(&input.combatant_id)
            .bind(&input.battle_id)
            .bind(input.target_grid_x)
            .bind(input.target_grid_y)
            .bind(&now)
            .execute(&self.pool.inner)
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao atualizar combatente: {e}")))?;
        let duration_ms = start.elapsed().as_secs_f64() * 1000.0;
        self.pool.record_query_timing("move_combatant_token", duration_ms);

        // Retorna o combatente atualizado.
        self.find_combatant_by_id(&input.combatant_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado apÃƒÆ’Ã‚Â³s atualizaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o: {}",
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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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
            // Porta nÃƒÆ’Ã‚Â£o existe ainda, cria como aberta por padrÃƒÆ’Ã‚Â£o.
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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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

        // Insere o combatente usando prepared statement (Passo 44/50).
        let start = std::time::Instant::now();
        let mut stmt = sqlx::query(
            r#"INSERT INTO combatants (
                id, battle_id, name, faction, grid_x, grid_y,
                width_cells, height_cells, token_path, hp, max_hp,
                ac, initiative, conditions_json, is_alive, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)"#,
        )
        .prepare(&self.pool.inner)
        .await
        .map_err(|e| AppError::Infrastructure(format!("falha ao preparar statement: {e}")))?;
        stmt.bind(&id)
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
            .await
            .map_err(|e| AppError::Infrastructure(format!("falha ao inserir combatente: {e}")))?;
        let duration_ms = start.elapsed().as_secs_f64() * 1000.0;
        self.pool.record_query_timing("add_combatant", duration_ms);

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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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
        let mut rng = fastrand::Rng::new();

        for combatant in combatants.iter_mut() {
            // Pula combatentes derrotados (DEFEATED) na rolagem, exceto se modo for RESET.
            if combatant.turn_action_state == TurnActionState::Defeated.as_str()
                && mode != InitiativeMode::Reset
            {
                continue;
            }

            // Pula NPCs se modo for NPCS_ONLY e combatente nÃƒÆ’Ã‚Â£o ÃƒÆ’Ã‚Â© NPC (faction != ENEMY/NEUTRAL).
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
                    let roll: i32 = rng.u32(1..=10) as i32;
                    (roll, combatant.initiative_bonus)
                }
                "HUNTERS_HUNTED" => {
                    // 1d10 + Dexterity + Wits (initiative_bonus como Dex+Wits)
                    let roll: i32 = rng.u32(1..=10) as i32;
                    (roll, combatant.initiative_bonus)
                }
                "AVATAR_LEGENDS" => {
                    // Iniciativa por fases de troca de golpes - nÃƒÆ’Ã‚Â£o rola dado, usa valor base
                    (0, combatant.initiative_bonus)
                }
                _ => {
                    // Default: 1d20 + bonus (D&D 5e style)
                    let roll: i32 = rng.u32(1..=20) as i32;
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
                // Ordem decrescente por padrÃƒÆ’Ã‚Â£o.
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

    /// AvanÃƒÆ’Ã‚Â§a para o prÃƒÆ’Ã‚Â³ximo turno elegÃƒÆ’Ã‚Â­vel.
    async fn advance_combat_turn(
        &self,
        input: AdvanceCombatTurnCommand,
    ) -> Result<AdvanceCombatTurnResponse, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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
            .to_string(); // usado apenas para referÃƒÆ’Ã‚Âªncia, ordenaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o jÃƒÆ’Ã‚Â¡ estÃƒÆ’Ã‚Â¡ no JSON

        let current_index = battle.current_turn_index as usize;
        let mut next_index = current_index + 1;
        let mut new_round = battle.current_round;
        let mut turned_advanced = true;

        // AvanÃƒÆ’Ã‚Â§a pulando combatentes DEFEATED (a menos que todos estejam DEFEATED).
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

        // Procura o prÃƒÆ’Ã‚Â³ximo combatente nÃƒÆ’Ã‚Â£o-DEFEATED.
        while next_index < combatants.len() {
            let c = &combatants[next_index];
            if c.turn_action_state != TurnActionState::Defeated.as_str() && c.is_alive {
                break;
            }
            next_index += 1;
        }

        // Se chegou ao fim da fila, incrementa rodada e volta ao inÃƒÆ’Ã‚Â­cio.
        if next_index >= combatants.len() {
            new_round += 1;
            next_index = 0;
            // Procura o primeiro combatente nÃƒÆ’Ã‚Â£o-DEFEATED na nova rodada.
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

        // Processa ticks de condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes apÃƒÆ’Ã‚Â³s avanÃƒÆ’Ã‚Â§ar o turno.
        let turn_result = self.process_condition_ticks(&input.battle_id).await?;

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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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

        // Procura o anterior combatente nÃƒÆ’Ã‚Â£o-DEFEATED.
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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado: {}",
                    input.combatant_id
                ))
            })?;

        combatants[combatant_idx].initiative = input.new_initiative;
        combatants[combatant_idx].initiative_roll_value = input.new_initiative;
        combatants[combatant_idx].turn_action_state =
            TurnActionState::Normal.as_str().to_string();
        combatants[combatant_idx].updated_at = Utc::now().to_rfc3339();

        // Reordena por iniciativa (ordem decrescente por padrÃƒÆ’Ã‚Â£o).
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
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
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
        // Adiciona combatentes nÃƒÆ’Ã‚Â£o listados no final.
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

    /// Define o estado de aÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de turno de um combatente.
    async fn set_combatant_turn_action_state(
        &self,
        input: SetCombatantTurnActionStateCommand,
    ) -> Result<TurnActionState, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado: {}",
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

    /// ObtÃƒÆ’Ã‚Â©m a fila de iniciativa ordenada com estados de turno.
    async fn get_initiative_queue(
        &self,
        battle_id: &str,
    ) -> Result<Vec<InitiativeQueueEntry>, AppError> {
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        // Ordena por iniciativa (decrescente por padrÃƒÆ’Ã‚Â£o).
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

    /// Aplica delta de saÃƒÆ’Ã‚Âºde/vitalidade a um ou mais combatentes.
    async fn apply_combatant_health_delta(
        &self,
        input: ApplyCombatantHealthDeltaCommand,
    ) -> Result<ApplyCombatantHealthDeltaResponse, AppError> {
        let battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        // ObtÃƒÆ’Ã‚Â©m o tipo de sistema da campanha.
        let campaign_row = sqlx::query(
            "SELECT system_type FROM campaigns WHERE id = ?1",
        )
        .bind(&battle.campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        let system_type = campaign_row
            .and_then(|r| r.get::<Option<String>, _>("system_type"))
            .unwrap_or_else(|| "ADD_2E".to_string());

        let mutation_type = HealthMutationType::from_str(&input.payload.mutation_type)
            .unwrap_or(HealthMutationType::Damage);
        let damage_type = input
            .payload
            .damage_type
            .as_deref()
            .and_then(DamageType::from_str);

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let now = Utc::now().to_rfc3339();
        let mut results = Vec::new();

        for combatant_id in &input.payload.combatant_ids {
            let combatant_idx = combatants
                .iter()
                .position(|c| c.id == *combatant_id)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "combatente nÃƒÆ’Ã‚Â£o encontrado na batalha: {}",
                        combatant_id
                    ))
                })?;

            let c = &mut combatants[combatant_idx];
            let old_hp = c.hp;
            let old_max_hp = c.max_hp;
            let old_temp = c.hp_temp;

            // Aplica mutaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o com base no sistema de regras.
            match system_type.as_str() {
                "ADD_2E" => {
                    Self::apply_add2e_health_delta(
                        c,
                        &mutation_type,
                        damage_type,
                        input.payload.amount,
                        input.payload.is_critical,
                    )?;
                }
                "HUNTERS_HUNTED" => {
                    Self::apply_hunters_hunted_health_delta(
                        c,
                        &mutation_type,
                        damage_type,
                        input.payload.amount,
                    )?;
                }
                "AVATAR_LEGENDS" => {
                    Self::apply_avatar_legends_health_delta(
                        c,
                        &mutation_type,
                        input.payload.amount,
                    )?;
                }
                _ => {
                    // Default: modificaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o simples de PV.
                    let delta = if mutation_type == HealthMutationType::Heal {
                        input.payload.amount
                    } else {
                        -input.payload.amount
                    };
                    c.hp = (c.hp + delta).clamp(0, c.max_hp);
                    if c.hp <= 0 {
                        c.is_alive = false;
                        c.turn_action_state =
                            TurnActionState::Defeated.as_str().to_string();
                    }
                }
            }

            c.updated_at = now.clone();

            results.push(HealthMutationResultDto {
                combatant_id: c.id.clone(),
                old_hp,
                new_hp: c.hp,
                hp_temp: c.hp_temp,
                old_max_hp,
                new_max_hp: c.max_hp,
                wound_track_change: None,
                fatigue_change: None,
                conditions_changed: None,
                is_defeated: !c.is_alive,
                is_critical_state: c.hp <= 0,
            });
        }

        // Serializa combatentes atualizados.
        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(ApplyCombatantHealthDeltaResponse { results })
    }
}

impl SqliteCombatRepository {
    async fn find_active_by_id(&self, battle_id: &str) -> Result<Option<Battle>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, name, status, current_round, current_turn_index, grid_map_id,\n             combatants_json, active_effects_json, door_states_json, combat_log_json,\n             initiative_mode, round_started_at,\n             created_at, updated_at\n             FROM battles\n             WHERE id = ?1 AND status = 'ACTIVE'",
        )
        .bind(battle_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_battle(&r)))
    }

    async fn find_combatant_by_id(&self, combatant_id: &str) -> Result<Option<Combatant>, AppError> {
        let row = sqlx::query(
            "SELECT id, battle_id, name, faction, grid_x, grid_y, width_cells, height_cells,\n             token_path, hp, hp_temp, max_hp, ac, initiative, initiative_bonus,\n             initiative_roll_value, conditions_json, sheet_id, turn_action_state,\n             is_alive, created_at, updated_at\n             FROM combatants\n             WHERE id = ?1",
        )
        .bind(combatant_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_combatant(&r)))
    }

    async fn get_combatants_json(&self, battle_id: &str) -> Result<String, AppError> {
        let row = sqlx::query(
            "SELECT combatants_json FROM battles WHERE id = ?1",
        )
        .bind(battle_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| r.get::<String, _>("combatants_json"))
            .unwrap_or_else(|| "[]".to_string()))
    }

    fn row_to_battle(&self, r: &sqlx::sqlite::SqliteRow) -> Battle {
        Battle {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            status: r.get::<String, _>("status"),
            current_round: r.get::<i32, _>("current_round"),
            current_turn_index: r.get::<i32, _>("current_turn_index"),
            grid_map_id: r.get::<Option<String>, _>("grid_map_id"),
            combatants_json: r.get::<String, _>("combatants_json"),
            active_effects_json: r.get::<String, _>("active_effects_json"),
            door_states_json: r.get::<String, _>("door_states_json"),
            combat_log_json: r.get::<String, _>("combat_log_json"),
            initiative_mode: r.get::<String, _>("initiative_mode"),
            round_started_at: r.get::<Option<String>, _>("round_started_at"),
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
            hp_temp: r.get::<i32, _>("hp_temp"),
            max_hp: r.get::<i32, _>("max_hp"),
            ac: r.get::<i32, _>("ac"),
            initiative: r.get::<i32, _>("initiative"),
            initiative_bonus: r.get::<i32, _>("initiative_bonus"),
            initiative_roll_value: r.get::<i32, _>("initiative_roll_value"),
            conditions_json: r.get::<String, _>("conditions_json"),
            turn_action_state: r.get::<String, _>("turn_action_state"),
            sheet_id: r.get::<Option<String>, _>("sheet_id"),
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

    /// Aplica delta de saÃƒÆ’Ã‚Âºde para ADD_2E (NumericPool: hp_temp + hp_current).
    fn apply_add2e_health_delta(
        c: &mut Combatant,
        mutation_type: &HealthMutationType,
        damage_type: Option<DamageType>,
        amount: i32,
        is_critical: bool,
    ) -> Result<(), AppError> {
        let multiplier = if is_critical { 2 } else { 1 };
        let effective_amount = amount * multiplier;

        match mutation_type {
            HealthMutationType::Damage | HealthMutationType::CriticalHit => {
                // Dano: consome hp_temp primeiro, depois hp_current.
                let mut remaining_damage = effective_amount;

                if c.hp_temp > 0 {
                    let temp_consumed = c.hp_temp.min(remaining_damage);
                    c.hp_temp -= temp_consumed;
                    remaining_damage -= temp_consumed;
                }

                if remaining_damage > 0 {
                    c.hp = (c.hp - remaining_damage).max(0);
                    if c.hp <= 0 {
                        c.is_alive = false;
                        c.turn_action_state =
                            TurnActionState::Defeated.as_str().to_string();
                    }
                }
            }
            HealthMutationType::Heal => {
                // Cura: restaura hp_current atÃƒÆ’Ã‚Â© hp_max.
                c.hp = (c.hp + effective_amount).min(c.max_hp);
                c.is_alive = true;
                c.turn_action_state = TurnActionState::Normal.as_str().to_string();
            }
            HealthMutationType::TempHp => {
                // PV temporÃƒÆ’Ã‚Â¡rios: adiciona ao pool temporÃƒÆ’Ã‚Â¡rio.
                c.hp_temp = (c.hp_temp + effective_amount).min(c.max_hp);
            }
        }
        Ok(())
    }

    /// Aplica delta de saÃƒÆ’Ã‚Âºde para HUNTERS_HUNTED (WoundTrack: 7 nÃƒÆ’Ã‚Â­veis).
    fn apply_hunters_hunted_health_delta(
        c: &mut Combatant,
        mutation_type: &HealthMutationType,
        damage_type: Option<DamageType>,
        amount: i32,
    ) -> Result<(), AppError> {
        // Wound track: 7 nÃƒÆ’Ã‚Â­veis (bruised=0, hurt=-1, wounded=-1, gravely_wounded=-2,
        // maimed=-2, crippled=-5, incapacitated=null).
        // Usa hp como proxy: hp 7 = nÃƒÆ’Ã‚Â­vel 0, hp 0 = nÃƒÆ’Ã‚Â­vel 6 (incapacitado).
        let mut wound_level = (7 - c.hp).clamp(0, 6);

        match mutation_type {
            HealthMutationType::Damage | HealthMutationType::CriticalHit => {
                let multiplier = if c.turn_action_state == TurnActionState::Normal.as_str() && c.hp > 0 {
                    // NÃƒÆ’Ã‚Â£o ÃƒÆ’Ã‚Â© crÃƒÆ’Ã‚Â­tico apenas por ser normal... verificar is_critical separadamente.
                    // O parÃƒÆ’Ã‚Â¢metro is_critical nÃƒÆ’Ã‚Â£o estÃƒÆ’Ã‚Â¡ disponÃƒÆ’Ã‚Â­vel aqui, usar damage_type.
                    1
                } else {
                    1
                };
                let _ = multiplier; // dano crÃƒÆ’Ã‚Â­tico jÃƒÆ’Ã‚Â¡ ÃƒÆ’Ã‚Â© refletido no amount passado pelo caller.

                let damage_levels = amount;
                // Dano agravado conta como 2 nÃƒÆ’Ã‚Â­veis por ponto.
                let effective_levels = match damage_type {
                    Some(DamageType::Aggravated) => damage_levels * 2,
                    _ => damage_levels,
                };

                wound_level = (wound_level + effective_levels).min(6);

                if wound_level >= 6 {
                    c.is_alive = false;
                    c.turn_action_state = TurnActionState::Defeated.as_str().to_string();
                }
            }
            HealthMutationType::Heal => {
                wound_level = (wound_level - amount).max(0);
                c.is_alive = true;
                c.turn_action_state = TurnActionState::Normal.as_str().to_string();
            }
            _ => {}
        }

        c.hp = (7 - wound_level).max(0);
        Ok(())
    }

    /// Aplica delta de saÃƒÆ’Ã‚Âºde para AVATAR_LEGENDS (Fatigue & Conditions).
    fn apply_avatar_legends_health_delta(
        c: &mut Combatant,
        mutation_type: &HealthMutationType,
        amount: i32,
    ) -> Result<(), AppError> {
        // Fadiga: 0-5 caixas. Se exceder 5, marca condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o emocional.
        let conditions: Vec<String> = serde_json::from_str(&c.conditions_json).unwrap_or_default();
        let current_fatigue = conditions
            .iter()
            .find(|cond| cond.starts_with("fatigue:"))
            .and_then(|cond| cond.split(':').nth(1))
            .and_then(|v| v.parse::<i32>().ok())
            .unwrap_or(0);

        let mut new_fatigue = match mutation_type {
            HealthMutationType::Damage | HealthMutationType::CriticalHit => {
                (current_fatigue + amount).min(5)
            }
            HealthMutationType::Heal => (current_fatigue - amount).max(0),
            _ => current_fatigue,
        };

        let mut conditions_changed: Vec<String> = Vec::new();

        if new_fatigue >= 5 {
            // Marca uma condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o emocional nÃƒÆ’Ã‚Â£o presente ainda.
            let emotional_conditions = ["afraid", "angry", "guilty", "insecure", "spooked"];
            for cond in &emotional_conditions {
                if !conditions.iter().any(|c| c == *cond) {
                    conditions_changed.push(cond.to_string());
                    break;
                }
            }
        }

        // Atualiza conditions_json.
        let mut new_conditions: Vec<String> = conditions
            .into_iter()
            .filter(|c| !c.starts_with("fatigue:"))
            .collect();
        new_conditions.push(format!("fatigue:{}", new_fatigue));
        for cond in &conditions_changed {
            new_conditions.push(cond.to_string());
        }

        c.conditions_json = serde_json::to_string(&new_conditions).unwrap_or_default();
        c.hp = (7 - new_fatigue).max(0);

        if new_fatigue >= 5 {
            c.is_alive = false;
            c.turn_action_state = TurnActionState::Defeated.as_str().to_string();
        }

        Ok(())
    }

    /// Aplica uma ou mais condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes a combatentes da batalha.
    async fn apply_condition_to_combatants(
        &self,
        input: ApplyConditionToCombatantsCommand,
    ) -> Result<ApplyConditionToCombatantsResponse, AppError> {
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&self.get_combatants_json(&input.battle_id).await?).unwrap_or_default();

        let now = Utc::now().to_rfc3339();
        let mut results = Vec::new();

        for target in &input.targets {
            let combatant_idx = combatants
                .iter()
                .position(|c| c.id == target.combatant_id)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "combatente nÃƒÆ’Ã‚Â£o encontrado na batalha: {}",
                        target.combatant_id
                    ))
                })?;

            let condition_id = Uuid::now_v7().to_string();
            let condition = crate::domain::combat::ActiveCondition {
                id: condition_id.clone(),
                combatant_id: target.combatant_id.clone(),
                name: target.condition_payload.name.clone(),
                icon_name: target.condition_payload.icon_name.clone(),
                color_hex: target.condition_payload.color_hex.clone(),
                category: target.condition_payload.category.clone(),
                description: target.condition_payload.description.clone(),
                mechanical_effect_summary: target.condition_payload.mechanical_effect_summary.clone(),
                duration_type: target.condition_payload.duration_type.clone(),
                remaining_duration: target.condition_payload.duration_value,
                tick_timing: target.condition_payload.tick_timing.clone(),
                source_combatant_id: target.condition_payload.source_combatant_id.clone(),
                recurring_trigger: target.condition_payload.recurring_trigger.clone(),
                created_at: now.clone(),
                updated_at: now.clone(),
            };

            {
                let mut conditions = combatants[combatant_idx].conditions();
                conditions.push(condition.clone());
                combatants[combatant_idx].set_conditions(conditions);
            }

            results.push(ConditionApplicationResult {
                combatant_id: target.combatant_id.clone(),
                condition_id,
                success: true,
            });
        }

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(ApplyConditionToCombatantsResponse { results })
    }

    /// Atualiza a duraÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de uma condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o em um combatente.
    async fn update_combatant_condition(
        &self,
        input: UpdateCombatantConditionCommand,
    ) -> Result<UpdateCombatantConditionResponse, AppError> {
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&self.get_combatants_json(&input.battle_id).await?).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado na batalha: {}",
                    input.combatant_id
                ))
            })?;

        let condition_idx = {
            let conditions = combatants[combatant_idx].conditions();
            conditions
                .iter()
                .position(|c| c.id == input.condition_id)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o nÃƒÆ’Ã‚Â£o encontrada no combatente: {}",
                        input.condition_id
                    ))
                })?
        };

        {
            let mut conditions = combatants[combatant_idx].conditions();
            conditions[condition_idx].remaining_duration = input.new_duration;
            conditions[condition_idx].updated_at = Utc::now().to_rfc3339();
            combatants[combatant_idx].set_conditions(conditions);
        }

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&Utc::now().to_rfc3339())
        .execute(&self.pool.inner)
        .await?;

        Ok(UpdateCombatantConditionResponse {
            condition_id: input.condition_id,
            success: true,
        })
    }

    /// Remove uma condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de um combatente.
    async fn remove_combatant_condition(
        &self,
        input: RemoveCombatantConditionCommand,
    ) -> Result<RemoveCombatantConditionResponse, AppError> {
        let _battle = self
            .find_active_by_id(&input.battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", input.battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&self.get_combatants_json(&input.battle_id).await?).unwrap_or_default();

        let combatant_idx = combatants
            .iter()
            .position(|c| c.id == input.combatant_id)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "combatente nÃƒÆ’Ã‚Â£o encontrado na batalha: {}",
                    input.combatant_id
                ))
            })?;

        let condition_idx = {
            let conditions = combatants[combatant_idx].conditions();
            conditions
                .iter()
                .position(|c| c.id == input.condition_id)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o nÃƒÆ’Ã‚Â£o encontrada no combatente: {}",
                        input.condition_id
                    ))
                })?
        };

        {
            let mut conditions = combatants[combatant_idx].conditions();
            conditions.remove(condition_idx);
            combatants[combatant_idx].set_conditions(conditions);
        }
        combatants[combatant_idx].updated_at = Utc::now().to_rfc3339();

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(&input.battle_id)
        .bind(&combatants_json)
        .bind(&Utc::now().to_rfc3339())
        .execute(&self.pool.inner)
        .await?;

        Ok(RemoveCombatantConditionResponse {
            condition_id: input.condition_id,
            success: true,
        })
    }

    /// Processa ticks de condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes no inÃƒÆ’Ã‚Â­cio/fim de turno.
    /// Chamado durante advance_combat_turn/previous_combat_turn.
    async fn process_condition_ticks(
        &self,
        battle_id: &str,
    ) -> Result<TurnTransitionResult, AppError> {
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nÃƒÆ’Ã‚Â£o encontrada: {}", battle_id))
            })?;

        let mut combatants: Vec<Combatant> =
            serde_json::from_str(&battle.combatants_json).unwrap_or_default();

        let mut expired_conditions = Vec::new();
        let mut triggered_effects = Vec::new();

        let now = Utc::now().to_rfc3339();

        for combatant in combatants.iter_mut() {
            let mut conditions_to_remove = Vec::new();

            let mut conditions = combatant.conditions();
            for condition in conditions.iter_mut() {
                match condition.duration_type {
                    ConditionDurationType::Infinite => {}
                    ConditionDurationType::Rounds => {
                        // Decrementa a cada transiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de turno (rodada completa)
                        if let Some(ref mut remaining) = condition.remaining_duration {
                            if *remaining > 0 {
                                *remaining -= 1;
                                if *remaining == 0 {
                                    conditions_to_remove.push(condition.id.clone());
                                    expired_conditions.push(ExpiredConditionAlert {
                                        combatant_id: combatant.id.clone(),
                                        condition_id: condition.id.clone(),
                                        condition_name: condition.name.clone(),
                                    });
                                }
                            }
                        }
                    }
                    ConditionDurationType::Turns => {
                        // Decrementa a cada turno deste combatente
                        if let Some(ref mut remaining) = condition.remaining_duration {
                            if *remaining > 0 {
                                *remaining -= 1;
                                if *remaining == 0 {
                                    conditions_to_remove.push(condition.id.clone());
                                    expired_conditions.push(ExpiredConditionAlert {
                                        combatant_id: combatant.id.clone(),
                                        condition_id: condition.id.clone(),
                                        condition_name: condition.name.clone(),
                                    });
                                }
                            }
                        }
                    }
                }

                // Verifica gatilhos recorrentes
                if let Some(ref trigger) = condition.recurring_trigger {
                    triggered_effects.push(RecurringEffectAlert {
                        combatant_id: combatant.id.clone(),
                        condition_id: condition.id.clone(),
                        condition_name: condition.name.clone(),
                        trigger_description: trigger.clone(),
                    });
                }
            }
            combatant.set_conditions(conditions);

            // Remove condiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes expiradas
            let combatant_idx = combatants.iter().position(|c| c.id == combatant.id).unwrap();
            let mut conditions = combatants[combatant_idx].conditions();
            conditions.retain(|c| !conditions_to_remove.contains(&c.id));
            combatants[combatant_idx].set_conditions(conditions);
        }

        let combatants_json = serde_json::to_string(&combatants).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar combatentes: {e}"))
        })?;

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, updated_at = ?3\n               WHERE id = ?1",
        )
        .bind(battle_id)
        .bind(&combatants_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(TurnTransitionResult {
            current_turn_index: battle.current_turn_index,
            current_round: battle.current_round,
            active_combatant_id: None,
            expired_conditions,
            triggered_effects,
        })
    }

    /// Captura um snapshot do estado atual da batalha para a pilha de histÃ³rico.
    async fn capture_battle_snapshot(
        &self,
        battle_id: &str,
        action_label: String,
    ) -> Result<(), AppError> {
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nao encontrada: {}", battle_id))
            })?;

        let snapshot = BattleHistorySnapshot {
            battle_id: battle_id.to_string(),
            combatants_json: battle.combatants_json.clone(),
            current_round: battle.current_round,
            current_turn_index: battle.current_turn_index,
            board_props_json: None,
            fog_of_war_json: None,
            captured_at: Utc::now().to_rfc3339(),
            action_label: action_label.clone(),
        };

        let entry = HistoryEntry {
            snapshot,
            action_label,
            undone: false,
        };

        let mut stack = get_history_stack(battle_id);
        stack.push(entry);
        set_history_stack(battle_id, stack);

        Ok(())
    }

    /// Desfaz a Ãºltima aÃ§Ã£o registrada na pilha de histÃ³rico.
    async fn undo_last_battle_action(
        &self,
        input: UndoLastBattleActionCommand,
    ) -> Result<UndoLastBattleActionResponse, AppError> {
        let battle_id = &input.battle_id;
        let mut stack = get_history_stack(battle_id);

        let entry = match stack.pop_undo() {
            Some(e) => e,
            None => {
                return Ok(UndoLastBattleActionResponse {
                    state: None,
                    can_undo: false,
                    can_redo: stack.can_redo(),
                    undone_action_label: None,
                });
            }
        };

        stack.push_redo(entry.clone());

        let snapshot = entry.snapshot;
        let now = Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, current_round = ?3,\n                   current_turn_index = ?4, updated_at = ?5\n               WHERE id = ?1",
        )
        .bind(battle_id)
        .bind(&snapshot.combatants_json)
        .bind(snapshot.current_round)
        .bind(snapshot.current_turn_index)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        set_history_stack(battle_id, stack);

        Ok(UndoLastBattleActionResponse {
            state: Some(snapshot.combatants_json),
            can_undo: stack.can_undo(),
            can_redo: stack.can_redo(),
            undone_action_label: Some(entry.action_label),
        })
    }

    /// Refaz a Ãºltima aÃ§Ã£o desfeita.
    async fn redo_battle_action(
        &self,
        input: RedoBattleActionCommand,
    ) -> Result<RedoBattleActionResponse, AppError> {
        let battle_id = &input.battle_id;
        let mut stack = get_history_stack(battle_id);

        let entry = match stack.pop_redo() {
            Some(e) => e,
            None => {
                return Ok(RedoBattleActionResponse {
                    state: None,
                    can_undo: stack.can_undo(),
                    can_redo: false,
                    redone_action_label: None,
                });
            }
        };

        stack.push_undo(entry.clone());

        let snapshot = entry.snapshot;
        let now = Utc::now().to_rfc3339();

        sqlx::query(
            "UPDATE battles\n               SET combatants_json = ?2, current_round = ?3,\n                   current_turn_index = ?4, updated_at = ?5\n               WHERE id = ?1",
        )
        .bind(battle_id)
        .bind(&snapshot.combatants_json)
        .bind(snapshot.current_round)
        .bind(snapshot.current_turn_index)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        set_history_stack(battle_id, stack);

        Ok(RedoBattleActionResponse {
            state: Some(snapshot.combatants_json),
            can_undo: stack.can_undo(),
            can_redo: stack.can_redo(),
            redone_action_label: Some(entry.action_label),
        })
    }

    /// ObtÃ©m o log cronolÃ³gico de combate de uma batalha.
    async fn get_combat_log(
        &self,
        battle_id: &str,
    ) -> Result<Vec<CombatLogEntryDto>, AppError> {
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nao encontrada: {}", battle_id))
            })?;

        let entries: Vec<CombatLogEntryDto> =
            serde_json::from_str(&battle.combat_log_json).unwrap_or_default();

        Ok(entries)
    }

    /// Adiciona uma nota personalizada ao log de combate.
    async fn append_custom_log_note(
        &self,
        input: AppendCustomLogNoteCommand,
    ) -> Result<AppendCustomLogNoteResponse, AppError> {
        let battle_id = &input.battle_id;
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nao encontrada: {}", battle_id))
            })?;

        let mut entries: Vec<CombatLogEntryDto> =
            serde_json::from_str(&battle.combat_log_json).unwrap_or_default();

        let entry_id = Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();

        let turn_owner_name = "Mestre".to_string();

        let entry = CombatLogEntryDto {
            id: entry_id.clone(),
            timestamp: now.clone(),
            round: battle.current_round,
            turn_owner_name,
            event_type: "CUSTOM_NOTE".to_string(),
            summary_text: input.message.clone(),
            actor_name: "Mestre".to_string(),
            target_names: vec![],
            details_json: serde_json::json!({ "message": input.message }).to_string(),
            is_secret_gm_only: input.is_secret_gm_only,
        };

        entries.push(entry.clone());

        let combat_log_json = serde_json::to_string(&entries).map_err(|e| {
            AppError::Infrastructure(format!("falha ao serializar log de combate: {e}"))
        })?;

        let now2 = Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE battles SET combat_log_json = ?2, updated_at = ?3 WHERE id = ?1",
        )
        .bind(battle_id)
        .bind(&combat_log_json)
        .bind(&now2)
        .execute(&self.pool.inner)
        .await?;

        Ok(AppendCustomLogNoteResponse {
            entry_id,
            success: true,
        })
    }

    /// Exporta o log de combate em formato Markdown.
    async fn export_combat_log_markdown(
        &self,
        input: ExportCombatLogMarkdownCommand,
    ) -> Result<ExportCombatLogMarkdownResponse, AppError> {
        let battle_id = &input.battle_id;
        let battle = self
            .find_active_by_id(battle_id)
            .await?
            .ok_or_else(|| {
                AppError::NotFound(format!("batalha nao encontrada: {}", battle_id))
            })?;

        let entries: Vec<CombatLogEntryDto> =
            serde_json::from_str(&battle.combat_log_json).unwrap_or_default();

        let mut markdown = String::new();
        markdown.push_str(&format!("# Log de Combate - {}", battle.name));
        markdown.push_str("\n\n");
        markdown.push_str(&format!("Campanha: {}  ", battle.campaign_id));
        markdown.push_str("\n");
        markdown.push_str(&format!("Gerado em: {}  ", Utc::now().to_rfc3339()));
        markdown.push_str("\n\n");

        let mut current_round: Option<i32> = None;
        for entry in &entries {
            if current_round != Some(entry.round) {
                current_round = Some(entry.round);
                markdown.push_str(&format!("--- RODADA {} ---", entry.round));
                markdown.push_str("\n\n");
            }

            let secret_marker = if entry.is_secret_gm_only {
                " (SECRETO - GM apenas)"
            } else {
                ""
            };
            markdown.push_str(&format!(
                "- **{}** {}{}",
                entry.timestamp, entry.event_type, secret_marker
            ));
            markdown.push_str("\n");
            markdown.push_str(&format!(
                "  - **{}**: {}",
                entry.actor_name, entry.summary_text
            ));
            markdown.push_str("\n");
            if !entry.target_names.is_empty() {
                markdown.push_str(&format!(
                    "  - Alvos: {}",
                    entry.target_names.join(", ")
                ));
                markdown.push_str("\n");
            }
            markdown.push_str(&format!("  - Rodada: {}", entry.round));
            markdown.push_str("\n\n");
        }

        markdown.push_str(&format!(
            "\n---\nTotal de entradas: {}",
            entries.len()
        ));
        markdown.push_str("\n");

        Ok(ExportCombatLogMarkdownResponse {
            markdown,
            entry_count: entries.len(),
        })
    }

    /// Retorna o status de Undo/Redo para uma batalha.
    async fn get_undo_redo_status(
        &self,
        battle_id: &str,
    ) -> Result<UndoRedoStatus, AppError> {
        let stack = get_history_stack(battle_id);

        Ok(UndoRedoStatus {
            can_undo: stack.can_undo(),
            can_redo: stack.can_redo(),
            pending_undo_label: stack.pending_undo_label(),
            pending_redo_label: stack.pending_redo_label(),
            history_size: stack.history_size(),
        })
    }
}