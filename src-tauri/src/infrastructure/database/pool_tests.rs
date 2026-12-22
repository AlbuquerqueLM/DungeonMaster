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
    assert_eq!(versao.as_deref(), Some("0003"));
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

#[tokio::test]
async fn fts5_busca_sem_acentos() {
    let (pool, _db_path) = temp_pool().await;
    let cid = Uuid::now_v7().to_string();
    let agora = now_iso();

    // Insere campanha (requisito de FK para character_sheets).
    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid)
    .bind("Campanha dos Dragões")
    .bind("Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // NPC com acento no nome.
    let npcid = Uuid::now_v7().to_string();
    sqlx::query(
        "INSERT INTO character_sheets (id, campaign_id, name, player_name, is_npc, system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10);",
    )
    .bind(&npcid)
    .bind(&cid)
    .bind("Dragão Vermelho")
    .bind("Jogador Um")
    .bind(1)
    .bind("{}")
    .bind("[]")
    .bind("um dragão antigo")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Vincula ao npcs_metadata para disparar o trigger de NPC.
    sqlx::query(
        "INSERT INTO npcs_metadata (sheet_id, home_location_id, personality_traits, motivations, status, dialogue_qa_json, created_at, updated_at)
         VALUES (?1, NULL, '[]', '[]', 'alive', '[]', ?2, ?2);",
    )
    .bind(&npcid)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Busca SEM acento deve encontrar o NPC com acento (unicode61 remove_diacritics).
    let resultados: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("dragao")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados.iter().any(|r| r.0 == "npc"),
        "FTS5 sem acentos deve encontrar NPC 'Dragão Vermelho' ao buscar 'dragao'"
    );

    // Busca COM acento também deve funcionar.
    let resultados2: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("dragão")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados2.iter().any(|r| r.0 == "npc"),
        "FTS5 com acentos deve encontrar NPC 'Dragão Vermelho'"
    );
}

#[tokio::test]
async fn fts5_novas_entidades_narration_spreadsheet_map() {
    let (pool, _db_path) = temp_pool().await;
    let cid = Uuid::now_v7().to_string();
    let agora = now_iso();

    // Insere campanha (requisito de FK para todas as entidades abaixo).
    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid)
    .bind("Campanha de Teste")
    .bind("Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Narração.
    sqlx::query(
        "INSERT INTO narration_canvases (id, campaign_id, title, viewport_json, nodes_json, edges_json, updated_at)
         VALUES (?1, ?2, ?3, '{}', '{\"nodes\":[{\"id\":\"n1\",\"text\":\"Conheça o dragão antigo\"}]}', '[]', ?4);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("A Lenda do Dragão")
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Planilha.
    sqlx::query(
        "INSERT INTO spreadsheets (id, campaign_id, title, workbook_data_json, updated_at)
         VALUES (?1, ?2, ?3, '{}', ?4);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Inventário de Tesouros")
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Mapa.
    sqlx::query(
        "INSERT INTO maps (id, campaign_id, name, map_type, image_path, width_px, height_px, scale_config_json, grid_config_json, fog_of_war_json, markers_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, 'WORLD', 'dm-media://maps/world.png', 1000, 1000, '{}', '{}', '{}', '[]', ?4, ?4);",
    )
    .bind(Uuid::now_v7().to_string())
    .bind(&cid)
    .bind("Reino de Valoria")
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Busca deve encontrar narração.
    let resultados: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("narration dragão")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados.iter().any(|r| r.0 == "narration"),
        "FTS5 deve encontrar narração por 'dragão'"
    );

    // Busca deve encontrar planilha.
    let resultados2: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("tesouros")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados2.iter().any(|r| r.0 == "spreadsheet"),
        "FTS5 deve encontrar planilha por 'tesouros'"
    );

    // Busca deve encontrar mapa.
    let resultados3: Vec<(String,)> = sqlx::query_as(
        "SELECT content_type FROM global_search_fts WHERE global_search_fts MATCH ?1 LIMIT 10;",
    )
    .bind("valoria")
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert!(
        resultados3.iter().any(|r| r.0 == "map"),
        "FTS5 deve encontrar mapa por 'valoria'"
    );
}

#[tokio::test]
async fn fts5_isolamento_por_campaign_id() {
    let (pool, _db_path) = temp_pool().await;
    let cid1 = Uuid::now_v7().to_string();
    let cid2 = Uuid::now_v7().to_string();
    let agora = now_iso();

    // Mesmo título em campanhas diferentes.
    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid1)
    .bind("Campanha dos Reinos Perdidos")
    .bind("Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7);",
    )
    .bind(&cid2)
    .bind("Campanha dos Reinos Perdidos")
    .bind("Outro Mestre")
    .bind("ADD_2E")
    .bind("{}")
    .bind(&agora)
    .bind(&agora)
    .execute(&pool.inner)
    .await
    .unwrap();

    // Busca na campanha 1 deve retornar apenas 1 resultado.
    let resultados1: Vec<(String, String)> = sqlx::query_as(
        "SELECT content_type, campaign_id FROM global_search_fts WHERE global_search_fts MATCH ?1 AND campaign_id = ?2 LIMIT 10;",
    )
    .bind("reinos")
    .bind(&cid1)
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert_eq!(
        resultados1.len(),
        1,
        "Busca isolada por campaign_id deve retornar apenas 1 campanha"
    );
    assert_eq!(
        resultados1[0].1, cid1,
        "Resultado deve pertencer à campanha 1"
    );

    // Busca na campanha 2 deve retornar apenas 1 resultado (diferente da campanha 1).
    let resultados2: Vec<(String, String)> = sqlx::query_as(
        "SELECT content_type, campaign_id FROM global_search_fts WHERE global_search_fts MATCH ?1 AND campaign_id = ?2 LIMIT 10;",
    )
    .bind("reinos")
    .bind(&cid2)
    .fetch_all(&pool.inner)
    .await
    .unwrap();
    assert_eq!(
        resultados2.len(),
        1,
        "Busca isolada por campaign_id deve retornar apenas 1 campanha"
    );
    assert_eq!(
        resultados2[0].1, cid2,
        "Resultado deve pertencer à campanha 2"
    );
}
