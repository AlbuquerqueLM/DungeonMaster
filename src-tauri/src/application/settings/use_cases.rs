// ============================================================================
// DungeonMaster — Casos de Uso de Configurações (Passo 39/50)
// Orquestração sobre SettingsRepository e MediaGarbageCollectorService.
// ============================================================================

use crate::application::settings::dto::{
    ApplySettingsCommandDto, ApplySettingsResponseDto, GetSettingsCommandDto,
    GetSettingsResponseDto, OpenDataFolderCommandDto, OpenDataFolderResponseDto,
    ScanOrphanMediaCommandDto, ScanOrphanMediaResponseDto,
};
use crate::infrastructure::database::DatabasePool;
use crate::infrastructure::settings::MediaGarbageCollectorService;
use crate::infrastructure::settings::SettingsRepository;
use crate::infrastructure::storage::StorageManager;
use crate::error::AppError;
use std::sync::Arc;

/// Caso de uso: aplicar configurações globais.
pub struct ApplySettingsUseCase {
    repo: SettingsRepository,
}

impl ApplySettingsUseCase {
    pub fn new(repo: SettingsRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ApplySettingsCommandDto,
    ) -> Result<ApplySettingsResponseDto, AppError> {
        // Converte DTO para comando de domínio.
        let domain_command = crate::domain::settings::ApplySettingsCommand {
            settings: crate::domain::settings::AppSettings {
                live_default_port: input.settings.live_default_port,
                live_default_max_movement: input.settings.live_default_max_movement,
                live_auto_tunnel: input.settings.live_auto_tunnel,
                graphics_target_fps: match input.settings.graphics_target_fps {
                    crate::application::settings::dto::TargetFpsDto::Fps30 =>
                        crate::domain::settings::TargetFps::Fps30,
                    crate::application::settings::dto::TargetFpsDto::Fps60 =>
                        crate::domain::settings::TargetFps::Fps60,
                    crate::application::settings::dto::TargetFpsDto::Fps120 =>
                        crate::domain::settings::TargetFps::Fps120,
                },
                graphics_fog_quality: match input.settings.graphics_fog_quality {
                    crate::application::settings::dto::GraphicsQualityDto::Low =>
                        crate::domain::settings::GraphicsQuality::Low,
                    crate::application::settings::dto::GraphicsQualityDto::Medium =>
                        crate::domain::settings::GraphicsQuality::Medium,
                    crate::application::settings::dto::GraphicsQualityDto::High =>
                        crate::domain::settings::GraphicsQuality::High,
                },
                graphics_enable_combat_animations: input.settings.graphics_enable_combat_animations,
                autosave_debounce_ms: input.settings.autosave_debounce_ms,
                custom_hotkeys: input.settings.custom_hotkeys,
                ui_scale: match input.settings.ui_scale {
                    crate::application::settings::dto::UiScaleDto::P90 =>
                        crate::domain::settings::UiScale::P90,
                    crate::application::settings::dto::UiScaleDto::P100 =>
                        crate::domain::settings::UiScale::P100,
                    crate::application::settings::dto::UiScaleDto::P110 =>
                        crate::domain::settings::UiScale::P110,
                    crate::application::settings::dto::UiScaleDto::P120 =>
                        crate::domain::settings::UiScale::P120,
                },
            },
        };
        self.repo.apply_settings(domain_command).await.map(|r| {
            ApplySettingsResponseDto {
                success: r.success,
                message: r.message,
            }
        })
    }
}

/// Caso de uso: obter configurações atuais.
pub struct GetSettingsUseCase {
    repo: SettingsRepository,
}

impl GetSettingsUseCase {
    pub fn new(repo: SettingsRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        _input: GetSettingsCommandDto,
    ) -> Result<GetSettingsResponseDto, AppError> {
        self.repo.get_settings(crate::domain::settings::GetSettingsCommand {}).await.map(|r| {
            GetSettingsResponseDto {
                settings: r.settings.into(),
            }
        })
    }
}

/// Caso de uso: abrir pasta de dados.
pub struct OpenDataFolderUseCase {
    repo: SettingsRepository,
}

impl OpenDataFolderUseCase {
    pub fn new(repo: SettingsRepository) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        _input: OpenDataFolderCommandDto,
    ) -> Result<OpenDataFolderResponseDto, AppError> {
        self.repo.open_data_folder(crate::domain::settings::OpenDataFolderCommand {}).await.map(|r| {
            OpenDataFolderResponseDto {
                success: r.success,
                path: r.path,
                message: r.message,
            }
        })
    }
}

/// Caso de uso: escanear/limpar mídia órfã.
pub struct ScanOrphanMediaUseCase {
    gc: MediaGarbageCollectorService,
}

impl ScanOrphanMediaUseCase {
    pub fn new(storage: Arc<crate::infrastructure::storage::StorageManager>, db: Arc<DatabasePool>) -> Self {
        Self { gc: MediaGarbageCollectorService::new(storage, db) }
    }

    pub async fn execute(
        &self,
        input: ScanOrphanMediaCommandDto,
    ) -> Result<ScanOrphanMediaResponseDto, AppError> {
        self.gc.scan_and_clean(input.dry_run).await.map(|r| {
            ScanOrphanMediaResponseDto {
                success: r.success,
                result: r.result,
                message: r.message,
            }
        })
    }
}