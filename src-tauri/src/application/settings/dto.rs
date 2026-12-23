// ============================================================================
// DungeonMaster — DTOs de Configurações (Passo 39/50)
// Comandos e respostas serializados via serde para IPC de configurações.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::settings::{
    AppSettings, GraphicsQuality, GraphicsTargetFps as TargetFps, UiScale,
};

// Re-exporta tipos de domínio para conveniência.
pub use crate::domain::settings::{
    ApplySettingsCommand, ApplySettingsResponse, GetSettingsCommand, GetSettingsResponse,
    OpenDataFolderCommand, OpenDataFolderResponse, ScanOrphanMediaCommand,
    ScanOrphanMediaResponse,
};

/// Converte GraphicsQuality do domínio para string serializável.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum GraphicsQualityDto {
    Low,
    Medium,
    High,
}

impl From<GraphicsQuality> for GraphicsQualityDto {
    fn from(q: GraphicsQuality) -> Self {
        match q {
            GraphicsQuality::Low => GraphicsQualityDto::Low,
            GraphicsQuality::Medium => GraphicsQualityDto::Medium,
            GraphicsQuality::High => GraphicsQualityDto::High,
        }
    }
}

/// Converte TargetFps do domínio para string serializável.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum TargetFpsDto {
    Fps30,
    Fps60,
    Fps120,
}

impl From<TargetFps> for TargetFpsDto {
    fn from(f: TargetFps) -> Self {
        match f {
            TargetFps::Fps30 => TargetFpsDto::Fps30,
            TargetFps::Fps60 => TargetFpsDto::Fps60,
            TargetFps::Fps120 => TargetFpsDto::Fps120,
        }
    }
}

/// Converte UiScale do domínio para string serializável.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum UiScaleDto {
    P90,
    P100,
    P110,
    P120,
}

impl From<UiScale> for UiScaleDto {
    fn from(s: UiScale) -> Self {
        match s {
            UiScale::P90 => UiScaleDto::P90,
            UiScale::P100 => UiScaleDto::P100,
            UiScale::P110 => UiScaleDto::P110,
            UiScale::P120 => UiScaleDto::P120,
        }
    }
}

/// DTO de configurações globais para exposição no frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettingsDto {
    pub live_default_port: u16,
    pub live_default_max_movement: f32,
    pub live_auto_tunnel: bool,
    pub graphics_target_fps: TargetFpsDto,
    pub graphics_fog_quality: GraphicsQualityDto,
    pub graphics_enable_combat_animations: bool,
    pub autosave_debounce_ms: u32,
    pub custom_hotkeys: std::collections::HashMap<String, String>,
    pub ui_scale: UiScaleDto,
}

impl From<AppSettings> for AppSettingsDto {
    fn from(s: AppSettings) -> Self {
        Self {
            live_default_port: s.live_default_port,
            live_default_max_movement: s.live_default_max_movement,
            live_auto_tunnel: s.live_auto_tunnel,
            graphics_target_fps: s.graphics_target_fps.into(),
            graphics_fog_quality: s.graphics_fog_quality.into(),
            graphics_enable_combat_animations: s.graphics_enable_combat_animations,
            autosave_debounce_ms: s.autosave_debounce_ms,
            custom_hotkeys: s.custom_hotkeys,
            ui_scale: s.ui_scale.into(),
        }
    }
}

/// Comando: aplicar configurações globais (recebido do frontend via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct ApplySettingsCommandDto {
    pub settings: AppSettingsDto,
}

/// Resposta: configurações aplicadas.
#[derive(Debug, Clone, Serialize)]
pub struct ApplySettingsResponseDto {
    pub success: bool,
    pub message: String,
}

/// Comando: obter configurações atuais.
#[derive(Debug, Clone, Deserialize)]
pub struct GetSettingsCommandDto {}

/// Resposta: configurações atuais.
#[derive(Debug, Clone, Serialize)]
pub struct GetSettingsResponseDto {
    pub settings: AppSettingsDto,
}

/// Comando: abrir pasta de dados.
#[derive(Debug, Clone, Deserialize)]
pub struct OpenDataFolderCommandDto {}

/// Resposta: pasta aberta.
#[derive(Debug, Clone, Serialize)]
pub struct OpenDataFolderResponseDto {
    pub success: bool,
    pub path: String,
    pub message: String,
}

/// Comando: escanear/limpar mídia órfã.
#[derive(Debug, Clone, Deserialize)]
pub struct ScanOrphanMediaCommandDto {
    pub dry_run: bool,
}

/// Resposta: resultado da varredura de mídia órfã.
#[derive(Debug, Clone, Serialize)]
pub struct ScanOrphanMediaResponseDto {
    pub success: bool,
    pub result: Option<crate::domain::settings::OrphanMediaScanResult>,
    pub message: String,
}