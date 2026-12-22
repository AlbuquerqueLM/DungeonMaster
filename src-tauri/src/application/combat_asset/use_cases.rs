// ============================================================================
// DungeonMaster — Casos de Uso de Ativos de Combate (Passo 24/50)
// Orquestração sobre CombatAssetRepository para a Biblioteca de Ativos de
// Combate (Tokens, Cenários, Armas, Efeitos).
// ============================================================================

use crate::application::combat_asset::dto::{
    BatchImportCombatAssetsCommand, BatchImportCombatAssetsResponse,
    CombatAssetDto, CombatAssetSummaryDto, CreateCombatAssetCommand,
    CreateCombatAssetResponse, DeleteCombatAssetCommand, DeleteCombatAssetResponse,
    GetCombatAssetCommand, GetCombatAssetResponse, ListCombatAssetsFilters,
    ListCombatAssetsResponse, UpdateCombatAssetCommand, UpdateCombatAssetResponse,
};
use crate::domain::combat_asset::repository::CombatAssetRepository;
use crate::infrastructure::database::combat_asset_repository::SqliteCombatAssetRepository;

/// Caso de uso: criar ativo de combate.
pub struct CreateCombatAssetUseCase {
    repo: SqliteCombatAssetRepository,
}

impl CreateCombatAssetUseCase {
    pub fn new(repo: SqliteCombatAssetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: CreateCombatAssetCommand,
    ) -> Result<CreateCombatAssetResponse, crate::error::AppError> {
        let domain_input: CreateCombatAssetInput = input.into();

        if domain_input.name.trim().is_empty() {
            return Err(crate::error::AppError::Domain(
                "O nome do ativo não pode ser vazio.".to_string(),
            ));
        }

        let asset = self.repo.create(domain_input).await?;
        Ok(CreateCombatAssetResponse {
            asset: asset.into(),
        })
    }
}

/// Caso de uso: obter ativo de combate pelo ID.
pub struct GetCombatAssetUseCase {
    repo: SqliteCombatAssetRepository,
}

impl GetCombatAssetUseCase {
    pub fn new(repo: SqliteCombatAssetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: GetCombatAssetCommand,
    ) -> Result<GetCombatAssetResponse, crate::error::AppError> {
        let asset = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!(
                    "Ativo de combate não encontrado: {}",
                    input.id
                ))
            })?;
        Ok(GetCombatAssetResponse {
            asset: asset.into(),
        })
    }
}

/// Caso de uso: listar ativos de combate de uma campanha.
pub struct ListCombatAssetsUseCase {
    repo: SqliteCombatAssetRepository,
}

impl ListCombatAssetsUseCase {
    pub fn new(repo: SqliteCombatAssetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        campaign_id: &str,
        filters: Option<ListCombatAssetsFilters>,
    ) -> Result<ListCombatAssetsResponse, crate::error::AppError> {
        let assets = self.repo.list_by_campaign(campaign_id).await?;

        let mut assets: Vec<CombatAssetSummaryDto> = assets
            .into_iter()
            .map(Into::into)
            .collect();

        // Aplica filtros no nível de aplicação.
        if let Some(f) = filters {
            if let Some(category) = &f.category {
                assets.retain(|a| a.category == *category);
            }
            if let Some(query) = &f.query {
                let q = query.to_lowercase();
                assets.retain(|asset| {
                    asset.name.to_lowercase().contains(&q)
                });
            }
        }

        Ok(ListCombatAssetsResponse { assets })
    }
}

/// Caso de uso: atualizar ativo de combate.
pub struct UpdateCombatAssetUseCase {
    repo: SqliteCombatAssetRepository,
}

impl UpdateCombatAssetUseCase {
    pub fn new(repo: SqliteCombatAssetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: UpdateCombatAssetCommand,
    ) -> Result<UpdateCombatAssetResponse, crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!(
                    "Ativo de combate não encontrado: {}",
                    input.id
                ))
            })?;

        let domain_input: UpdateCombatAssetInput = input.into();
        let asset = self.repo.update(&input.id, domain_input).await?;

        Ok(UpdateCombatAssetResponse {
            asset: asset.into(),
        })
    }
}

/// Caso de uso: excluir ativo de combate.
pub struct DeleteCombatAssetUseCase {
    repo: SqliteCombatAssetRepository,
}

impl DeleteCombatAssetUseCase {
    pub fn new(repo: SqliteCombatAssetRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: DeleteCombatAssetCommand,
    ) -> Result<DeleteCombatAssetResponse, crate::error::AppError> {
        let _existing = self
            .repo
            .find_by_id(&input.id)
            .await?
            .ok_or_else(|| {
                crate::error::AppError::NotFound(format!(
                    "Ativo de combate não encontrado: {}",
                    input.id
                ))
            })?;

        self.repo.delete(&input.id).await?;

        Ok(DeleteCombatAssetResponse {
            id: input.id,
            success: true,
        })
    }
}

/// Caso de uso: importação em lote de ativos de combate.
pub struct BatchImportCombatAssetsUseCase {
    repo: SqliteCombatAssetRepository,
    media_processor: crate::infrastructure::media::processor::ImageProcessorService,
}

impl BatchImportCombatAssetsUseCase {
    pub fn new(
        repo: SqliteCombatAssetRepository,
        media_processor: crate::infrastructure::media::processor::ImageProcessorService,
    ) -> Self {
        Self {
            repo,
            media_processor,
        }
    }

    pub async fn execute(
        &self,
        input: crate::application::combat_asset::dto::BatchImportCombatAssetsCommand,
    ) -> Result<crate::application::combat_asset::dto::BatchImportCombatAssetsResponse,
        crate::error::AppError,
    > {
        let mut results: Vec<crate::application::combat_asset::dto::ImportCombatAssetResultDto> =
            Vec::new();
        let mut imported_count: i32 = 0;
        let mut failed_count: i32 = 0;

        for file_path in &input.file_paths {
            // Lê o arquivo de imagem
            let image_bytes = std::fs::read(file_path)
                .map_err(|e| {
                    crate::error::AppError::Infrastructure(format!(
                        "falha ao ler arquivo {}: {}",
                        file_path, e
                    ))
                })?;

            // Se auto_remove_solid_bg está ativado, aplica remoção de fundo por cor de borda
            let processed_bytes = if input.auto_remove_solid_bg.unwrap_or(false) {
                self.remove_solid_background(&image_bytes)?
            } else {
                image_bytes
            };

            // Processa a imagem via ImageProcessorService
            let processed = self
                .media_processor
                .ingest_image(
                    &processed_bytes,
                    crate::infrastructure::media::processor::MediaCategory::Tokens,
                    crate::infrastructure::media::processor::MediaProfile::Token,
                    None,
                )
                .await?;

            // Infere o nome limpo do ativo a partir do nome do arquivo
            let file_stem = std::path::Path::new(file_path)
                .file_stem()
                .unwrap_or_default()
                .to_string_lossy()
                .to_string();
            let clean_name = self.infer_clean_name(&file_stem);

            // Insere no banco de dados
            let id = uuid::Uuid::now_v7().to_string();
            let now = chrono::Utc::now().to_rfc3339();
            let tags_json = serde_json::to_string(&input.default_tags.unwrap_or_default())
                .unwrap_or_else(|_| "[]".to_string());

            sqlx::query(
                r#"INSERT INTO assets_library (
                    id, campaign_id, category, name, tags_json,
                    file_path, thumbnail_path, default_width_cells,
                    default_height_cells, chroma_key_color, bg_tolerance,
                    created_at, updated_at
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)"#,
            )
            .bind(&id)
            .bind(&input.campaign_id)
            .bind(&input.category)
            .bind(&clean_name)
            .bind(&tags_json)
            .bind(&processed.file_path)
            .bind(&processed.thumbnail_path)
            .bind(1i32)
            .bind(1i32)
            .bind(None::<String>)
            .bind(0.15f64)
            .bind(&now)
            .bind(&now)
            .execute(&self.repo.pool.inner)
            .await?;

            results.push(crate::application::combat_asset::dto::ImportCombatAssetResultDto {
                asset_id: id,
                name: clean_name,
                category: input.category.clone(),
                file_path: processed.file_path,
                thumbnail_path: processed.thumbnail_path,
                success: true,
                error: None,
            });
            imported_count += 1;
        }

        Ok(crate::application::combat_asset::dto::BatchImportCombatAssetsResponse {
            results,
            imported_count,
            failed_count,
        })
    }

    /// Remove fundo sólido por cor de borda (chroma key / flood-fill simplificado).
    /// Amostra a cor dos cantos da imagem e aplica transparência com feathering.
    fn remove_solid_background(&self, image_bytes: &[u8]) -> Result<Vec<u8>, AppError> {
        use image::GenericImageView;

        let img = image::load_from_memory(image_bytes)
            .map_err(|e| AppError::Infrastructure(format!("falha ao carregar imagem: {e}")))?;
        let (width, height) = img.dimensions();

        // Amostra os 4 cantos para determinar a cor de fundo
        let corner_samples = [
            img.get_pixel(0, 0),
            img.get_pixel(width - 1, 0),
            img.get_pixel(0, height - 1),
            img.get_pixel(width - 1, height - 1),
        ];

        // Calcula a cor média dos cantos
        let avg_r = corner_samples.iter().map(|p| p[0] as u32).sum::<u32>() / 4;
        let avg_g = corner_samples.iter().map(|p| p[1] as u32).sum::<u32>() / 4;
        let avg_b = corner_samples.iter().map(|p| p[2] as u32).sum::<u32>() / 4;
        let bg_color = image::Rgba([avg_r as u8, avg_g as u8, avg_b as u8, 255]);

        let tolerance: u8 = 30; // tolerância padrão para detecção de cor de fundo

        // Converte para RGBA e aplica máscara de transparência
        let mut img = img.to_rgba8();
        for y in 0..height {
            for x in 0..width {
                let pixel = img.get_pixel(x, y);
                let dr = pixel[0] as i32 - avg_r as i32;
                let dg = pixel[1] as i32 - avg_g as i32;
                let db = pixel[2] as i32 - avg_b as i32;
                let distance = (dr * dr + dg * dg + db * db) as f32;
                let max_distance = (255.0 * 255.0 * 3.0) as f32;
                let alpha_factor = 1.0 - (distance as f32 / max_distance).clamp(0.0, 1.0);
                let alpha = (alpha_factor * 255.0) as u8;
                if alpha < 10 {
                    // Pixel é cor de fundo, torna totalmente transparente
                    img.put_pixel(x, y, image::Rgba([pixel[0], pixel[1], pixel[2], 0]));
                } else if alpha < 200 {
                    // Pixel está na borda, aplica feathering
                    img.put_pixel(x, y, image::Rgba([pixel[0], pixel[1], pixel[2], alpha]));
                }
            }
        }

        let mut buf = Vec::new();
        let mut cursor = std::io::Cursor::new(&mut buf);
        img.write_to(&mut cursor, ImageFormat::WebP)
            .map_err(|e| AppError::Infrastructure(format!("falha ao codificar WebP: {e}")))?;

        Ok(buf)
    }

    /// Infere o nome limpo do ativo a partir do nome do arquivo.
    fn infer_clean_name(&self, file_stem: &str) -> String {
        let name = file_stem.split('.').next().unwrap_or(file_stem);
        let name = name.replace('_', " ").replace('-', " ");
        let cleaned: String = name
            .split_whitespace()
            .map(|w| {
                let mut c = w.chars();
                match c.next() {
                    None => String::new(),
                    Some(f) => f.to_uppercase().collect::<String>() + c.collect::<String>(),
                }
            })
            .collect::<Vec<_>>()
            .join(" ");
        cleaned
    }
}
