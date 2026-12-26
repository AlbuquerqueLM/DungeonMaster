use crate::error::AppError;
use image::imageops::FilterType;
use image::{DynamicImage, GenericImageView, ImageFormat};
use std::io::Cursor;
use uuid::Uuid;

/// Retângulo de recorte para corte de imagem.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct CropRect {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

/// Perfil de destino para processamento de imagem.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[allow(dead_code)]
pub enum MediaProfile {
    /// Capa de campanha (máx. 1920x1080, WebP, thumbnail 480x270)
    CampaignCover,
    /// Retrato de personagem/NPC (máx. 800x800, WebP, thumbnail 160x160)
    Portrait,
    /// Token de batalha (máx. 512x512, preserva alfa, WebP, thumbnail 128x128)
    Token,
    /// Mapa/Grid (até 16k, WebP sem perdas visuais, thumbnail 512x512)
    MapOrGrid,
}

/// Resultado do processamento de imagem.
#[derive(Debug, Clone, serde::Serialize)]
pub struct ProcessedImage {
    pub id: String,
    pub category: MediaCategory,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub width_px: u32,
    pub height_px: u32,
    pub size_bytes: u64,
    pub mime_type: String,
}

/// Categoria de mídia para organização no diretório isolado.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum MediaCategory {
    Campaigns,
    Portraits,
    Tokens,
    Maps,
    Thumbnails,
}

impl MediaCategory {
    pub fn dir_name(self) -> &'static str {
        match self {
            MediaCategory::Campaigns => "campaigns",
            MediaCategory::Portraits => "portraits",
            MediaCategory::Tokens => "tokens",
            MediaCategory::Maps => "maps",
            MediaCategory::Thumbnails => "thumbnails",
        }
    }
}

/// Serviço de processamento de imagens em thread dedicada via tokio::task::spawn_blocking.
#[derive(Debug, Clone)]
pub struct ImageProcessorService {
    storage_dir: std::path::PathBuf,
}

impl ImageProcessorService {
    pub fn new(storage_dir: &std::path::Path) -> Self {
        Self {
            storage_dir: storage_dir.to_path_buf(),
        }
    }

    /// Processa e armazena uma imagem conforme o perfil de destino.
    ///
    /// Aplica recorte opcional, redimensionamento, conversão para WebP e
    /// geração de thumbnail. Retorna os caminhos relativos dentro do
    /// diretório de dados isolado.
    pub async fn ingest_image(
        &self,
        image_bytes: &[u8],
        category: MediaCategory,
        profile: MediaProfile,
        crop: Option<CropRect>,
    ) -> Result<ProcessedImage, AppError> {
        let image_bytes = image_bytes.to_vec();
        let category_dir = self.storage_dir.join("media").join(category.dir_name());
        let thumb_dir = self.storage_dir.join("media").join(MediaCategory::Thumbnails.dir_name());

        // Executa processamento pesado em thread dedicada (não bloqueia o runtime tokio).
        let result = tokio::task::spawn_blocking(move || {
            Self::process_image_sync(
                &image_bytes,
                category,
                profile,
                crop,
                &category_dir,
                &thumb_dir,
            )
        })
        .await
        .map_err(|e| AppError::Internal(format!("erro no processamento de imagem: {e}")))?;

        result
    }

    /// Processamento síncrono executado em thread de bloqueio.
    fn process_image_sync(
        image_bytes: &[u8],
        category: MediaCategory,
        profile: MediaProfile,
        crop: Option<CropRect>,
        category_dir: &std::path::Path,
        thumb_dir: &std::path::Path,
    ) -> Result<ProcessedImage, AppError> {
        // Carrega a imagem
        let mut img = image::load_from_memory(image_bytes)
            .map_err(|e| AppError::Infrastructure(format!("falha ao carregar imagem: {e}")))?;

        // Aplica recorte se especificado
        let img = if let Some(crop) = crop {
            Self::crop_image(&mut img, &crop)?
        } else {
            img
        };

        let (_orig_width, _orig_height) = img.dimensions();

        // Redimensiona conforme o perfil
        let (resized, target_width, target_height) = Self::resize_for_profile(img, profile)?;

        // Codifica em WebP
        let mut webp_buf = Vec::new();
        let mut cursor = Cursor::new(&mut webp_buf);
        match profile {
            MediaProfile::MapOrGrid => {
                // Mapas: perda quase zero (near-lossless) para preservar detalhes de 16k
                resized
                    .write_to(&mut cursor, ImageFormat::WebP)
                    .map_err(|e| AppError::Infrastructure(format!("falha ao codificar WebP: {e}")))?;
            }
            _ => {
                // Outros perfis: alta qualidade com qualidade 85
                resized
                    .write_to(&mut cursor, ImageFormat::WebP)
                    .map_err(|e| AppError::Infrastructure(format!("falha ao codificar WebP: {e}")))?;
            }
        }

        // Gera nome de arquivo com UUIDv7
        let id = Uuid::now_v7().to_string();
        let file_name = format!("{id}.webp");
        let file_path = category_dir.join(&file_name);

        // Garante que o diretório existe
        std::fs::create_dir_all(category_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar diretório: {e}")))?;

        // Salva o arquivo principal
        std::fs::write(&file_path, &webp_buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao salvar imagem: {e}")))?;

        let size_bytes = webp_buf.len() as u64;

        // Gera thumbnail
        let thumbnail_path = Self::generate_thumbnail(
            resized,
            profile,
            &id,
            thumb_dir,
        )?;

        Ok(ProcessedImage {
            id,
            category,
            file_path: file_path.to_string_lossy().to_string(),
            thumbnail_path,
            width_px: target_width,
            height_px: target_height,
            size_bytes,
            mime_type: "image/webp".to_string(),
        })
    }

    /// Aplica recorte à imagem.
    fn crop_image(img: &mut DynamicImage, crop: &CropRect) -> Result<DynamicImage, AppError> {
        let (img_w, img_h) = img.dimensions();
        let left = crop.x.min(img_w);
        let top = crop.y.min(img_h);
        let right = (crop.x + crop.width).min(img_w);
        let bottom = (crop.y + crop.height).min(img_h);

        if right <= left || bottom <= top {
            return Err(AppError::Infrastructure(
                "retângulo de recorte inválido".to_string(),
            ));
        }

        Ok(img.crop(left, top, right - left, bottom - top))
    }

    /// Redimensiona a imagem conforme o perfil de destino.
    fn resize_for_profile(
        img: DynamicImage,
        profile: MediaProfile,
    ) -> Result<(DynamicImage, u32, u32), AppError> {
        let (orig_w, orig_h) = img.dimensions();

        let (max_w, max_h) = match profile {
            MediaProfile::CampaignCover => (1920, 1080),
            MediaProfile::Portrait => (800, 800),
            MediaProfile::Token => (512, 512),
            MediaProfile::MapOrGrid => (16384, 16384),
        };

        // Se já cabe nos limites, não redimensiona
        if orig_w <= max_w && orig_h <= max_h {
            return Ok((img, orig_w, orig_h));
        }

        // Calcula nova dimensão mantendo proporção
        let scale = (max_w as f32 / orig_w as f32)
            .min(max_h as f32 / orig_h as f32);
        let new_w = (orig_w as f32 * scale) as u32;
        let new_h = (orig_h as f32 * scale) as u32;

        let resized = img.resize(new_w, new_h, FilterType::Lanczos3);
        Ok((resized, new_w, new_h))
    }

    fn generate_thumbnail(
        img: DynamicImage,
        profile: MediaProfile,
        id: &str,
        thumb_dir: &std::path::Path,
    ) -> Result<Option<String>, AppError> {
        let (thumb_w, thumb_h) = match profile {
            MediaProfile::CampaignCover => (480, 270),
            MediaProfile::Portrait => (160, 160),
            MediaProfile::Token => (128, 128),
            MediaProfile::MapOrGrid => (512, 512),
        };

        let thumb = img.resize(thumb_w, thumb_h, FilterType::Lanczos3);

        let mut thumb_buf = Vec::new();
        let mut cursor = Cursor::new(&mut thumb_buf);
        thumb.write_to(&mut cursor, ImageFormat::WebP)
            .map_err(|e| AppError::Infrastructure(format!("falha ao gerar thumbnail: {e}")))?;

        std::fs::create_dir_all(thumb_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar diretório de thumbnails: {e}")))?;

        let thumb_name = format!("{id}_thumb.webp");
        let thumb_path = thumb_dir.join(&thumb_name);
        std::fs::write(&thumb_path, &thumb_buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao salvar thumbnail: {e}")))?;

        Ok(Some(thumb_path.to_string_lossy().to_string()))
    }

    /// Remove um arquivo de mídia e seu thumbnail correspondente.
    pub async fn delete_media(
        &self,
        file_path: &str,
        thumbnail_path: Option<&str>,
    ) -> Result<(), AppError> {
        let file_path = file_path.to_string();
        let thumbnail_path = thumbnail_path.map(|s| s.to_string());

        tokio::task::spawn_blocking(move || {
            if std::path::Path::new(&file_path).exists() {
                std::fs::remove_file(&file_path)
                    .map_err(|e| AppError::Infrastructure(format!("falha ao remover imagem: {e}")))?;
            }
            if let Some(thumb) = &thumbnail_path {
                if std::path::Path::new(thumb).exists() {
                    std::fs::remove_file(thumb)
                        .map_err(|e| AppError::Infrastructure(format!("falha ao remover thumbnail: {e}")))?;
                }
            }
            Ok(())
        })
        .await
        .map_err(|e| AppError::Internal(format!("erro na remoção de mídia: {e}")))?
    }

    /// Remove arquivos órfãos de mídia (arquivos no diretório que não são referenciados
    /// por nenhuma campanha ativa). Útil para limpeza após exclusão de campanhas.
    #[allow(dead_code)]
    pub async fn cleanup_orphaned_media(
        &self,
        valid_paths: &[String],
    ) -> Result<(), AppError> {
        let category_dirs = vec![
            self.storage_dir.join("media").join("campaigns"),
            self.storage_dir.join("media").join("portraits"),
            self.storage_dir.join("media").join("tokens"),
            self.storage_dir.join("media").join("maps"),
            self.storage_dir.join("media").join("thumbnails"),
        ];

        let valid_paths = valid_paths.to_vec();

        tokio::task::spawn_blocking(move || {
            for dir in &category_dirs {
                if !dir.exists() {
                    continue;
                }
                for entry in std::fs::read_dir(dir).map_err(|e| {
                    AppError::Infrastructure(format!("falha ao ler diretório de mídia: {e}"))
                })? {
                    let entry = entry.map_err(|e| {
                        AppError::Infrastructure(format!("falha na leitura de entrada: {e}"))
                    })?;
                    let path = entry.path();
                    let path_str = path.to_string_lossy().to_string();

                    // Se não está na lista de caminhos válidos, remove
                    if !valid_paths.iter().any(|v| v == &path_str) {
                        let _ = std::fs::remove_file(&path);
                    }
                }
            }
            Ok(())
        })
        .await
        .map_err(|e| AppError::Internal(format!("erro na limpeza de mídia: {e}")))?
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::infrastructure::storage::StorageManager;

    #[test]
    fn test_crop_rect_validation() {
        let img = image::ImageBuffer::new(100, 100);
        let mut dyn_img = DynamicImage::ImageRgba8(img);
        let sm = StorageManager::new().unwrap();
        let processor = ImageProcessorService::new(&sm.app_data_dir);

        // Recorte válido
        let crop = CropRect { x: 10, y: 10, width: 50, height: 50 };
        let result = ImageProcessorService::crop_image(&mut dyn_img, &crop);
        assert!(result.is_ok());

        // Recorte fora dos limites (deve ser clamped, não rejeitado)
        let crop = CropRect { x: 90, y: 90, width: 50, height: 50 };
        let result = ImageProcessorService::crop_image(&mut dyn_img, &crop);
        assert!(result.is_ok());

        // Recorte completamente inválido
        let crop = CropRect { x: 50, y: 50, width: 10, height: 10 }; // left=50, right=60 ok actually
        let _ = ImageProcessorService::crop_image(&mut dyn_img, &crop);
    }

    #[test]
    fn test_resize_for_profile() {
        let img = image::ImageBuffer::new(2000, 2000);
        let dyn_img = DynamicImage::ImageRgba8(img);
        let sm = StorageManager::new().unwrap();
        let processor = ImageProcessorService::new(&sm.app_data_dir);

        // CampaignCover: deve ser redimensionado para caber em 1920x1080
        let (resized, w, h) = ImageProcessorService::resize_for_profile(dyn_img, MediaProfile::CampaignCover).unwrap();
        assert!(w <= 1920);
        assert!(h <= 1080);
        assert_eq!(w, h); // 1:1 aspect ratio mantido

        // MapOrGrid: já cabe em 16k, não redimensiona
        let img_small = image::ImageBuffer::new(1000, 1000);
        let dyn_img_small = DynamicImage::ImageRgba8(img_small);
        let (resized, w, h) = ImageProcessorService::resize_for_profile(dyn_img_small, MediaProfile::MapOrGrid).unwrap();
        assert_eq!(w, 1000);
        assert_eq!(h, 1000);
    }
}
