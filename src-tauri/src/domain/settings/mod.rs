// ============================================================================
// DungeonMaster — Domínio de Configurações (Passo 39/50)
// Entidades puras, Value Objects e traços de repositório para o módulo de
// configurações globais da aplicação (preferências, atalhos, garbage collector
// de mídia órfã).
// ============================================================================

use serde::{Deserialize, Serialize};

/// Qualidade de renderização de gráficos (afeta Fog of War, sombras, partículas).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum GraphicsQuality {
    Low,
    Medium,
    High,
}

impl Default for GraphicsQuality {
    fn default() -> Self {
        GraphicsQuality::High
    }
}

impl GraphicsQuality {
    pub fn label(self) -> &'static str {
        match self {
            GraphicsQuality::Low => "Baixa",
            GraphicsQuality::Medium => "Média",
            GraphicsQuality::High => "Alta",
        }
    }
}

/// Alvo de FPS para renderização WebGL/PixiJS.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TargetFps {
    Fps30,
    Fps60,
    Fps120,
}

impl Default for TargetFps {
    fn default() -> Self {
        TargetFps::Fps60
    }
}

impl TargetFps {
    pub fn label(self) -> &'static str {
        match self {
            TargetFps::Fps30 => "30 FPS",
            TargetFps::Fps60 => "60 FPS",
            TargetFps::Fps120 => "120 FPS",
        }
    }
}

/// Escala de interface do usuário.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum UiScale {
    P90,
    P100,
    P110,
    P120,
}

impl Default for UiScale {
    fn default() -> Self {
        UiScale::P100
    }
}

impl UiScale {
    pub fn label(self) -> &'static str {
        match self {
            UiScale::P90 => "90%",
            UiScale::P100 => "100%",
            UiScale::P110 => "110%",
            UiScale::P120 => "120%",
        }
    }
}

/// Configurações globais da aplicação (persistidas em app_settings.json).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    /// Porta TCP padrão do servidor Axum (Modo Live).
    pub live_default_port: u16,
    /// Limite padrão de movimento por turno (unidades/quadrados).
    pub live_default_max_movement: f32,
    /// Tenta criar túnel reverso público automaticamente ao iniciar o Live.
    pub live_auto_tunnel: bool,
    /// Taxa de quadros alvo para renderização WebGL/PixiJS.
    pub graphics_target_fps: TargetFps,
    /// Qualidade de renderização do Fog of War e sombras dinâmicas.
    pub graphics_fog_quality: GraphicsQuality,
    /// Habilita animações de combate (Floating Combat Text, shakes, etc.).
    pub graphics_enable_combat_animations: bool,
    /// Debounce do autosave (milissegundos).
    pub autosave_debounce_ms: u32,
    /// Mapeamento de ações para combinações de teclas (ex: "undo" => "Ctrl+Z").
    pub custom_hotkeys: std::collections::HashMap<String, String>,
    /// Escala da interface do usuário.
    pub ui_scale: UiScale,
}

impl Default for AppSettings {
    fn default() -> Self {
        let mut hotkeys = std::collections::HashMap::new();
        hotkeys.insert("undo".to_string(), "Ctrl+Z".to_string());
        hotkeys.insert("redo".to_string(), "Ctrl+Y".to_string());
        hotkeys.insert("next_turn".to_string(), "Space".to_string());
        hotkeys.insert("measure".to_string(), "R".to_string());
        hotkeys.insert("damage".to_string(), "D".to_string());
        hotkeys.insert("heal".to_string(), "H".to_string());
        hotkeys.insert("toggle_fullscreen".to_string(), "F11".to_string());
        hotkeys.insert("toggle_sidebar".to_string(), "Ctrl+\\".to_string());
        hotkeys.insert("command_palette".to_string(), "Ctrl+K".to_string());

        Self {
            live_default_port: 8765,
            live_default_max_movement: 9.0,
            live_auto_tunnel: false,
            graphics_target_fps: TargetFps::Fps60,
            graphics_fog_quality: GraphicsQuality::High,
            graphics_enable_combat_animations: true,
            autosave_debounce_ms: 1000,
            custom_hotkeys: hotkeys,
            ui_scale: UiScale::P100,
        }
    }
}

/// Resultado da varredura de mídia órfã (dry run ou execução real).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrphanMediaScanResult {
    /// Número de arquivos órfãos encontrados.
    pub orphan_count: u32,
    /// Espaço recuperável em bytes (dry run) ou recuperado (execução real).
    pub bytes_recoverable: u64,
    /// Lista dos caminhos de arquivos órfãos.
    pub orphan_paths: Vec<String>,
}

/// Comando: aplicar configurações globais.
#[derive(Debug, Clone, Deserialize)]
pub struct ApplySettingsCommand {
    pub settings: AppSettings,
}

/// Resposta: configurações aplicadas.
#[derive(Debug, Clone, Serialize)]
pub struct ApplySettingsResponse {
    pub success: bool,
    pub message: String,
}

/// Comando: obter configurações atuais.
#[derive(Debug, Clone, Deserialize)]
pub struct GetSettingsCommand {}

/// Resposta: configurações atuais.
#[derive(Debug, Clone, Serialize)]
pub struct GetSettingsResponse {
    pub settings: AppSettings,
}

/// Comando: escanear mídia órfã.
#[derive(Debug, Clone, Deserialize)]
pub struct ScanOrphanMediaCommand {
    /// Se true, apenas lista arquivos órfãos sem removê-los.
    pub dry_run: bool,
}

/// Resposta: resultado da varredura de mídia órfã.
#[derive(Debug, Clone, Serialize)]
pub struct ScanOrphanMediaResponse {
    pub success: bool,
    pub result: Option<OrphanMediaScanResult>,
    pub message: String,
}

/// Comando: abrir pasta de dados no explorador de arquivos.
#[derive(Debug, Clone, Deserialize)]
pub struct OpenDataFolderCommand {}

/// Resposta: pasta aberta.
#[derive(Debug, Clone, Serialize)]
pub struct OpenDataFolderResponse {
    pub success: bool,
    pub path: String,
    pub message: String,
}

/// Marcador DDD do módulo `settings`.
pub struct SettingsModule;

impl crate::domain::DomainModule for SettingsModule {
    fn name(&self) -> &'static str {
        "settings"
    }
}