// ============================================================================
// DungeonMaster — Repositório SQLite de Missões (Quests) (Passo 13/50)
// Implementação SQLx do QuestRepository com fractional indexing para ordenação.
// ============================================================================

use crate::domain::quest::repository::QuestRepository;
use crate::domain::quest::{
    CreateQuestInput, MoveReorderQuestInput, Quest, QuestDetailDto, QuestLinkedEntity,
    QuestOutcomeHistory, QuestStatus, QuestSummary, ResolveQuestOutcomeInput,
    UpdateQuestDetailsInput, UpdateQuestInput,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use sqlx::Row;

#[derive(Debug, Clone)]
pub struct SqliteQuestRepository {
    pool: DatabasePool,
}

impl SqliteQuestRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl QuestRepository for SqliteQuestRepository {
    async fn create(&self, input: CreateQuestInput) -> Result<Quest, AppError> {
        let id = uuid::Uuid::now_v7().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        // Validações de domínio
        if input.title.trim().is_empty() {
            return Err(AppError::Domain("O título da missão não pode ser vazio.".to_string()));
        }

        let status = input.status.unwrap_or(QuestStatus::Backlog);
        let priority = input.priority.unwrap_or(crate::domain::quest::QuestPriority::Medium);
        let difficulty = input.difficulty.unwrap_or(crate::domain::quest::QuestDifficulty::Moderate);

        // Calcula o sort_order no fim da coluna (status) da campanha.
        let sort_order = self.next_sort_order(&input.campaign_id, status.as_str()).await?;

        let objectives_json = "[]".to_string();
        let rewards_json = "{}".to_string();
        let linked_entities_json = "[]".to_string();

        sqlx::query(
            r#"INSERT INTO quests (
                id, campaign_id, title, status, priority, difficulty, description,
                objectives_json, objectives_completed, objectives_total,
                positive_consequences, negative_consequences, rewards_json,
                faction_or_patron, icon_name, sort_order, archived_at,
                outcome_notes, outcome_resolved_at, resolution_status,
                linked_entities_json, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(&input.title)
        .bind(status.as_str())
        .bind(priority.as_i32())
        .bind(difficulty.as_i32())
        .bind(input.description.as_deref())
        .bind(&objectives_json)
        .bind(0i32)
        .bind(0i32)
        .bind::<Option<String>>(None)
        .bind::<Option<String>>(None)
        .bind(&rewards_json)
        .bind(input.faction_or_patron.as_deref())
        .bind(input.icon_name.as_deref())
        .bind(sort_order)
        .bind::<Option<String>>(None)
        .bind::<Option<String>>(None)
        .bind::<Option<String>>(None)
        .bind::<Option<String>>(None)
        .bind(&linked_entities_json)
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Quest {
            id,
            campaign_id: input.campaign_id,
            title: input.title,
            status,
            priority,
            difficulty,
            description: input.description,
            objectives_json,
            objectives_completed: 0,
            objectives_total: 0,
            positive_consequences: None,
            negative_consequences: None,
            rewards_json,
            faction_or_patron: input.faction_or_patron,
            icon_name: input.icon_name,
            sort_order,
            archived_at: None,
            outcome_notes: None,
            outcome_resolved_at: None,
            resolution_status: None,
            linked_entities_json,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<Quest>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, title, status, priority, difficulty, description, objectives_json, objectives_completed, objectives_total, positive_consequences, negative_consequences, rewards_json, faction_or_patron, icon_name, sort_order, archived_at, created_at, updated_at FROM quests WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_quest(&r)))
    }

    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<QuestSummary>, AppError> {
        let rows = sqlx::query(
            r#"SELECT id, campaign_id, title, status, priority, difficulty, objectives_completed, objectives_total, faction_or_patron, icon_name, sort_order, updated_at
               FROM quests
               WHERE campaign_id = ?1
               ORDER BY sort_order ASC, updated_at DESC"#,
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| QuestSummary {
                id: r.get("id"),
                campaign_id: r.get("campaign_id"),
                title: r.get("title"),
                status: QuestStatus::from_str(&r.get::<String, _>("status")).unwrap_or(QuestStatus::Backlog),
                priority: crate::domain::quest::QuestPriority::from_i32(r.get::<Option<i32>, _>("priority").unwrap_or(1)).unwrap_or(crate::domain::quest::QuestPriority::Medium),
                difficulty: crate::domain::quest::QuestDifficulty::from_i32(r.get::<Option<i32>, _>("difficulty").unwrap_or(2)).unwrap_or(crate::domain::quest::QuestDifficulty::Moderate),
                objectives_completed: r.get::<Option<i32>, _>("objectives_completed").unwrap_or(0),
                objectives_total: r.get::<Option<i32>, _>("objectives_total").unwrap_or(0),
                faction_or_patron: r.get("faction_or_patron"),
                icon_name: r.get("icon_name"),
                sort_order: r.get::<Option<i32>, _>("sort_order").unwrap_or(0),
                updated_at: r.get("updated_at"),
            })
            .collect())
    }

    async fn update(&self, id: &str, input: UpdateQuestInput) -> Result<Quest, AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {id}")))?;

        let now = chrono::Utc::now().to_rfc3339();

        // Busca os valores atuais para aplicar COALESCE seletivo.
        let current = self.find_by_id(id).await?.ok_or_else(|| {
            AppError::NotFound(format!("missão não encontrada: {id}"))
        })?;

        let status = input.status.unwrap_or(current.status);
        let priority = input.priority.unwrap_or(current.priority);
        let difficulty = input.difficulty.unwrap_or(current.difficulty);
        let description = input.description.or(current.description);
        let objectives_json = input.objectives_json.unwrap_or(current.objectives_json);
        let objectives_completed = input.objectives_completed.unwrap_or(current.objectives_completed);
        let objectives_total = input.objectives_total.unwrap_or(current.objectives_total);
        let positive_consequences = input.positive_consequences.or(current.positive_consequences);
        let negative_consequences = input.negative_consequences.or(current.negative_consequences);
        let rewards_json = input.rewards_json.unwrap_or(current.rewards_json);
        let faction_or_patron = input.faction_or_patron.or(current.faction_or_patron);
        let icon_name = input.icon_name.or(current.icon_name);
        let sort_order = input.sort_order.unwrap_or(current.sort_order);

        // Define archived_at quando entra/sai de ARCHIVED.
        let archived_at = match (current.status, status) {
            (_, QuestStatus::Archived) if current.status != QuestStatus::Archived => {
                Some(now.clone())
            }
            (QuestStatus::Archived, _) if status != QuestStatus::Archived => None,
            _ => current.archived_at,
        };

        sqlx::query(
            r#"UPDATE quests
               SET title = ?2, status = ?3, priority = ?4, difficulty = ?5, description = ?6,
                   objectives_json = ?7, objectives_completed = ?8, objectives_total = ?9,
                   positive_consequences = ?10, negative_consequences = ?11, rewards_json = ?12,
                   faction_or_patron = ?13, icon_name = ?14, sort_order = ?15, archived_at = ?16, updated_at = ?17
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&current.title)
        .bind(status.as_str())
        .bind(priority.as_i32())
        .bind(difficulty.as_i32())
        .bind(description.as_deref())
        .bind(&objectives_json)
        .bind(objectives_completed)
        .bind(objectives_total)
        .bind(positive_consequences.as_deref())
        .bind(negative_consequences.as_deref())
        .bind(&rewards_json)
        .bind(faction_or_patron.as_deref())
        .bind(icon_name.as_deref())
        .bind(sort_order)
        .bind(archived_at.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {id}")))
    }

    async fn move_and_reorder(
        &self,
        input: MoveReorderQuestInput,
    ) -> Result<Quest, AppError> {
        let mut tx = self.pool.inner.begin().await?;

        // 1. Valida que a missão existe e pertence à campanha (busca o campaign_id).
        let current = sqlx::query(
            "SELECT id, campaign_id, status FROM quests WHERE id = ?1",
        )
        .bind(&input.id)
        .fetch_optional(&mut *tx)
        .await?
        .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {}", input.id)))?;

        let campaign_id: String = current.get("campaign_id");
        let target_status_str = input.target_status.as_str();
        let new_sort_order = input.new_sort_order.max(0);

        // 2. Busca todas as missões do target_status ordenadas por sort_order para rebalancear.
        let rows: Vec<(String, i32)> = sqlx::query_as(
            "SELECT id, sort_order FROM quests WHERE campaign_id = ?1 AND status = ?2 ORDER BY sort_order ASC, updated_at DESC",
        )
        .bind(&campaign_id)
        .bind(target_status_str)
        .fetch_all(&mut *tx)
        .await?;

        // 3. Calcula novos sort_orders com fractional indexing (espaçamento 10000).
        // Insere a missão movida na posição new_sort_order.
        let mut ordered_ids: Vec<String> = rows.into_iter().map(|(id, _)| id).collect();

        // Remove a própria missão da lista se já estiver no target_status (evita duplicata).
        ordered_ids.retain(|id| id != &input.id);

        // Insere na posição desejada (clampado ao tamanho da lista).
        let insert_pos = new_sort_order.max(0) as usize;
        ordered_ids.insert(insert_pos.min(ordered_ids.len()), input.id.clone());

        // Atribui sort_orders espaçados.
        for (idx, quest_id) in ordered_ids.iter().enumerate() {
            let new_order = (idx as i32) * 10000;
            sqlx::query(
                "UPDATE quests SET sort_order = ?1, updated_at = ?2 WHERE id = ?3",
            )
            .bind(new_order)
            .bind(chrono::Utc::now().to_rfc3339())
            .bind(quest_id)
            .execute(&mut *tx)
            .await?;
        }

        // 4. Atualiza o status da missão movida (se diferente) e o sort_order já foi definido acima.
        // Também define archived_at quando relevante.
        let now = chrono::Utc::now().to_rfc3339();
        let current_status: String = current.get("status");
        let new_status = QuestStatus::from_str(target_status_str)
            .unwrap_or(QuestStatus::Backlog);

        let archived_at = match (QuestStatus::from_str(&current_status).unwrap_or(QuestStatus::Backlog), new_status) {
            (_, QuestStatus::Archived) => Some(now.clone()),
            (QuestStatus::Archived, _) => None,
            _ => None,
        };

        if current_status != target_status_str {
            sqlx::query(
                "UPDATE quests SET status = ?1, archived_at = ?2, updated_at = ?3 WHERE id = ?4",
            )
            .bind(target_status_str)
            .bind(archived_at.as_deref())
            .bind(&now)
            .bind(&input.id)
            .execute(&mut *tx)
            .await?;
        }

        tx.commit().await?;

        // Retorna a missão atualizada.
        self.find_by_id(&input.id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {}", input.id)))
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM quests WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;

        Ok(())
    }

    async fn count_active(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM quests WHERE campaign_id = ?1 AND status = 'ACTIVE'",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn count_completed(&self, campaign_id: &str) -> Result<i64, AppError> {
        let row: (Option<i64>,) = sqlx::query_as(
            "SELECT COUNT(*) FROM quests WHERE campaign_id = ?1 AND status = 'COMPLETED'",
        )
        .bind(campaign_id)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(0))
    }

    async fn find_detail_by_id(
        &self,
        id: &str,
    ) -> Result<Option<QuestDetailDto>, AppError> {
        let quest = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {id}")))?;

        // Linked entities já estão armazenadas em linked_entities_json na quest.
        let linked_entities: Vec<QuestLinkedEntity> =
            serde_json::from_str(&quest.linked_entities_json).unwrap_or_default();

        // Histórico de desfechos.
        let history_rows = sqlx::query(
            r#"SELECT id, quest_id, campaign_id, resolution_status, outcome_notes,
               applied_consequences_summary, session_timestamp, created_at
               FROM quest_outcome_history
               WHERE quest_id = ?1
               ORDER BY created_at DESC"#,
        )
        .bind(id)
        .fetch_all(&self.pool.inner)
        .await?;

        let outcome_history: Vec<QuestOutcomeHistory> = history_rows
            .into_iter()
            .map(|r| QuestOutcomeHistory {
                id: r.get("id"),
                quest_id: r.get("quest_id"),
                campaign_id: r.get("campaign_id"),
                resolution_status: r.get("resolution_status"),
                outcome_notes: r.get("outcome_notes"),
                applied_consequences_summary: r.get("applied_consequences_summary"),
                session_timestamp: r.get("session_timestamp"),
                created_at: r.get("created_at"),
            })
            .collect();

        Ok(Some(QuestDetailDto {
            id: quest.id,
            campaign_id: quest.campaign_id,
            title: quest.title,
            status: quest.status,
            priority: quest.priority,
            difficulty: quest.difficulty,
            description: quest.description,
            objectives_json: quest.objectives_json,
            objectives_completed: quest.objectives_completed,
            objectives_total: quest.objectives_total,
            positive_consequences: quest.positive_consequences,
            negative_consequences: quest.negative_consequences,
            rewards_json: quest.rewards_json,
            faction_or_patron: quest.faction_or_patron,
            icon_name: quest.icon_name,
            sort_order: quest.sort_order,
            archived_at: quest.archived_at,
            outcome_notes: quest.outcome_notes,
            outcome_resolved_at: quest.outcome_resolved_at,
            resolution_status: quest.resolution_status,
            linked_entities_json: quest.linked_entities_json,
            linked_entities,
            outcome_history,
            created_at: quest.created_at,
            updated_at: quest.updated_at,
        }))
    }

    async fn update_details(
        &self,
        id: &str,
        input: UpdateQuestDetailsInput,
    ) -> Result<QuestDetailDto, AppError> {
        let _existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {id}")))?;

        let now = chrono::Utc::now().to_rfc3339();

        // Busca valores atuais para COALESCE seletivo.
        let current = self.find_by_id(id).await?.ok_or_else(|| {
            AppError::NotFound(format!("missão não encontrada: {id}"))
        })?;

        let title = input.title.unwrap_or(current.title);
        let status = input.status.unwrap_or(current.status);
        let priority = input.priority.unwrap_or(current.priority);
        let difficulty = input.difficulty.unwrap_or(current.difficulty);
        let description = input.description.or(current.description);
        let objectives_json = input.objectives_json.unwrap_or(current.objectives_json);
        let objectives_completed = input.objectives_completed.unwrap_or(current.objectives_completed);
        let objectives_total = input.objectives_total.unwrap_or(current.objectives_total);
        let positive_consequences = input.positive_consequences.or(current.positive_consequences);
        let negative_consequences = input.negative_consequences.or(current.negative_consequences);
        let rewards_json = input.rewards_json.unwrap_or(current.rewards_json);
        let faction_or_patron = input.faction_or_patron.or(current.faction_or_patron);
        let icon_name = input.icon_name.or(current.icon_name);
        let linked_entities_json = input.linked_entities_json.unwrap_or(current.linked_entities_json);

        // Define archived_at quando entra/sai de ARCHIVED.
        let archived_at = match (current.status, status) {
            (_, QuestStatus::Archived) if current.status != QuestStatus::Archived => {
                Some(now.clone())
            }
            (QuestStatus::Archived, _) if status != QuestStatus::Archived => None,
            _ => current.archived_at,
        };

        sqlx::query(
            r#"UPDATE quests
               SET title = ?2, status = ?3, priority = ?4, difficulty = ?5, description = ?6,
                   objectives_json = ?7, objectives_completed = ?8, objectives_total = ?9,
                   positive_consequences = ?10, negative_consequences = ?11, rewards_json = ?12,
                   faction_or_patron = ?13, icon_name = ?14, linked_entities_json = ?15,
                   archived_at = ?16, updated_at = ?17
               WHERE id = ?1"#,
        )
        .bind(id)
        .bind(&title)
        .bind(status.as_str())
        .bind(priority.as_i32())
        .bind(difficulty.as_i32())
        .bind(description.as_deref())
        .bind(&objectives_json)
        .bind(objectives_completed)
        .bind(objectives_total)
        .bind(positive_consequences.as_deref())
        .bind(negative_consequences.as_deref())
        .bind(&rewards_json)
        .bind(faction_or_patron.as_deref())
        .bind(icon_name.as_deref())
        .bind(&linked_entities_json)
        .bind(archived_at.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        self.find_detail_by_id(id).await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {id}")))
    }

    async fn resolve_outcome(
        &self,
        input: ResolveQuestOutcomeInput,
    ) -> Result<QuestDetailDto, AppError> {
        let mut tx = self.pool.inner.begin().await?;

        let current = self
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {}", input.id)))?;

        let now = chrono::Utc::now().to_rfc3339();
        let session_ts = input.session_timestamp.unwrap_or_else(|| now.clone());

        // Cria registro no histórico de desfechos.
        let outcome_id = uuid::Uuid::now_v7().to_string();
        sqlx::query(
            r#"INSERT INTO quest_outcome_history (
                id, quest_id, campaign_id, resolution_status, outcome_notes,
                applied_consequences_summary, session_timestamp, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
        )
        .bind(&outcome_id)
        .bind(&input.id)
        .bind(&current.campaign_id)
        .bind(input.resolution_status.as_str())
        .bind(input.outcome_notes.as_deref())
        .bind(input.applied_consequences_summary.as_deref())
        .bind(&session_ts)
        .bind(&now)
        .execute(&mut *tx)
        .await?;

        // Atualiza a missão com o desfecho.
        let resolution_status_str = input.resolution_status.as_str();
        let archived_at = if input.resolution_status == QuestStatus::Archived {
            Some(now.clone())
        } else {
            current.archived_at
        };

        sqlx::query(
            r#"UPDATE quests
               SET resolution_status = ?2, outcome_notes = ?3,
                   outcome_resolved_at = ?4, archived_at = ?5, updated_at = ?6
               WHERE id = ?1"#,
        )
        .bind(&input.id)
        .bind(resolution_status_str)
        .bind(input.outcome_notes.as_deref())
        .bind(&now)
        .bind(archived_at.as_deref())
        .bind(&now)
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;

        self.find_detail_by_id(&input.id).await?
            .ok_or_else(|| AppError::NotFound(format!("missão não encontrada: {}", input.id)))
    }
}

/// Retorna o próximo sort_order disponível (fim da coluna) para uma campanha/status.
impl SqliteQuestRepository {
    async fn next_sort_order(&self, campaign_id: &str, status: &str) -> Result<i32, AppError> {
        let row: (Option<i32>,) = sqlx::query_as(
            "SELECT COALESCE(MAX(sort_order), -1) + 10000 FROM quests WHERE campaign_id = ?1 AND status = ?2",
        )
        .bind(campaign_id)
        .bind(status)
        .fetch_one(&self.pool.inner)
        .await?;
        Ok(row.0.unwrap_or(10000))
    }
}

/// Converte uma linha SQLx para a entidade Quest.
impl SqliteQuestRepository {
    fn row_to_quest(&self, r: &sqlx::sqlite::SqliteRow) -> Quest {
        Quest {
            id: r.get("id"),
            campaign_id: r.get("campaign_id"),
            title: r.get("title"),
            status: QuestStatus::from_str(&r.get::<String, _>("status")).unwrap_or(QuestStatus::Backlog),
            priority: crate::domain::quest::QuestPriority::from_i32(r.get::<Option<i32>, _>("priority").unwrap_or(1)).unwrap_or(crate::domain::quest::QuestPriority::Medium),
            difficulty: crate::domain::quest::QuestDifficulty::from_i32(r.get::<Option<i32>, _>("difficulty").unwrap_or(2)).unwrap_or(crate::domain::quest::QuestDifficulty::Moderate),
            description: r.get("description"),
            objectives_json: r.get("objectives_json"),
            objectives_completed: r.get::<Option<i32>, _>("objectives_completed").unwrap_or(0),
            objectives_total: r.get::<Option<i32>, _>("objectives_total").unwrap_or(0),
            positive_consequences: r.get("positive_consequences"),
            negative_consequences: r.get("negative_consequences"),
            rewards_json: r.get("rewards_json"),
            faction_or_patron: r.get("faction_or_patron"),
            icon_name: r.get("icon_name"),
            sort_order: r.get::<Option<i32>, _>("sort_order").unwrap_or(0),
            archived_at: r.get("archived_at"),
            outcome_notes: r.get("outcome_notes"),
            outcome_resolved_at: r.get("outcome_resolved_at"),
            resolution_status: r.get("resolution_status"),
            linked_entities_json: r.get("linked_entities_json"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        }
    }
}
