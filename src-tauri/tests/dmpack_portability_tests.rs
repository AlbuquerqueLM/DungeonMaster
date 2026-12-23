// ============================================================================
// DungeonMaster — Testes de Integração: .dmpack Portability (Passo 46/50)
// Valida exportação completa de campanha com mídias/tiles e reimportação
// na mesma base com remapeamento integral de UUIDv7 sem colisão de chaves.
// ============================================================================

use dungeonmaster_backend::infrastructure::pack_manager::PackManagerImpl;
use dungeonmaster_backend::domain::pack_manager::{
    ExportCampaignDmpackCommand, ImportCampaignDmpackCommand, InspectDmpackCommand,
};
use serde_json::{json, Value};
use std::path::PathBuf;
use uuid::Uuid;

mod common;

#[tokio::test]
async fn test_export_and_reimport_roundtrip() {
    let harness = common::TestAppHarness::new().await;
    let pool = &harness.pool;
    let storage = &harness.storage;

    // 1. Cria uma campanha rica com mídia.
    let campaign_id = common::TestAppHarness::new_uuid();
    let now = common::TestAppHarness::now_rfc3339();

    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
    )
    .bind(&campaign_id)
    .bind("Campanha de Teste dmpack")
    .bind("Narrador Teste")
    .bind("ADD_2E")
    .bind("campas/capa_campanha.png")
    .bind::<Option<String>>(None)
    .bind("{}")
    .bind(&now)
    .bind(&now)
    .execute(&pool.inner)
    .await
    .expect("falha ao inserir campanha");

    // Insere algumas fichas de personagem.
    let sheet_id_1 = common::TestAppHarness::new_uuid();
    let sheet_id_2 = common::TestAppHarness::new_uuid();

    sqlx::query(
        "INSERT INTO character_sheets (id, campaign_id, name, player_name, is_npc, portrait_path, token_path, system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
    )
    .bind(&sheet_id_1)
    .bind(&campaign_id)
    .bind("Guerreiro Teste")
    .bind("Jogador 1")
    .bind(false)
    .bind("retratos/guerreiro.png")
    .bind("tokens/guerreiro.png")
    .bind(r#"{"attributes": {"strength": 16, "dexterity": 14}}"#)
    .bind("[]")
    .bind(None::<String>)
    .bind(&now)
    .bind(&now)
    .execute(&pool.inner)
    .await
    .expect("falha ao inserir ficha 1");

    sqlx::query(
        "INSERT INTO character_sheets (id, campaign_id, name, player_name, is_npc, portrait_path, token_path, system_data_json, xp_log_json, gm_secret_notes, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
    )
    .bind(&sheet_id_2)
    .bind(&campaign_id)
    .bind("Orc Teste")
    .bind(true)
    .bind("retratos/orc.png")
    .bind("tokens/orc.png")
    .bind(r#"{"attributes": {"strength": 18, "constitution": 16}}"#)
    .bind("[]")
    .bind(None::<String>)
    .bind(&now)
    .bind(&now)
    .execute(&pool.inner)
    .await
    .expect("falha ao inserir ficha 2");

    // Cria arquivos de mídia físicos.
    let campaigns_dir = storage.media_path(crate::infrastructure::storage::MediaCategory::Campaigns);
    std::fs::create_dir_all(&campaigns_dir).expect("falha ao criar diretório de campanhas");
    std::fs::write(campaigns_dir.join("capa_campanha.png"), b"fake campaign cover").expect("falha ao criar capa");

    let portraits_dir = storage.media_path(crate::infrastructure::storage::MediaCategory::Portraits);
    std::fs::create_dir_all(&portraits_dir).expect("falha ao criar diretório de retratos");
    std::fs::write(portraits_dir.join("guerreiro.png"), b"fake warrior portrait").expect("falha ao criar retrato");
    std::fs::write(portraits_dir.join("orc.png"), b"fake orc portrait").expect("falha ao criar retrato orc");

    let tokens_dir = storage.media_path(crate::infrastructure::storage::MediaCategory::Tokens);
    std::fs::create_dir_all(&tokens_dir).expect("falha ao criar diretório de tokens");
    std::fs::write(tokens_dir.join("guerreiro.png"), b"fake warrior token").expect("falha ao criar token");
    std::fs::write(tokens_dir.join("orc.png"), b"fake orc token").expect("falha ao criar token orc");

    // 2. Exporta campanha para .dmpack.
    let temp_dir = tempfile::TempDir::new().expect("falha ao criar diretório temporário para exportação");
    let dmpack_path = temp_dir.path().join("campanha_teste.dmpack");

    use crate::infrastructure::pack_manager::PackManagerImpl;
    use crate::domain::pack_manager::ExportCampaignDmpackCommand;

    let pack_manager = PackManagerImpl::new(pool.clone(), storage.clone());

    let export_result = pack_manager
        .export_campaign_dmpack(ExportCampaignDmpackCommand {
            campaign_id: campaign_id.clone(),
            destination_file_path: dmpack_path.to_string_lossy().to_string(),
        })
        .await
        .expect("falha ao exportar campanha para .dmpack");

    assert!(export_result.success, "exportação deve ter sucesso: {}", export_result.message);
    assert!(
        dmpack_path.exists(),
        "arquivo .dmpack deve existir após exportação"
    );
    assert!(
        export_result.file_size_bytes > 0,
        "tamanho do .dmpack deve ser maior que zero"
    );

    // 3. Inspeciona o .dmpack antes da importação.
    use crate::domain::pack_manager::InspectDmpackCommand;

    let inspect_result = pack_manager
        .inspect_dmpack_file(InspectDmpackCommand {
            file_path: dmpack_path.to_string_lossy().to_string(),
        })
        .await
        .expect("falha ao inspecionar .dmpack");

    assert!(inspect_result.success, "inspeção deve ter sucesso: {}", inspect_result.message);
    let inspect = inspect_result.inspect.expect("inspect deve estar presente");
    assert!(
        inspect.compatible,
        "pacote deve ser compatível com a versão atual"
    );
    assert_eq!(inspect.campaign_name, "Campanha de Teste dmpack");
    assert_eq!(inspect.system_type, "ADD_2E");
    assert!(inspect.entity_counts.campaigns >= 1);
    assert!(inspect.entity_counts.character_sheets >= 2);

    // 4. Importa o .dmpack de volta na mesma base de dados.
    use crate::domain::pack_manager::ImportCampaignDmpackCommand;

    let import_result = pack_manager
        .import_campaign_dmpack(ImportCampaignDmpackCommand {
            file_path: dmpack_path.to_string_lossy().to_string(),
            custom_campaign_name: Some("Campanha Importada Teste".to_string()),
        })
        .await
        .expect("falha ao importar .dmpack");

    assert!(import_result.success, "importação deve ter sucesso: {}", import_result.message);
    let new_campaign_id = import_result
        .new_campaign_id
        .expect("novo ID da campanha deve estar presente");
    assert_ne!(
        new_campaign_id, campaign_id,
        "ID da campanha importada deve ser diferente do original (remapeamento de UUID)"
    );
    assert_eq!(
        import_result.new_campaign_name, "Campanha Importada Teste",
        "nome da campanha importada deve ser o nome personalizado"
    );

    // 5. Verifica que a campanha importada existe no banco.
    let imported_campaign: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM campaigns WHERE id = ?1",
    )
    .bind(&new_campaign_id)
    .fetch_optional(&pool.inner)
    .await
    .expect("falha ao buscar campanha importada");
    assert!(
        imported_campaign.is_some(),
        "campanha importada deve existir no banco"
    );

    // 6. Verifica que as fichas foram remapeadas (novos UUIDs, não colidem com originais).
    let imported_sheets: Vec<(String,)> = sqlx::query_as(
        "SELECT id FROM character_sheets WHERE campaign_id = ?1",
    )
    .bind(&new_campaign_id)
    .fetch_all(&pool.inner)
    .await
    .expect("falha ao buscar fichas importadas");

    assert!(
        imported_sheets.len() >= 2,
        "deve haver pelo menos 2 fichas importadas"
    );

    // Verifica que nenhum ID de ficha original foi mantido (todos remapeados).
    for sheet in &imported_sheets {
        assert_ne!(
            sheet.0, sheet_id_1,
            "ID da ficha 1 deve ser remapeado"
        );
        assert_ne!(
            sheet.0, sheet_id_2,
            "ID da ficha 2 deve ser remapeado"
        );
    }

    // 7. Verifica que as referências cruzadas (campaign_id) foram remapeadas corretamente.
    let campaign_ref_check: (Option<String>,) = sqlx::query_as(
        "SELECT campaign_id FROM character_sheets WHERE id = ?1",
    )
    .bind(&imported_sheets[0].0)
    .fetch_one(&pool.inner)
    .await
    .expect("falha ao verificar campaign_id da ficha importada");
    assert_eq!(
        campaign_ref_check.0,
        Some(new_campaign_id.clone()),
        "campaign_id da ficha importada deve apontar para o novo ID da campanha"
    );
}

#[tokio::test]
async fn test_double_import_does_not_collide() {
    let harness = common::TestAppHarness::new().await;
    let pool = &harness.pool;
    let storage = &harness.storage;

    let campaign_id = common::TestAppHarness::new_uuid();
    let now = common::TestAppHarness::now_rfc3339();

    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
    )
    .bind(&campaign_id)
    .bind("Campanha Dupla Importação")
    .bind("Narrador Teste")
    .bind("ADD_2E")
    .bind::<Option<String>>(None)
    .bind::<Option<String>>(None)
    .bind("{}")
    .bind(&now)
    .bind(&now)
    .execute(&pool.inner)
    .await
    .expect("falha ao inserir campanha");

    // Cria arquivos de mídia físicos.
    let campaigns_dir = storage.media_path(crate::infrastructure::storage::MediaCategory::Campaigns);
    std::fs::create_dir_all(&campaigns_dir).expect("falha ao criar diretório");
    std::fs::write(campaigns_dir.join("capa.png"), b"fake cover").expect("falha ao criar capa");

    // Primeira exportação.
    let temp_dir_1 = tempfile::TempDir::new().expect("falha ao criar temp dir 1");
    let dmpack_path_1 = temp_dir_1.path().join("campanha.dmpack");

    use crate::infrastructure::pack_manager::PackManagerImpl;
    use crate::domain::pack_manager::{ExportCampaignDmpackCommand, ImportCampaignDmpackCommand};

    let pack_manager = PackManagerImpl::new(pool.clone(), storage.clone());

    let export_result_1 = pack_manager
        .export_campaign_dmpack(ExportCampaignDmpackCommand {
            campaign_id: campaign_id.clone(),
            destination_file_path: dmpack_path_1.to_string_lossy().to_string(),
        })
        .await
        .expect("falha na primeira exportação");

    assert!(export_result_1.success, "primeira exportação deve ter sucesso");

    // Primeira importação.
    let import_result_1 = pack_manager
        .import_campaign_dmpack(ImportCampaignDmpackCommand {
            file_path: dmpack_path_1.to_string_lossy().to_string(),
            custom_campaign_name: Some("Campanha Importada 1".to_string()),
        })
        .await
        .expect("falha na primeira importação");

    assert!(import_result_1.success, "primeira importação deve ter sucesso");
    let campaign_id_1 = import_result_1
        .new_campaign_id
        .expect("primeira importação deve ter novo ID");

    // Segunda exportação da campanha importada.
    let temp_dir_2 = tempfile::TempDir::new().expect("falha ao criar temp dir 2");
    let dmpack_path_2 = temp_dir_2.path().join("campanha_importada.dmpack");

    let export_result_2 = pack_manager
        .export_campaign_dmpack(ExportCampaignDmpackCommand {
            campaign_id: campaign_id_1.clone(),
            destination_file_path: dmpack_path_2.to_string_lossy().to_string(),
        })
        .await
        .expect("falha na segunda exportação");

    assert!(export_result_2.success, "segunda exportação deve ter sucesso");

    // Segunda importação da mesma campanha.
    let import_result_2 = pack_manager
        .import_campaign_dmpack(ImportCampaignDmpackCommand {
            file_path: dmpack_path_2.to_string_lossy().to_string(),
            custom_campaign_name: Some("Campanha Importada 2".to_string()),
        })
        .await
        .expect("falha na segunda importação");

    assert!(import_result_2.success, "segunda importação deve ter sucesso");
    let campaign_id_2 = import_result_2
        .new_campaign_id
        .expect("segunda importação deve ter novo ID");

    // Verifica que os IDs são diferentes (sem colisão).
    assert_ne!(
        campaign_id_1, campaign_id_2,
        "duas importações da mesma campanha devem gerar UUIDs diferentes"
    );
    assert_ne!(
        campaign_id_2, campaign_id,
        "ID da segunda importação deve ser diferente do original"
    );

    // Verifica que ambas as campanhas existem no banco.
    let campaign_1_exists: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM campaigns WHERE id = ?1")
        .bind(&campaign_id_1)
        .fetch_one(&pool.inner)
        .await
        .expect("falha ao verificar campanha 1");
    assert_eq!(campaign_1_exists.0, 1, "campanha 1 deve existir");

    let campaign_2_exists: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM campaigns WHERE id = ?1")
        .bind(&campaign_id_2)
        .fetch_one(&pool.inner)
        .await
        .expect("falha ao verificar campanha 2");
    assert_eq!(campaign_2_exists.0, 1, "campanha 2 deve existir");
}

#[tokio::test]
async fn test_dmpack_manifest_integrity() {
    let harness = common::TestAppHarness::new().await;
    let pool = &harness.pool;
    let storage = &harness.storage;

    let campaign_id = common::TestAppHarness::new_uuid();
    let now = common::TestAppHarness::now_rfc3339();

    sqlx::query(
        "INSERT INTO campaigns (id, name, narrator, system_type, cover_image_path, active_battle_id, settings_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
    )
    .bind(&campaign_id)
    .bind("Campanha Manifesto")
    .bind("Narrador Teste")
    .bind("AVATAR_LEGENDS")
    .bind("campas/capa_manifesto.png")
    .bind::<Option<String>>(None)
    .bind("{}")
    .bind(&now)
    .bind(&now)
    .execute(&pool.inner)
    .await
    .expect("falha ao inserir campanha");

    // Cria arquivo de capa físico.
    let campaigns_dir = storage.media_path(crate::infrastructure::storage::MediaCategory::Campaigns);
    std::fs::create_dir_all(&campaigns_dir).expect("falha ao criar diretório");
    std::fs::write(campaigns_dir.join("capa_manifesto.png"), b"fake manifesto cover").expect("falha ao criar capa");

    let temp_dir = tempfile::TempDir::new().expect("falha ao criar temp dir");
    let dmpack_path = temp_dir.path().join("manifesto_teste.dmpack");

    use crate::infrastructure::pack_manager::PackManagerImpl;
    use crate::domain::pack_manager::ExportCampaignDmpackCommand;

    let pack_manager = PackManagerImpl::new(pool.clone(), storage.clone());

    let export_result = pack_manager
        .export_campaign_dmpack(ExportCampaignDmpackCommand {
            campaign_id,
            destination_file_path: dmpack_path.to_string_lossy().to_string(),
        })
        .await
        .expect("falha ao exportar para teste de manifesto");

    assert!(export_result.success, "exportação deve ter sucesso");

    // Inspeciona o arquivo ZIP para verificar o manifest.
    let file = std::fs::File::open(&dmpack_path).expect("falha ao abrir .dmpack");
    let mut archive = zip::ZipArchive::new(file).expect("falha ao abrir arquivo ZIP");

    // Verifica que o manifest.json existe.
    let manifest_idx = archive
        .find_name("manifest.json")
        .expect("manifest.json deve existir no .dmpack");
    let mut manifest_file = archive.by_index(manifest_idx).expect("falha ao ler manifest");
    let mut manifest_contents = String::new();
    manifest_file
        .read_to_string(&mut manifest_contents)
        .expect("falha ao ler conteúdo do manifest");

    let manifest: Value = serde_json::from_str(&manifest_contents).expect("manifest deve ser JSON válido");

    // Verifica campos obrigatórios do manifest.
    assert_eq!(
        manifest.get("schema_version").and_then(|v| v.as_str()).unwrap(),
        "1.0.0",
        "versão do schema deve ser 1.0.0"
    );
    assert!(
        manifest.get("campaign").is_some(),
        "manifest deve conter campo campaign"
    );
    assert!(
        manifest.get("entity_counts").is_some(),
        "manifest deve conter campo entity_counts"
    );
    assert!(
        manifest.get("file_hashes").is_some(),
        "manifest deve conter campo file_hashes"
    );

    // Verifica que o hash SHA-256 da capa está presente no manifest.
    let file_hashes = manifest.get("file_hashes").and_then(|v| v.as_object()).unwrap();
    let cover_hash_key = format!("campanhas/capa_manifesto.png");
    assert!(
        file_hashes.get(&cover_hash_key).is_some(),
        "hash SHA-256 da capa deve estar no manifest: {}",
        cover_hash_key
    );
}