// ============================================================================
// DungeonMaster — Repositório SQLite de NPCs (Passo 21/50)
// Implementação SQLx do NpcRepository com hidratação de perfil completo,
// vínculo bidirecional com Lugares e roteiro Q&A de diálogos.
// ============================================================================

use crate::domain::npc::repository::NpcRepository;
use crate::domain::npc::{
    Add2eStatBlock, AvatarLegendsStatBlock, CreateNpcInput, DialogueQaEntry, GetNpcStatBlockTemplateCommand,
    GetNpcStatBlockTemplateResponse, HuntersHuntedStatBlock, LinkedNpcQuest, Npc, NpcDetails,
    NpcDisposition, NpcError, NpcHomeLocation, NpcImportanceCategory, NpcStatBlockTemplate,
    NpcStatus, NpcSummary, SpawnNpcIntoActiveBattleCommand, SpawnNpcIntoActiveBattleResponse,
    UpdateNpcInput,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteNpcRepository {
    pool: DatabasePool,
}

impl SqliteNpcRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl NpcRepository for SqliteNpcRepository {
    async fn create(&self, input: CreateNpcInput) -> Result<Npc, AppError> {
        if input.name.trim().is_empty() {
            return Err(AppError::Domain("O nome do NPC não pode ser vazio.".to_string()));
        }

        let id = uuid::Uuid::now_v7().to_string();
        let now = Utc::now().to_rfc3339();
        let disposition = input.disposition.unwrap_or(NpcDisposition::Desconhecido);
        let status = input.status.unwrap_or(NpcStatus::Vivo);
        let dialogue_qa_json = input
            .dialogue_qa_json
            .unwrap_or_else(|| "[]".to_string());
        let system_data_json = input
            .system_data_json
            .unwrap_or_else(|| "{}".to_string());

        // Insere a ficha de personagem (is_npc = 1).
        sqlx::query(
            r#"INSERT INTO character_sheets (
                id, campaign_id, name, player_name, is_npc, portrait_path,
                token_path, system_data_json, xp_log_json, gm_secret_notes,
                created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.name)
        .bind("") // player_name vazio para NPCs
        .bind(true) // is_npc
        .bind(input.portrait_path.as_deref())
        .bind(input.token_path.as_deref())
        .bind(&system_data_json)
        .bind("[]") // xp_log_json vazio para NPCs
        .bind(input.gm_secret_notes.as_deref())
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        // Insere os metadados do NPC.
        sqlx::query(
            r#"INSERT INTO npcs_metadata (
                sheet_id, home_location_id, role_or_title, faction,
                voice_and_mannerisms, appearance_summary,
                personality_traits, motivations, status,
                dialogue_qa_json, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)"#,
        )
        .bind(&id)
        .bind(input.home_location_id.as_deref())
        .bind(input.role_or_title.as_deref())
        .bind(input.faction.as_deref())
        .bind(input.voice_and_mannerisms.as_deref())
        .bind(input.appearance_summary.as_deref())
        .bind(input.personality_traits.as_deref())
        .bind(input.motivations.as_deref())
        .bind(status.as_str())
        .bind(&dialogue_qa_json)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Npc {
            id,
            campaign_id: input.campaign_id,
            name: input.name,
            role_or_title: input.role_or_title,
            faction: input.faction,
            disposition,
            status,
            portrait_path: input.portrait_path,
            token_path: input.token_path,
            home_location_id: input.home_location_id,
            voice_and_mannerisms: input.voice_and_mannerisms,
            appearance_summary: input.appearance_summary,
            personality_traits: input.personality_traits,
            motivations: input.motivations,
            dialogue_qa_json,
            system_data_json,
            gm_secret_notes: input.gm_secret_notes,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<Npc>, AppError> {
        let row = sqlx::query(
            "SELECT cs.id, cs.campaign_id, cs.name, cs.player_name, cs.is_npc,\n             cs.portrait_path, cs.token_path, cs.system_data_json, cs.xp_log_json,\n             cs.gm_secret_notes, cs.created_at, cs.updated_at,\n             nm.home_location_id, nm.role_or_title, nm.faction,\n             nm.voice_and_mannerisms, nm.appearance_summary,\n             nm.personality_traits, nm.motivations, nm.status,\n             nm.dialogue_qa_json\n             FROM character_sheets cs\n             JOIN npcs_metadata nm ON nm.sheet_id = cs.id\n             WHERE cs.id = ?1 AND cs.is_npc = 1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_npc(&r)))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<NpcSummary>, AppError> {
        let rows = sqlx::query(
            "SELECT cs.id, cs.campaign_id, cs.name, cs.portrait_path, cs.token_path,\n             cs.created_at, cs.updated_at,\n             nm.home_location_id, nm.role_or_title, nm.faction,\n             nm.disposition, nm.status, nm.dialogue_qa_json\n             FROM character_sheets cs\n             JOIN npcs_metadata nm ON nm.sheet_id = cs.id\n             WHERE cs.campaign_id = ?1 AND cs.is_npc = 1\n             ORDER BY cs.name ASC",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let mut summaries = Vec::new();
        for r in &rows {
            let disposition: String = r.try_get("disposition").unwrap_or_else(|_| "UNKNOWN".to_string());
            let status: String = r.try_get("status").unwrap_or_else(|_| "alive".to_string());
            let dialogue_qa_json: String = r.try_get("dialogue_qa_json").unwrap_or_else(|_| "[]".to_string());
            let dialogue_qa_count: u32 = serde_json::from_str(&dialogue_qa_json)
                .unwrap_or_default()
                .len() as u32;

            summaries.push(NpcSummary {
                id: r.get::<String, _>("id"),
                campaign_id: r.get::<String, _>("campaign_id"),
                name: r.get::<String, _>("name"),
                role_or_title: r.try_get::<Option<String>, _>("role_or_title").ok().flatten(),
                faction: r.try_get::<Option<String>, _>("faction").ok().flatten(),
                disposition: NpcDisposition::from_str(&disposition).unwrap_or(NpcDisposition::Desconhecido),
                status: NpcStatus::from_str(&status).unwrap_or(NpcStatus::Vivo),
                portrait_path: r.try_get::<Option<String>, _>("portrait_path").ok().flatten(),
                token_path: r.try_get::<Option<String>, _>("token_path").ok().flatten(),
                home_location_id: r.try_get::<Option<String>, _>("home_location_id").ok().flatten(),
                home_location_name: None, // preenchido pelo caso de uso se necessário
                dialogue_qa_count,
                updated_at: r.get::<String, _>("updated_at"),
            });
        }

        Ok(summaries)
    }

    async fn update(
        &self,
        id: &str,
        input: UpdateNpcInput,
    ) -> Result<Npc, AppError> {
        let existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("NPC não encontrado: {id}")))?;

        let now = Utc::now().to_rfc3339();

        // Atualiza character_sheets.
        let name = input.name.unwrap_or(existing.name);
        let portrait_path = match input.portrait_path {
            Some(v) => v,
            None => existing.portrait_path,
        };
        let token_path = match input.token_path {
            Some(v) => v,
            None => existing.token_path,
        };
        let system_data_json = input.system_data_json.unwrap_or(existing.system_data_json);
        let gm_secret_notes = input.gm_secret_notes.or(existing.gm_secret_notes);

        sqlx::query(
            r#"UPDATE character_sheets
               SET name = ?2, portrait_path = ?3, token_path = ?4,
                   system_data_json = ?5, gm_secret_notes = ?6,
                   updated_at = ?7
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&name)
        .bind(portrait_path.as_deref())
        .bind(token_path.as_deref())
        .bind(&system_data_json)
        .bind(gm_secret_notes.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        // Atualiza npcs_metadata.
        let role_or_title = match input.role_or_title {
            Some(v) => v,
            None => existing.role_or_title,
        };
        let faction = match input.faction {
            Some(v) => v,
            None => existing.faction,
        };
        let voice_and_mannerisms = match input.voice_and_mannerisms {
            Some(v) => v,
            None => existing.voice_and_mannerisms,
        };
        let appearance_summary = match input.appearance_summary {
            Some(v) => v,
            None => existing.appearance_summary,
        };
        let personality_traits = match input.personality_traits {
            Some(v) => v,
            None => existing.personality_traits,
        };
        let motivations = match input.motivations {
            Some(v) => v,
            None => existing.motivations,
        };
        let disposition = input.disposition.unwrap_or(existing.disposition);
        let status = input.status.unwrap_or(existing.status);
        let home_location_id = match input.home_location_id {
            Some(v) => v,
            None => existing.home_location_id,
        };
        let dialogue_qa_json = input.dialogue_qa_json.unwrap_or(existing.dialogue_qa_json);

        sqlx::query(
            r#"UPDATE npcs_metadata
               SET home_location_id = ?2, role_or_title = ?3, faction = ?4,
                   voice_and_mannerisms = ?5, appearance_summary = ?6,
                   personality_traits = ?7, motivations = ?8,
                   disposition = ?9, status = ?10,
                   dialogue_qa_json = ?11, updated_at = ?12
               WHERE sheet_id = ?1"#,
        )
        .bind(id)
        .bind(home_location_id.as_deref())
        .bind(role_or_title.as_deref())
        .bind(faction.as_deref())
        .bind(voice_and_mannerisms.as_deref())
        .bind(appearance_summary.as_deref())
        .bind(personality_traits.as_deref())
        .bind(motivations.as_deref())
        .bind(disposition.as_str())
        .bind(status.as_str())
        .bind(&dialogue_qa_json)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Npc {
            id: id.to_string(),
            campaign_id: existing.campaign_id,
            name,
            role_or_title,
            faction,
            disposition,
            status,
            portrait_path,
            token_path,
            home_location_id,
            voice_and_mannerisms,
            appearance_summary,
            personality_traits,
            motivations,
            dialogue_qa_json,
            system_data_json,
            gm_secret_notes,
            created_at: existing.created_at,
            updated_at: now,
        })
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        // A exclusão em cascata remove npcs_metadata (FK ON DELETE CASCADE)
        // e character_sheets (FK ON DELETE CASCADE).
        sqlx::query("DELETE FROM character_sheets WHERE id = ?1 AND is_npc = 1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;
        Ok(())
    }

    async fn find_details_by_id(
        &self,
        npc_id: &str,
    ) -> Result<Option<NpcDetails>, AppError> {
        let npc = self
            .find_by_id(npc_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("NPC não encontrado: {npc_id}")))?;

        // Home location (hidratação parcial do lugar).
        let home_location = if let Some(loc_id) = &npc.home_location_id {
            let loc_row = sqlx::query(
                "SELECT id, name, location_type FROM locations WHERE id = ?1",
            )
            .bind(loc_id)
            .fetch_optional(&self.pool.inner)
            .await?;

            loc_row.map(|r| NpcHomeLocation {
                id: r.get::<String, _>("id"),
                name: r.get::<String, _>("name"),
                location_type: r.get::<String, _>("location_type"),
            })
        } else {
            None
        };

        // Missões vinculadas (via linked_entities_json nas quests do tipo 'location'? Não, NPCs).
        // Vinculamos missões que tenham este NPC em linked_entities_json com entity_type = 'npc'.
        let linked_quests = self.fetch_linked_quests(npc_id).await?;

        // Dialogue Q&A já está em npc.dialogue_qa_json.
        let dialogue_qa: Vec<DialogueQaEntry> =
            serde_json::from_str(&npc.dialogue_qa_json).unwrap_or_default();

        Ok(Some(NpcDetails {
            npc,
            home_location,
            linked_quests,
            dialogue_qa,
        }))
    }
}

impl SqliteNpcRepository {
    /// Converte uma linha SQL em entidade Npc.
    fn row_to_npc(&self, r: &sqlx::sqlite::SqliteRow) -> Npc {
        let disposition: String = r.try_get("disposition").unwrap_or_else(|_| "UNKNOWN".to_string());
        let status: String = r.try_get("status").unwrap_or_else(|_| "alive".to_string());
        Npc {
            id: r.get::<String, _>("id"),
            campaign_id: r.get::<String, _>("campaign_id"),
            name: r.get::<String, _>("name"),
            role_or_title: r.try_get::<Option<String>, _>("role_or_title").ok().flatten(),
            faction: r.try_get::<Option<String>, _>("faction").ok().flatten(),
            disposition: NpcDisposition::from_str(&disposition).unwrap_or(NpcDisposition::Desconhecido),
            status: NpcStatus::from_str(&status).unwrap_or(NpcStatus::Vivo),
            portrait_path: r.try_get::<Option<String>, _>("portrait_path").ok().flatten(),
            token_path: r.try_get::<Option<String>, _>("token_path").ok().flatten(),
            home_location_id: r.try_get::<Option<String>, _>("home_location_id").ok().flatten(),
            voice_and_mannerisms: r.try_get::<Option<String>, _>("voice_and_mannerisms").ok().flatten(),
            appearance_summary: r.try_get::<Option<String>, _>("appearance_summary").ok().flatten(),
            personality_traits: r.try_get::<Option<String>, _>("personality_traits").ok().flatten(),
            motivations: r.try_get::<Option<String>, _>("motivations").ok().flatten(),
            dialogue_qa_json: r.try_get::<String, _>("dialogue_qa_json").unwrap_or_else(|_| "[]".to_string()),
            system_data_json: r.get::<String, _>("system_data_json"),
            gm_secret_notes: r.try_get::<Option<String>, _>("gm_secret_notes").ok().flatten(),
            created_at: r.get::<String, _>("created_at"),
            updated_at: r.get::<String, _>("updated_at"),
        }
    }

    /// Busca missões vinculadas a este NPC (via linked_entities_json nas quests).
    async fn fetch_linked_quests(&self, npc_id: &str) -> Result<Vec<LinkedNpcQuest>, AppError> {
        let rows = sqlx::query(
            "SELECT q.id, q.title, q.status FROM quests q\n             WHERE q.linked_entities_json LIKE ?1\n             ORDER BY q.title ASC",
        )
        .bind(format!("%\"{npc_id}\"%"))
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| LinkedNpcQuest {
                id: r.try_get("id").unwrap_or_default(),
                title: r.try_get("title").unwrap_or_default(),
                status: r.try_get("status").unwrap_or_default(),
            })
            .collect())
    }

    // ========================================================================
    // Stat Blocks Compactos (Passo 43/50)
    // ========================================================================

    async fn get_stat_block_template(
        &self,
        input: GetNpcStatBlockTemplateCommand,
    ) -> Result<GetNpcStatBlockTemplateResponse, AppError> {
        let npc = self
            .find_by_id(&input.npc_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("NPC não encontrado: {}", input.npc_id)))?;

        // Obtém o system_type da campanha (via character_sheets campaign_id).
        let campaign_row: Option<(String,)> = sqlx::query_as(
            "SELECT system_type FROM campaigns WHERE id = ?1",
        )
        .bind(&npc.campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;
        let system_type = campaign_row
            .map(|r| r.0)
            .unwrap_or_else(|| "ADD_2E".to_string());

        let system_data: serde_json::Value =
            serde_json::from_str(&npc.system_data_json).unwrap_or(serde_json::json!({}));

        let template = match system_type.as_str() {
            "ADD_2E" => {
                let ac = system_data.get("ac").and_then(|v| v.as_u64()).unwrap_or(10) as u8;
                let hit_dice = system_data
                    .get("hit_dice")
                    .and_then(|v| v.as_str())
                    .unwrap_or("1+0")
                    .to_string();
                let hp_max = system_data.get("hp_max").and_then(|v| v.as_u64()).unwrap_or(10) as u16;
                let hp_current = system_data
                    .get("hp_current")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(hp_max as u64) as u16;
                let thac0 = system_data.get("thac0").and_then(|v| v.as_u64()).unwrap_or(20) as u8;
                let no_of_attacks = system_data
                    .get("no_of_attacks")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(1) as u8;
                let damage_per_attack = system_data
                    .get("damage_per_attack")
                    .and_then(|v| v.as_str())
                    .unwrap_or("1d6")
                    .to_string();
                NpcStatBlockTemplate::Add2e(Add2eStatBlock {
                    ac,
                    hit_dice,
                    hp_max,
                    hp_current,
                    thac0,
                    no_of_attacks,
                    damage_per_attack,
                    special_attacks: system_data
                        .get("special_attacks")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    special_defenses: system_data
                        .get("special_defenses")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    magic_resistance: system_data
                        .get("magic_resistance")
                        .and_then(|v| v.as_u64())
                        .map(|v| v as u8),
                    size: system_data.get("size").and_then(|v| v.as_str()).map(|s| s.to_string()),
                    morale: system_data.get("morale").and_then(|v| v.as_u64()).map(|v| v as u8),
                    movement: system_data.get("movement").and_then(|v| v.as_str()).map(|s| s.to_string()),
                    xp_value: system_data.get("xp_value").and_then(|v| v.as_u64()).map(|v| v as u32),
                })
            }
            "HUNTERS_HUNTED" => {
                let physical_dots = system_data
                    .get("physical_dots")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(3) as u8;
                let social_dots = system_data
                    .get("social_dots")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(3) as u8;
                let mental_dots = system_data
                    .get("mental_dots")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(3) as u8;
                let vitality_boxes = system_data
                    .get("vitality_boxes")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(7) as u8;
                let willpower_permanent = system_data
                    .get("willpower_permanent")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(5) as u8;
                let willpower_temporary = system_data
                    .get("willpower_temporary")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(5) as u8;
                let true_faith = system_data
                    .get("true_faith")
                    .and_then(|v| v.as_u64())
                    .unwrap_or(0) as u8;
                NpcStatBlockTemplate::HuntersHunted(HuntersHuntedStatBlock {
                    physical_dots,
                    social_dots,
                    mental_dots,
                    vitality_boxes,
                    willpower_permanent,
                    willpower_temporary,
                    true_faith,
                    numina_levels: system_data
                        .get("numina_levels")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    combat_attacks: system_data
                        .get("combat_attacks")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    combat_defenses: system_data
                        .get("combat_defenses")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    frenzy_limit: system_data
                        .get("frenzy_limit")
                        .and_then(|v| v.as_u64())
                        .map(|v| v as u8),
                    rotschreck_limit: system_data
                        .get("rotschreck_limit")
                        .and_then(|v| v.as_u64())
                        .map(|v| v as u8),
                })
            }
            "AVATAR_LEGENDS" => {
                let importance_str = system_data
                    .get("importance")
                    .and_then(|v| v.as_str())
                    .unwrap_or("MENOR");
                let importance = match importance_str {
                    "IMPORTANTE" => NpcImportanceCategory::Importante,
                    "MESTRE" => NpcImportanceCategory::Mestre,
                    _ => NpcImportanceCategory::Menor,
                };
                let fatigue_boxes = importance.fatigue_boxes();
                let balance = importance.balance();
                let available_conditions: Vec<String> = system_data
                    .get("available_conditions")
                    .and_then(|v| v.as_array())
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|v| v.as_str().map(|s| s.to_string()))
                            .collect()
                    })
                    .unwrap_or_default();
                let combat_techniques: Vec<String> = system_data
                    .get("combat_techniques")
                    .and_then(|v| v.as_array())
                    .map(|arr| {
                        arr.iter()
                            .filter_map(|v| v.as_str().map(|s| s.to_string()))
                            .collect()
                    })
                    .unwrap_or_default();
                NpcStatBlockTemplate::AvatarLegends(AvatarLegendsStatBlock {
                    importance,
                    principle: system_data
                        .get("principle")
                        .and_then(|v| v.as_str())
                        .unwrap_or("Equilíbrio")
                        .to_string(),
                    balance,
                    fatigue_boxes,
                    available_conditions,
                    combat_techniques,
                })
            }
            _ => {
                return Err(AppError::Domain(format!(
                    "Sistema de regras não suportado para stat block: {system_type}"
                )));
            }
        };

        Ok(GetNpcStatBlockTemplateResponse {
            npc_id: input.npc_id,
            system_type,
            template,
        })
    }

    async fn spawn_npc_into_active_battle(
        &self,
        input: SpawnNpcIntoActiveBattleCommand,
    ) -> Result<SpawnNpcIntoActiveBattleResponse, AppError> {
        if input.quantity == 0 || input.quantity > 20 {
            return Err(AppError::Domain(
                "A quantidade deve estar entre 1 e 20.".to_string(),
            ));
        }

        let npc = self
            .find_by_id(&input.npc_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("NPC não encontrado: {}", input.npc_id)))?;

        // Encontra a batalha ativa da campanha.
        let battle_row: Option<(String,)> = sqlx::query_as(
            "SELECT id FROM battles WHERE campaign_id = ?1 AND status = 'ACTIVE' LIMIT 1",
        )
        .bind(&input.campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;
        let battle_id = battle_row
            .map(|r| r.0)
            .ok_or_else(|| AppError::Domain(NpcError::not_in_active_battle(&input.campaign_id).message))?;

        // Parseia o system_data_json para extrair dados de combate.
        let system_data: serde_json::Value =
            serde_json::from_str(&npc.system_data_json).unwrap_or(serde_json::json!({}));

        let campaign_row: Option<(String,)> = sqlx::query_as(
            "SELECT system_type FROM campaigns WHERE id = ?1",
        )
        .bind(&input.campaign_id)
        .fetch_optional(&self.pool.inner)
        .await?;
        let system_type = campaign_row
            .map(|r| r.0)
            .unwrap_or_else(|| "ADD_2E".to_string());

        let mut spawned_ids = Vec::new();
        let mut spawned_count: u32 = 0;
        let now = Utc::now().to_rfc3339();

        for i in 1..=input.quantity {
            let combatant_id = uuid::Uuid::now_v7().to_string();
            let name = if input.quantity > 1 {
                format!("{} #{}", npc.name, i)
            } else {
                npc.name.clone()
            };

            // Rolagem de PV para ADD_2E a partir dos Dados de Vida (ex: "3+2").
            let (hp, max_hp, ac) = match system_type.as_str() {
                "ADD_2E" => {
                    let hit_dice_str = system_data
                        .get("hit_dice")
                        .and_then(|v| v.as_str())
                        .unwrap_or("1+0");
                    let (hd_count, hd_bonus) = parse_hit_dice(hit_dice_str);
                    let hd_size = hit_die_size(hit_dice_str);
                    let mut rolled_hp = 0;
                    for _ in 0..hd_count {
                        rolled_hp += fastrand::u16(1..=hd_size);
                    }
                    let total_hp = rolled_hp.saturating_add(hd_bonus as u16);
                    let ac_val = system_data
                        .get("ac")
                        .and_then(|v| v.as_u64())
                        .unwrap_or(10) as i32;
                    (total_hp as i32, total_hp as i32, ac_val)
                }
                "HUNTERS_HUNTED" => {
                    let vitality_boxes = system_data
                        .get("vitality_boxes")
                        .and_then(|v| v.as_u64())
                        .unwrap_or(7) as i32;
                    let ac_val = 10; // CA base para caçadores
                    (vitality_boxes * 2, vitality_boxes * 2, ac_val) // PV aproximado
                }
                "AVATAR_LEGENDS" => {
                    let fatigue_boxes = system_data
                        .get("fatigue_boxes")
                        .and_then(|v| v.as_u64())
                        .unwrap_or(5) as i32;
                    let ac_val = 10;
                    (fatigue_boxes * 4, fatigue_boxes * 4, ac_val) // PV aproximado
                }
                _ => (10, 10, 10),
            };

            let initiative_bonus = system_data
                .get("initiative_bonus")
                .and_then(|v| v.as_i64())
                .unwrap_or(0) as i32;
            let initiative_roll = fastrand::i32(1..=20);
            let initiative = initiative_roll + initiative_bonus;

            let faction = if npc.disposition == NpcDisposition::Hostil {
                "ENEMY"
            } else {
                "NEUTRAL"
            };

            sqlx::query(
                r#"INSERT INTO combatants (
                    id, battle_id, name, faction, grid_x, grid_y,
                    width_cells, height_cells, token_path, hp, max_hp,
                    ac, initiative, conditions_json, is_alive, created_at, updated_at
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)"#,
            )
            .bind(&combatant_id)
            .bind(&battle_id)
            .bind(&name)
            .bind(faction)
            .bind(0i32)
            .bind(0i32)
            .bind(1i32)
            .bind(1i32)
            .bind(npc.token_path.as_deref())
            .bind(hp)
            .bind(max_hp)
            .bind(ac)
            .bind(initiative)
            .bind("[]")
            .bind(true)
            .bind(&now)
            .bind(&now)
            .execute(&self.pool.inner)
            .await?;

            spawned_ids.push(combatant_id);
            spawned_count += 1;
        }

        Ok(SpawnNpcIntoActiveBattleResponse {
            success: true,
            spawned_count,
            combatant_ids: spawned_ids,
            message: format!(
                "{} exemplar(es) de '{}' inserido(s) na batalha ativa.",
                spawned_count, npc.name
            ),
        })
    }
}

/// Extrai (contagem de dados, bônus) de uma string de Dados de Vida (ex: "3+2", "4", "6+1").
fn parse_hit_dice(hit_dice: &str) -> (u16, i32) {
    let parts: Vec<&str> = hit_dice.split('+').collect();
    let count: u16 = parts[0].parse().unwrap_or(1);
    let bonus: i32 = parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(0);
    (count, bonus)
}

/// Retorna o tamanho do dado com base na string de Dados de Vida (ex: "3+2" -> d8 para humanoide).
fn hit_die_size(hit_dice: &str) -> u16 {
    // Por padrão, monstros humanoides usam d8. Pode ser estendido para ler o tipo de dado.
    let lower = hit_dice.to_lowercase();
    if lower.contains("d4") {
        4
    } else if lower.contains("d6") {
        6
    } else if lower.contains("d10") {
        10
    } else if lower.contains("d12") {
        12
    } else {
        8 // padrão humanoide/monstro
    }
}
