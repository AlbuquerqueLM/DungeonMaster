#![allow(dead_code)]

use crate::infrastructure::database::DatabasePool;
use chrono::Utc;
use uuid::Uuid;

async fn temp_pool() -> (DatabasePool, String) {
    let dir = std::env::temp_dir().join(format!("dm_db_test_{}", Uuid::now_v7()));
    std::fs::create_dir_all(&dir).unwrap();
    let db_path = dir.join("test.sqlite").to_string_lossy().to_string();
    let pool = DatabasePool::connect(&db_path).await.expect("conexão de teste");
    pool.run_migrations().await.expect("migrations de teste");
    (pool, db_path)
}

fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

#[tokio::test]
async fn migrations_aplicam_limpo_e_schema_existe() {
    let (pool, _db_path) = temp_pool().await;

    // Todas as tabelas principais devem existir após a migration 0001.
    let tabelas = [
        "campaigns",
        "character_sheets",
        "npcs_metadata",
        "locations",
        "maps",
        "quests",
        "narration_canvases",
        "spreadsheets",
        "assets_library",
        "battles",
        "global_search_fts",
        "schema_version",
    ];
    for tabela in tabelas {
        let linha: Option<(String,)> = sqlx::query_as(
            "SELECT name FROM sqlite_master WHERE type='table' AND name = ?1;",
        )
        .bind(tabela)
        .fetch_optional(&pool.inner)
        .await
        .unwrap_or_else(|e| panic!("falha ao verificar tabela {tabela}: {e}"));
        assert!(
            linha.is_some(),
            "tabela {tabela} deve existir após a migration 0001"
        );
    }

    // A versão do schema deve estar registrada.
    let versao = pool.last_migration_version().await.unwrap();
    assert_eq!(versao.as_deref(), Some("0001"));
}

#[tokio::test]
async fn check_constraint_system_type_e_map_type() {
    let (pool, _db_path) = temp_pool().await;
    let cid = Uuid::now_v7().to_string();
    let agora = now_iso();

    // Insere campanha válida.
    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid)
    .bind("Campanha Teste")
    .bind("Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // system_type inválido deve falhar (CHECK constraint).
    let ruim = sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind("Campanha Ruim")
    .bind("Mestre")
    .bind("SISTEMA_INEXISTENTE")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await;
    assert!(ruim.is_err(), "system_type inválido deve ser rejeitado");

    // map_type inválido deve falhar.
    let mapa_ruim = sqlx::query(
        "INSERT INTO maps (id, campaign_id, name, map_type, image_path, width_px, height_px, scale_config_json, grid_config_json, fog_of_war_json, markers_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Mapa Ruim")
    .bind("TIPO_INVALIDO")
    .bind("dm-media://maps/x.png")
    .bind(100)
    .bind(100)
    .bind("{}")
    .bind("{}")
    .bind("{}")
    .bind("[]")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await;
    assert!(mapa_ruim.is_err(), "map_type inválido deve ser rejeitado");
}

#[tokio::test]
async fn check_constraint_quest_status_e_assets_category() {
    let (pool, _db_path) = temp_pool().await;
    let cid = Uuid::now_v7().to_string();
    let agora = now_iso();

    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid)
    .bind("Campanha Teste")
    .bind("Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // quest status inválido deve falhar.
    let quest_ruim = sqlx::query(
        "INSERT INTO quests (id, campaign_id, title, status, priority, difficulty, description, objectives_json, rewards_json, sort_order, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Missão Ruim")
    .bind("STATUS_INVALIDO")
    .bind(0)
    .bind(0)
    .bind("desc")
    .bind("[]")
    .bind("{}")
    .bind(0)
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await;
    assert!(quest_ruim.is_err(), "quest status inválido deve ser rejeitado");

    // assets category inválido deve falhar.
    let asset_ruim = sqlx::query(
        "INSERT INTO assets_library (id, campaign_id, category, name, tags_json, file_path, thumbnail_path, default_width_cells, default_height_cells, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("CATEGORIA_INVALIDA")
    .bind("Item Ruim")
    .bind("[]")
    .bind("dm-media://tokens/x.png")
    .bind("dm-media://thumbnails/x.png")
    .bind(1)
    .bind(1)
    .bind(&agora)
    .execute(&pool.inner)
    .await;
    assert!(asset_ruim.is_err(), "assets category inválido deve ser rejeitado");
}

#[tokio::test]
async fn fts5_busca_global_funciona() {
    let (pool, _db_path) = temp_pool().await;
    let cid = Uuid::now_v7().to_string();
    let agora = now_iso();

    // Campanha.
    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid)
    .bind("Campanha dos Reinos Perdidos")
    .bind("Mestre das Sombras")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Personagem.
    let pid = Uuid::now_v7().to_string();
    sqlx::query(
        "INSERT INTO character_sheets (id, campaign_id, name, player_name, is_npc, system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10);",
    )
    .bind(&pid)
    .bind(&cid)
    .bind("Gandalf, o Cinzento")
    .bind("Jogador Um")
    .bind(0)
    .bind("{}")
    .bind("[]")
    .bind("segredo do mago")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .map_err(|e| panic!("ERRO SQL ao inserir personagem: {e:?}"))
    .unwrap();

    // Lugar.
    sqlx::query(
        "INSERT INTO locations (id, campaign_id, name, location_type, description, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Cidade de Água Rica")
    .bind("cidade")
    .bind("Uma metrópole próspera.")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Missão.
    sqlx::query(
        "INSERT INTO quests (id, campaign_id, title, status, priority, difficulty, description, objectives_json, rewards_json, sort_order, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Recuperar a Coroa Perdida")
    .bind("ACTIVE")
    .bind(1)
    .bind(3)
    .bind("Encontre a coroa real.")
    .bind("[\"achar coroa\"]")
    .bind("{}")
    .bind(0)
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Busca FTS5 por "Reinos" (campanha).
    let resultados: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 ORDER BY rank LIMIT 10;",
    )
    .bind("Reinos")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados.iter().any(|r| r.0 == "campaign"),
        "FTS5 deve encontrar a campanha por 'Reinos'"
    );

    // Busca FTS5 por "Gandalf" (personagem).
    let resultados: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("Gandalf")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados.iter().any(|r| r.0 == "character"),
        "FTS5 deve encontrar o personagem por 'Gandalf'"
    );

    // Busca FTS5 por "segredo do mago" (notas secretas do personagem).
    let resultados: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("segredo mago")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados.iter().any(|r| r.0 == "character"),
        "FTS5 deve encontrar notas secretas do personagem"
    );
}
