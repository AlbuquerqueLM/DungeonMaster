// ============================================================================
// DungeonMaster — Gerador de Tiles de Mapa (Passo 17/50)
// Fatiamento piramidal de imagens gigantescas (mapas mundi/regionais) em
// blocos de 1024x1024 WebP para renderização WebGL sem exceder
// MAX_TEXTURE_SIZE da GPU.
// ============================================================================

use crate::error::AppError;
use image::imageops::FilterType;
use image::{DynamicImage, GenericImageView, ImageFormat};
use std::io::Cursor;
use std::path::{Path, PathBuf};

/// Tamanho de cada tile gerado (WebGL-safe: abaixo do MAX_TEXTURE_SIZE típico
// de 4096x4096 / 8192x8192).
pub const TILE_SIZE: u32 = 1024;

/// Limite acima do qual a imagem é automaticamente fatiada em tiles.
pub const TILE_THRESHOLD: u32 = 2048;

/// Resultado do fatiamento de um mapa em tiles.
#[derive(Debug, Clone)]
pub struct TileMapResult {
    pub map_id: String,
    pub tile_dir: String,           // diretório contendo os tiles (relativo ao app data)
    pub thumbnail_path: String,     // caminho do thumbnail gerado
    pub cols: u32,                  // número de colunas de tiles
    pub rows: u32,                  // número de linhas de tiles
    pub tile_size: u32,             // tamanho do tile (1024)
    pub total_width_px: u32,        // largura original da imagem
    pub total_height_px: u32,       // altura original da imagem
}

/// Gerador de tiles piramidal para mapas de altíssima resolução.
#[derive(Debug, Clone)]
pub struct MapTileGenerator {
    maps_dir: PathBuf,
    thumbnails_dir: PathBuf,
}

impl MapTileGenerator {
    pub fn new(app_data_dir: &Path) -> Self {
        Self {
            maps_dir: app_data_dir.join("media").join("maps"),
            thumbnails_dir: app_data_dir.join("media").join("thumbnails"),
        }
    }

    /// Fatia uma imagem de mapa em tiles de 1024x1024 WebP e gera um thumbnail.
    ///
    /// Se a imagem não exceder `TILE_THRESHOLD` em nenhuma dimensão, é salva como
    /// um único tile (col=0, row=0) sem subdivisão.
    pub fn tile_map_image(
        &self,
        map_id: &str,
        image_bytes: &[u8],
    ) -> Result<TileMapResult, AppError> {
        let mut img = image::load_from_memory(image_bytes)
            .map_err(|e| AppError::Infrastructure(format!("falha ao carregar imagem do mapa: {e}")))?;
        let (width, height) = img.dimensions();

        // Diretório de tiles deste mapa.
        let tile_dir = self.maps_dir.join(map_id).join("tiles");
        std::fs::create_dir_all(&tile_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar diretório de tiles: {e}")))?;

        // Diretório de thumbnails.
        std::fs::create_dir_all(&self.thumbnails_dir)
            .map_err(|e| AppError::Infrastructure(format!("falha ao criar diretório de thumbnails: {e}")))?;

        let (cols, rows) = if width > TILE_THRESHOLD || height > TILE_THRESHOLD {
            let cols = width.div_ceil(TILE_SIZE);
            let rows = height.div_ceil(TILE_SIZE);
            self.save_tiles(&mut img, &tile_dir, map_id, cols, rows)?;
            (cols, rows)
        } else {
            // Imagem pequena: um único tile.
            let tile_path = tile_dir.join("tile_0_0.webp");
            self.save_tile_patch(&mut img, 0, 0, width, height, &tile_path)?;
            (1, 1)
        };

        // Gera thumbnail (máx. 512x512 preservando proporção).
        let thumbnail_path = self.thumbnails_dir.join(format!("{map_id}_thumb.webp"));
        let thumb = img.resize(512, 512, FilterType::Lanczos3);
        let mut buf = Vec::new();
        let mut cursor = Cursor::new(&mut buf);
        thumb
            .write_to(&mut cursor, ImageFormat::WebP)
            .map_err(|e| AppError::Infrastructure(format!("falha ao gerar thumbnail do mapa: {e}")))?;
        std::fs::write(&thumbnail_path, &buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao salvar thumbnail do mapa: {e}")))?;

        Ok(TileMapResult {
            map_id: map_id.to_string(),
            tile_dir: tile_dir.to_string_lossy().to_string(),
            thumbnail_path: thumbnail_path.to_string_lossy().to_string(),
            cols,
            rows,
            tile_size: TILE_SIZE,
            total_width_px: width,
            total_height_px: height,
        })
    }

    /// Salva cada tile da grade como arquivo WebP separado.
    fn save_tiles(
        &self,
        img: &mut DynamicImage,
        tile_dir: &Path,
        _map_id: &str,
        cols: u32,
        rows: u32,
    ) -> Result<(), AppError> {
        for row in 0..rows {
            for col in 0..cols {
                let left = col * TILE_SIZE;
                let top = row * TILE_SIZE;
                let right = (left + TILE_SIZE).min(img.width());
                let bottom = (top + TILE_SIZE).min(img.height());
                if right <= left || bottom <= top {
                    continue;
                }
                let tile_path = tile_dir.join(format!("tile_{col}_{row}.webp"));
                self.save_tile_patch(img, left, top, right - left, bottom - top, &tile_path)?;
            }
        }
        Ok(())
    }

    /// Recorta um retângulo da imagem e salva como WebP.
    #[allow(clippy::too_many_arguments)]
    fn save_tile_patch(
        &self,
        img: &mut DynamicImage,
        left: u32,
        top: u32,
        tile_w: u32,
        tile_h: u32,
        out_path: &Path,
    ) -> Result<(), AppError> {
        let patch = img.crop(left, top, tile_w, tile_h);
        let mut buf = Vec::new();
        let mut cursor = Cursor::new(&mut buf);
        patch
            .write_to(&mut cursor, ImageFormat::WebP)
            .map_err(|e| AppError::Infrastructure(format!("falha ao codificar tile WebP: {e}")))?;
        std::fs::write(out_path, &buf)
            .map_err(|e| AppError::Infrastructure(format!("falha ao salvar tile do mapa: {e}")))?;
        Ok(())
    }

    /// Remove todos os tiles e o thumbnail de um mapa (útil ao substituir imagem).
    pub fn cleanup_map_tiles(&self, map_id: &str) -> Result<(), AppError> {
        let tile_dir = self.maps_dir.join(map_id).join("tiles");
        if tile_dir.exists() {
            for entry in std::fs::read_dir(&tile_dir)
                .map_err(|e| AppError::Infrastructure(format!("falha ao ler diretório de tiles: {e}")))?
            {
                let entry = entry.map_err(|e| AppError::Infrastructure(format!("falha na leitura de tile: {e}")))?;
                let _ = std::fs::remove_file(entry.path());
            }
            let _ = std::fs::remove_dir(&tile_dir);
        }
        let map_dir = self.maps_dir.join(map_id);
        if map_dir.exists() {
            let _ = std::fs::remove_dir(&map_dir);
        }
        let thumbnail_path = self.thumbnails_dir.join(format!("{map_id}_thumb.webp"));
        if thumbnail_path.exists() {
            let _ = std::fs::remove_file(&thumbnail_path);
        }
        Ok(())
    }

    /// Caminho esperado de um tile específico.
    pub fn tile_path(tile_dir: &str, col: u32, row: u32) -> PathBuf {
        Path::new(tile_dir).join(format!("tile_{col}_{row}.webp"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::infrastructure::storage::StorageManager;

    #[test]
    fn test_tile_map_small_image_single_tile() {
        let sm = StorageManager::new().unwrap();
        let gen = MapTileGenerator::new(&sm.app_data_dir);
        // Imagem 500x500 (abaixo do threshold) -> 1 tile.
        let img = image::ImageBuffer::new(500, 500);
        let dyn_img = DynamicImage::ImageRgba8(img);
        let mut buf = Vec::new();
        let mut cursor = Cursor::new(&mut buf);
        dyn_img.write_to(&mut cursor, ImageFormat::WebP).unwrap();
        let bytes = cursor.into_inner();

        let result = gen.tile_map_image("map_small_test", &bytes).unwrap();
        assert_eq!(result.cols, 1);
        assert_eq!(result.rows, 1);
        assert_eq!(result.total_width_px, 500);
        assert_eq!(result.total_height_px, 500);
        let _ = gen.cleanup_map_tiles("map_small_test");
    }

    #[test]
    fn test_tile_map_large_image_multi_tile() {
        let sm = StorageManager::new().unwrap();
        let gen = MapTileGenerator::new(&sm.app_data_dir);
        // Imagem 3000x2000 (acima do threshold) -> 3x2 tiles.
        let img = image::ImageBuffer::new(3000, 2000);
        let dyn_img = DynamicImage::ImageRgba8(img);
        let mut buf = Vec::new();
        let mut cursor = Cursor::new(&mut buf);
        dyn_img.write_to(&mut cursor, ImageFormat::WebP).unwrap();
        let bytes = cursor.into_inner();

        let result = gen.tile_map_image("map_large_test", &bytes).unwrap();
        assert_eq!(result.cols, 3);
        assert_eq!(result.rows, 2);
        assert_eq!(result.total_width_px, 3000);
        assert_eq!(result.total_height_px, 2000);
        // Verifica que todos os tiles existem.
        for row in 0..result.rows {
            for col in 0..result.cols {
                let path = MapTileGenerator::tile_path(&result.tile_dir, col, row);
                assert!(path.exists(), "tile {col}_{row} ausente");
            }
        }
        let _ = gen.cleanup_map_tiles("map_large_test");
    }

    #[test]
    fn test_tile_path_format() {
        let path = MapTileGenerator::tile_path("/media/maps/map1/tiles", 2, 5);
        let name = path.file_name().unwrap().to_string_lossy();
        assert_eq!(name, "tile_2_5.webp");
    }
}
