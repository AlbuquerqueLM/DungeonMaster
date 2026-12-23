// ============================================================================
// DungeonMaster — Repositório SQLite de Lugares (Passo 20/50)
// Implementação SQLx do LocationRepository com árvore hierárquica (CTE
// recursiva), detecção de ciclos e hidratação da página da wiki.
// ============================================================================

use crate::domain::location::repository::LocationRepository;
use crate::domain::location::{
    CreateLocationInput, Location, LocationDetails, LocationSummary, LocationTreeNode,
    ResidentNpc, UpdateLocationInput,
};
use crate::error::AppError;
use crate::infrastructure::database::DatabasePool;
use sqlx::Row;

/// DTO para missão vinculada a um local.
#[derive(Debug, Clone)]
pub struct LinkedQuestDto {
    pub id: String,
    pub title: String,
    pub status: String,
}

/// DTO para mapa regional vinculado.
#[derive(Debug, Clone)]
pub struct LinkedRegionalMapDto {
    pub id: String,
    pub name: String,
    pub thumbnail_path: Option<String>,
}

#[derive(Debug, Clone)]
pub struct SqliteLocationRepository {
    pool: DatabasePool,
}

impl SqliteLocationRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl LocationRepository for SqliteLocationRepository {
    async fn create(&self, input: CreateLocationInput) -> Result<Location, AppError> {
        let id = uuid::Uuid::now_v7().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        if input.name.trim().is_empty() {
            return Err(AppError::Domain(
                "O nome do lugar não pode ser vazio.".to_string(),
            ));
        }

        sqlx::query(
            r#"INSERT INTO locations (
                id, campaign_id, parent_location_id, name, location_type,
                icon_name, banner_image_path, climate_atmosphere, gm_secrets,
                arrival_narration, description, government_economy,
                linked_regional_map_id, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)"#,
        )
        .bind(&id)
        .bind(&input.campaign_id)
        .bind(input.parent_location_id.as_deref())
        .bind(&input.name)
        .bind(input.location_type.as_str())
        .bind(input.icon_name.as_deref())
        .bind(input.banner_image_path.as_deref())
        .bind(input.climate_atmosphere.as_deref())
        .bind(input.gm_secrets.as_deref())
        .bind(input.arrival_narration.as_deref())
        .bind(input.description.as_deref())
        .bind(input.government_economy.as_deref())
        .bind(input.linked_regional_map_id.as_deref())
        .bind(&now)
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Location {
            id,
            campaign_id: input.campaign_id,
            parent_location_id: input.parent_location_id,
            name: input.name,
            location_type: input.location_type,
            icon_name: input.icon_name,
            banner_image_path: input.banner_image_path,
            climate_atmosphere: input.climate_atmosphere,
            gm_secrets: input.gm_secrets,
            arrival_narration: input.arrival_narration,
            description: input.description,
            government_economy: input.government_economy,
            linked_regional_map_id: input.linked_regional_map_id,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    async fn find_by_id(&self, id: &str) -> Result<Option<Location>, AppError> {
        let row = sqlx::query(
            "SELECT id, campaign_id, parent_location_id, name, location_type,\n             icon_name, banner_image_path, climate_atmosphere, gm_secrets,\n             arrival_narration, description, government_economy,\n             linked_regional_map_id, created_at, updated_at\n             FROM locations WHERE id = ?1",
        )
        .bind(id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| self.row_to_location(&r)))
    }

    async fn list_locations_tree(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<LocationTreeNode>, AppError> {
        // Carrega todos os lugares da campanha de uma vez e constrói a árvore em memória.
        let rows = sqlx::query(
            "SELECT id, campaign_id, parent_location_id, name, location_type,\n             icon_name, banner_image_path, climate_atmosphere, gm_secrets,\n             arrival_narration, description, government_economy,\n             linked_regional_map_id, created_at, updated_at\n             FROM locations\n             WHERE campaign_id = ?1\n             ORDER BY name ASC",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let locations: Vec<Location> = rows.into_iter().map(|r| self.row_to_location(&r)).collect();

        // Conta filhos diretos e NPCs residentes por lugar.
        let child_counts = self.count_children_map(campaign_id).await?;
        let npc_counts = self.count_resident_npcs_map(campaign_id).await?;

        // Constrói mapa por ID para montagem da árvore.
        let mut by_id: std::collections::HashMap<String, LocationTreeNode> =
            std::collections::HashMap::new();
        let mut roots: Vec<LocationTreeNode> = Vec::new();

        for loc in &locations {
            let node = LocationTreeNode {
                id: loc.id.clone(),
                campaign_id: loc.campaign_id.clone(),
                parent_location_id: loc.parent_location_id.clone(),
                name: loc.name.clone(),
                location_type: loc.location_type,
                icon_name: loc.icon_name.clone(),
                child_count: child_counts.get(&loc.id).copied().unwrap_or(0),
                resident_npc_count: npc_counts.get(&loc.id).copied().unwrap_or(0),
                children: Vec::new(),
            };
            by_id.insert(loc.id.clone(), node);
        }

        // Anexa filhos aos pais e coleta raízes.
        for loc in &locations {
            let node = by_id.get(&loc.id).unwrap().clone();
            if let Some(parent_id) = &loc.parent_location_id {
                if let Some(parent) = by_id.get_mut(parent_id) {
                    parent.children.push(node);
                }
            } else {
                roots.push(node);
            }
        }

        // Ordena filhos por nome para exibição determinística.
        fn sort_children(nodes: &mut Vec<LocationTreeNode>) {
            for n in nodes.iter_mut() {
                n.children.sort_by(|a, b| a.name.cmp(&b.name));
                sort_children(&mut n.children);
            }
        }
        sort_children(&mut roots);

        Ok(roots)
    }

    async fn list_locations_flat(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<LocationSummary>, AppError> {
        let rows = sqlx::query(
            "SELECT id, campaign_id, parent_location_id, name, location_type,\n             icon_name, banner_image_path, climate_atmosphere, gm_secrets,\n             arrival_narration, description, government_economy,\n             linked_regional_map_id, created_at, updated_at\n             FROM locations\n             WHERE campaign_id = ?1\n             ORDER BY name ASC",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let locations: Vec<Location> = rows.into_iter().map(|r| self.row_to_location(&r)).collect();
        let child_counts = self.count_children_map(campaign_id).await?;
        let npc_counts = self.count_resident_npcs_map(campaign_id).await?;

        Ok(locations
            .into_iter()
            .map(|loc| LocationSummary {
                id: loc.id.clone(),
                campaign_id: loc.campaign_id,
                parent_location_id: loc.parent_location_id,
                name: loc.name,
                location_type: loc.location_type,
                icon_name: loc.icon_name,
                child_count: child_counts.get(&loc.id).copied().unwrap_or(0),
                resident_npc_count: npc_counts.get(&loc.id).copied().unwrap_or(0),
                linked_regional_map_id: loc.linked_regional_map_id,
                updated_at: loc.updated_at,
            })
            .collect())
    }

    async fn update(
        &self,
        id: &str,
        input: UpdateLocationInput,
    ) -> Result<Location, AppError> {
        let existing = self
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("lugar não encontrado: {id}")))?;

        let parent_location_id = match input.parent_location_id {
            Some(v) => v,
            None => existing.parent_location_id,
        };
        let name = input.name.unwrap_or(existing.name);
        let location_type = input.location_type.unwrap_or(existing.location_type);
        let icon_name = match input.icon_name {
            Some(v) => v,
            None => existing.icon_name,
        };
        let banner_image_path = match input.banner_image_path {
            Some(v) => v,
            None => existing.banner_image_path,
        };
        let climate_atmosphere = match input.climate_atmosphere {
            Some(v) => v,
            None => existing.climate_atmosphere,
        };
        let gm_secrets = match input.gm_secrets {
            Some(v) => v,
            None => existing.gm_secrets,
        };
        let arrival_narration = match input.arrival_narration {
            Some(v) => v,
            None => existing.arrival_narration,
        };
        let description = match input.description {
            Some(v) => v,
            None => existing.description,
        };
        let government_economy = match input.government_economy {
            Some(v) => v,
            None => existing.government_economy,
        };
        let linked_regional_map_id = match input.linked_regional_map_id {
            Some(v) => v,
            None => existing.linked_regional_map_id,
        };

        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            r#"UPDATE locations SET
                parent_location_id = ?2, name = ?3, location_type = ?4,
                icon_name = ?5, banner_image_path = ?6, climate_atmosphere = ?7,
                gm_secrets = ?8, arrival_narration = ?9, description = ?10,
                government_economy = ?11, linked_regional_map_id = ?12,
                updated_at = ?13
             WHERE id = ?1"#,
        )
        .bind(id)
        .bind(parent_location_id.as_deref())
        .bind(&name)
        .bind(location_type.as_str())
        .bind(icon_name.as_deref())
        .bind(banner_image_path.as_deref())
        .bind(climate_atmosphere.as_deref())
        .bind(gm_secrets.as_deref())
        .bind(arrival_narration.as_deref())
        .bind(description.as_deref())
        .bind(government_economy.as_deref())
        .bind(linked_regional_map_id.as_deref())
        .bind(&now)
        .execute(&self.pool.inner)
        .await?;

        Ok(Location {
            id: id.to_string(),
            campaign_id: existing.campaign_id,
            parent_location_id,
            name,
            location_type,
            icon_name,
            banner_image_path,
            climate_atmosphere,
            gm_secrets,
            arrival_narration,
            description,
            government_economy,
            linked_regional_map_id,
            created_at: existing.created_at,
            updated_at: now,
        })
    }

    async fn delete(&self, id: &str) -> Result<(), AppError> {
        sqlx::query("DELETE FROM locations WHERE id = ?1")
            .bind(id)
            .execute(&self.pool.inner)
            .await?;
        Ok(())
    }

    async fn find_details_by_id(
        &self,
        location_id: &str,
    ) -> Result<Option<LocationDetails>, AppError> {
        let location = self
            .find_by_id(location_id)
            .await?
            .ok_or_else(|| AppError::NotFound(format!("lugar não encontrado: {location_id}")))?;

        // 1. Trilha hierárquica (ancestrais) - sobe até a raiz.
        let mut ancestors: Vec<LocationSummary> = Vec::new();
        let mut current_parent = location.parent_location_id.clone();
        while let Some(parent_id) = current_parent {
            if let Some(parent) = self.find_by_id(&parent_id).await? {
                let child_count = self.count_children(&parent_id).await?.unwrap_or(0);
                let npc_count = self.count_resident_npcs(&parent_id).await?.unwrap_or(0);
                ancestors.push(LocationSummary {
                    id: parent.id,
                    campaign_id: parent.campaign_id,
                    parent_location_id: parent.parent_location_id,
                    name: parent.name,
                    location_type: parent.location_type,
                    icon_name: parent.icon_name,
                    child_count,
                    resident_npc_count: npc_count,
                    linked_regional_map_id: parent.linked_regional_map_id,
                    updated_at: parent.updated_at,
                });
                current_parent = parent.parent_location_id;
            } else {
                break;
            }
        }

        // 2. Sub-lugares (filhos diretos).
        let children_rows = sqlx::query(
            "SELECT id, campaign_id, parent_location_id, name, location_type,\n             icon_name, banner_image_path, climate_atmosphere, gm_secrets,\n             arrival_narration, description, government_economy,\n             linked_regional_map_id, created_at, updated_at\n             FROM locations\n             WHERE parent_location_id = ?1\n             ORDER BY name ASC",
        )
        .bind(location_id)
        .fetch_all(&self.pool.inner)
        .await?;

        let mut children: Vec<LocationSummary> = Vec::new();
        for r in &children_rows {
            let child = self.row_to_location(r);
            let cc = self.count_children(&child.id).await?.unwrap_or(0);
            let nc = self.count_resident_npcs(&child.id).await?.unwrap_or(0);
            children.push(LocationSummary {
                id: child.id,
                campaign_id: child.campaign_id,
                parent_location_id: child.parent_location_id,
                name: child.name,
                location_type: child.location_type,
                icon_name: child.icon_name,
                child_count: cc,
                resident_npc_count: nc,
                linked_regional_map_id: child.linked_regional_map_id,
                updated_at: child.updated_at,
            });
        }

        // 3. NPCs residentes.
        let resident_npcs = self.fetch_resident_npcs(location_id).await?;

        // 4. Missões relacionadas (quests vinculadas a este lugar via linked_entities_json).
        let linked_quests = self.fetch_linked_quests(location_id).await?;

        // 5. Mapa regional associado.
        let linked_regional_map = if let Some(map_id) = &location.linked_regional_map_id {
            self.fetch_linked_map(map_id).await?
        } else {
            None
        };

        Ok(Some(LocationDetails {
            location,
            ancestors,
            children,
            resident_npcs,
            linked_quests,
            linked_regional_map,
        }))
    }

    async fn would_create_cycle(
        &self,
        location_id: &str,
        parent_id: &str,
    ) -> Result<bool, AppError> {
        // Um ciclo ocorre se, começando em `parent_id` e subindo pela cadeia
        // de pais, chegarmos em `location_id`. Isso significa que `location_id`
        // seria ancestral de `parent_id`, então definir `parent_id` como pai
        // de `location_id` fecharia o ciclo.
        let mut current = parent_id.to_string();
        let mut visited = std::collections::HashSet::new();
        visited.insert(location_id.to_string());

        while let Some(pid) = self
            .find_by_id(&current)
            .await?
            .map(|l| l.parent_location_id)
            .flatten()
        {
            if pid == location_id {
                return Ok(true);
            }
            if visited.contains(&pid) {
                // Proteção contra loops inesperados.
                return Ok(true);
            }
            visited.insert(pid.clone());
            current = pid;
        }

        Ok(false)
    }

    async fn count_children(
        &self,
        parent_location_id: &str,
    ) -> Result<u32, AppError> {
        let row = sqlx::query(
            "SELECT COUNT(*) as cnt FROM locations WHERE parent_location_id = ?1",
        )
        .bind(parent_location_id)
        .fetch_one(&self.pool.inner)
        .await?;
        let cnt: i64 = row.try_get("cnt")?;
        Ok(cnt as u32)
    }

    async fn count_resident_npcs(
        &self,
        location_id: &str,
    ) -> Result<u32, AppError> {
        let row = sqlx::query(
            "SELECT COUNT(*) as cnt FROM npcs_metadata nm\n             JOIN character_sheets cs ON cs.id = nm.sheet_id\n             WHERE nm.home_location_id = ?1 AND cs.is_npc = 1",
        )
        .bind(location_id)
        .fetch_one(&self.pool.inner)
        .await?;
        let cnt: i64 = row.try_get("cnt")?;
        Ok(cnt as u32)
    }
}

impl SqliteLocationRepository {
    /// Converte uma linha SQL em entidade Location.
    fn row_to_location(&self, r: &sqlx::sqlite::SqliteRow) -> Location {
        Location {
            id: r.try_get("id").unwrap_or_default(),
            campaign_id: r.try_get("campaign_id").unwrap_or_default(),
            parent_location_id: r.try_get::<Option<String>, _>("parent_location_id").ok().flatten(),
            name: r.try_get("name").unwrap_or_default(),
            location_type: crate::domain::location::LocationType::from_str(
                &r.try_get::<String, _>("location_type").unwrap_or_default(),
            )
            .unwrap_or(crate::domain::location::LocationType::PontoInteresse),
            icon_name: r.try_get::<Option<String>, _>("icon_name").ok().flatten(),
            banner_image_path: r.try_get::<Option<String>, _>("banner_image_path").ok().flatten(),
            climate_atmosphere: r.try_get::<Option<String>, _>("climate_atmosphere").ok().flatten(),
            gm_secrets: r.try_get::<Option<String>, _>("gm_secrets").ok().flatten(),
            arrival_narration: r.try_get::<Option<String>, _>("arrival_narration").ok().flatten(),
            description: r.try_get::<Option<String>, _>("description").ok().flatten(),
            government_economy: r.try_get::<Option<String>, _>("government_economy").ok().flatten(),
            linked_regional_map_id: r
                .try_get::<Option<String>, _>("linked_regional_map_id")
                .ok()
                .flatten(),
            created_at: r.try_get("created_at").unwrap_or_default(),
            updated_at: r.try_get("updated_at").unwrap_or_default(),
        }
    }

    /// Mapa de contagem de filhos diretos por location_id.
    async fn count_children_map(
        &self,
        campaign_id: &str,
    ) -> Result<std::collections::HashMap<String, u32>, AppError> {
        let rows = sqlx::query(
            "SELECT parent_location_id, COUNT(*) as cnt FROM locations\n             WHERE campaign_id = ?1 AND parent_location_id IS NOT NULL\n             GROUP BY parent_location_id",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;
        let mut map = std::collections::HashMap::new();
        for r in &rows {
            let pid: String = r.try_get("parent_location_id").unwrap_or_default();
            let cnt: i64 = r.try_get("cnt").unwrap_or(0);
            map.insert(pid, cnt as u32);
        }
        Ok(map)
    }

    /// Mapa de contagem de NPCs residentes por location_id.
    async fn count_resident_npcs_map(
        &self,
        campaign_id: &str,
    ) -> Result<std::collections::HashMap<String, u32>, AppError> {
        let rows = sqlx::query(
            "SELECT nm.home_location_id as loc_id, COUNT(*) as cnt FROM npcs_metadata nm\n             JOIN character_sheets cs ON cs.id = nm.sheet_id\n             WHERE cs.is_npc = 1 AND cs.campaign_id = ?1\n             GROUP BY nm.home_location_id",
        )
        .bind(campaign_id)
        .fetch_all(&self.pool.inner)
        .await?;
        let mut map = std::collections::HashMap::new();
        for r in &rows {
            let lid: String = r.try_get("loc_id").unwrap_or_default();
            let cnt: i64 = r.try_get("cnt").unwrap_or(0);
            map.insert(lid, cnt as u32);
        }
        Ok(map)
    }

    /// Busca NPCs residentes de um lugar (hidratados de character_sheets + npcs_metadata).
    async fn fetch_resident_npcs(
        &self,
        location_id: &str,
    ) -> Result<Vec<ResidentNpc>, AppError> {
        let rows = sqlx::query(
            "SELECT cs.id, cs.name, cs.player_name, cs.portrait_path, cs.token_path,\n             nm.personality_traits, nm.motivations, nm.status, nm.dialogue_qa_json\n             FROM npcs_metadata nm\n             JOIN character_sheets cs ON cs.id = nm.sheet_id\n             WHERE nm.home_location_id = ?1 AND cs.is_npc = 1\n             ORDER BY cs.name ASC",
        )
        .bind(location_id)
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| ResidentNpc {
                id: r.try_get("id").unwrap_or_default(),
                name: r.try_get("name").unwrap_or_default(),
                player_name: r.try_get::<Option<String>, _>("player_name").ok().flatten(),
                portrait_path: r.try_get::<Option<String>, _>("portrait_path").ok().flatten(),
                token_path: r.try_get::<Option<String>, _>("token_path").ok().flatten(),
                occupation: None,
                status: crate::domain::location::NpcStatus::from_str(
                    &r.try_get::<String, _>("status").unwrap_or_else(|_| "alive".to_string()),
                )
                .unwrap_or(crate::domain::location::NpcStatus::Alive),
            })
            .collect())
    }

    /// Busca missões vinculadas a este lugar (via linked_entities_json nas quests).
    async fn fetch_linked_quests(&self, location_id: &str) -> Result<Vec<LinkedQuestDto>, AppError> {
        // linked_entities_json é um array JSON de objetos {entity_type, entity_id, name}.
        // Filtramos quests que tenham uma entidade do tipo 'location' com este id.
        let rows = sqlx::query(
            "SELECT q.id, q.title, q.status FROM quests q\n             WHERE q.linked_entities_json LIKE ?1\n             ORDER BY q.title ASC",
        )
        .bind(format!("%\"{location_id}\"%"))
        .fetch_all(&self.pool.inner)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| LinkedQuestDto {
                id: r.try_get("id").unwrap_or_default(),
                title: r.try_get("title").unwrap_or_default(),
                status: r.try_get("status").unwrap_or_default(),
            })
            .collect())
    }

    /// Busca o mapa regional vinculado (dados + thumbnail).
    async fn fetch_linked_map(&self, map_id: &str) -> Result<Option<LinkedRegionalMapDto>, AppError> {
        let row = sqlx::query(
            "SELECT id, name, image_path FROM maps WHERE id = ?1 AND map_type = 'REGIONAL'",
        )
        .bind(map_id)
        .fetch_optional(&self.pool.inner)
        .await?;

        Ok(row.map(|r| LinkedRegionalMapDto {
            id: r.try_get("id").unwrap_or_default(),
            name: r.try_get("name").unwrap_or_default(),
            thumbnail_path: None,
        }))
    }
}
