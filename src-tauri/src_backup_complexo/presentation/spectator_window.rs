// ============================================================================
// DungeonMaster — Comandos IPC de Visão do Espectador (Passo 34/50)
// Gerenciamento da janela secundária WebviewWindow (TV / segundo monitor)
// e controle do estado de projeção ao vivo.
// ============================================================================

use crate::app_state::AppState;
use crate::error::AppError;
use serde::{Deserialize, Serialize};
use tauri::Manager;
use tauri::WebviewWindowBuilder;
use tauri::WebviewUrl;

/// Cena ativa projeção na tela do espectador.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ProjectionScene {
    /// Espelha automaticamente a tela do narrador (Mapa Mundi, Regional ou Batalha Atual).
    AutoFollowGm,
    /// Tela de espera / capa da campanha em tela cheia.
    LockedCover,
    /// Mapa Mundi.
    WorldMap,
    /// Mapa Regional específico.
    RegionalMap { map_id: String },
    /// Batalha Ativa.
    ActiveBattle,
}

impl Default for ProjectionScene {
    fn default() -> Self {
        ProjectionScene::AutoFollowGm
    }
}

/// Configuração de projeção ao vivo compartilhada com Janela do Espectador
/// e navegadores dos jogadores (via WebSocket do Passo 33).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveProjectionConfigDto {
    /// Cena atualmente projetada.
    pub active_scene: ProjectionScene,
    /// Sincronizar zoom/pan da câmera do narrador.
    pub sync_gm_camera: bool,
    /// Exibir fila de iniciativa no topo da tela do espectador.
    pub show_initiative_bar: bool,
    /// Política de exibição de vida dos inimigos.
    pub enemy_hp_visibility: String, // 'HIDDEN' | 'HEALTH_STATUS_BAR_ONLY' | 'EXACT_NUMBERS'
}

impl Default for LiveProjectionConfigDto {
    fn default() -> Self {
        Self {
            active_scene: ProjectionScene::default(),
            sync_gm_camera: false,
            show_initiative_bar: true,
            enemy_hp_visibility: "HEALTH_STATUS_BAR_ONLY".to_string(),
        }
    }
}

/// Comando: abrir janela secundária do espectador.
#[derive(Debug, Clone, Deserialize)]
pub struct OpenSpectatorWindowCommand {
    /// Índice do monitor de destino (opcional). Se None, usa o monitor primário.
    pub target_monitor_index: Option<usize>,
    /// Iniciar já em modo tela cheia.
    pub fullscreen: bool,
}

/// Resposta: abrir janela do espectador.
#[derive(Debug, Clone, Serialize)]
pub struct OpenSpectatorWindowResponse {
    pub success: bool,
    pub window_label: String,
    pub message: String,
}

/// Comando: fechar janela do espectador.
#[derive(Debug, Clone, Deserialize)]
pub struct CloseSpectatorWindowCommand {}

/// Resposta: fechar janela do espectador.
#[derive(Debug, Clone, Serialize)]
pub struct CloseSpectatorWindowResponse {
    pub success: bool,
}

/// Comando: obter status da janela do espectador.
#[derive(Debug, Clone, Deserialize)]
pub struct GetSpectatorWindowStatusCommand {}

/// Resposta: status da janela do espectador.
#[derive(Debug, Clone, Serialize)]
pub struct GetSpectatorWindowStatusResponse {
    pub is_open: bool,
    pub monitor_index: Option<usize>,
    pub available_monitors: Vec<String>,
}

/// Comando: definir configuração de projeção ao vivo.
#[derive(Debug, Clone, Deserialize)]
pub struct SetLiveProjectionConfigCommand {
    pub projection_config: LiveProjectionConfigDto,
}

/// Resposta: definir configuração de projeção.
#[derive(Debug, Clone, Serialize)]
pub struct SetLiveProjectionConfigResponse {
    pub success: bool,
}

/// Estado interno da janela do espectador (guardado no AppState).
#[derive(Debug, Clone)]
pub struct SpectatorWindowState {
    pub monitor_index: Option<usize>,
    pub is_open: bool,
}

/// Comando IPC: abrir janela secundária do espectador.
#[tauri::command]
pub async fn open_spectator_window(
    state: tauri::AppHandle,
    input: OpenSpectatorWindowCommand,
) -> Result<OpenSpectatorWindowResponse, AppError> {
    let app_state = state.state::<AppState>();
    let mut spectator = app_state.spectator_window.lock().map_err(|e| {
        AppError::Infrastructure(format!("erro ao acessar estado do espectador: {e}"))
    })?;

    // Se já existe uma janela, traz para o foco.
    if spectator.is_open {
        if let Some(window) = state.get_webview_window("spectator-viewport") {
            let _ = window.set_focus();
            return Ok(OpenSpectatorWindowResponse {
                success: true,
                window_label: "spectator-viewport".to_string(),
                message: "janela do espectador já estava aberta; foco restaurado".to_string(),
            });
        }
    }

    let monitors = state.available_monitors();
    let monitor_count = monitors.len();

    // Valida índice de monitor.
    if let Some(idx) = input.target_monitor_index {
        if idx >= monitor_count {
            return Ok(OpenSpectatorWindowResponse {
                success: false,
                window_label: "spectator-viewport".to_string(),
                message: format!("monitor {idx} não disponível (apenas {monitor_count} monitores)"),
            });
        }
    }

    let mut builder = WebviewWindowBuilder::new(
        &state,
        "spectator-viewport",
        WebviewUrl::App("/spectator".into()),
    )
    .title("DungeonMaster — Visão do Espectador")
    .maximizable(true)
    .minimizable(true)
    .resizable(true);

    if input.fullscreen {
        builder = builder.fullscreen(true);
    }

    // Se houver monitor específico, move a janela para ele após criar.
    let target_monitor = input.target_monitor_index;
    let window = builder.build().map_err(|e| {
        AppError::Infrastructure(format!("erro ao criar janela do espectador: {e}"))
    })?;

    if let Some(idx) = target_monitor {
        if let Some(monitor) = monitors.get(idx) {
            let _ = window.set_fullscreen(false);
            let _ = window.set_focus();
            // Nota: WebviewWindowBuilder não tem set_monitor direto na API estável;
            // o posicionamento é feito pelo SO. Aqui registramos a escolha.
        }
    }

    spectator.is_open = true;
    spectator.monitor_index = input.target_monitor_index;

    Ok(OpenSpectatorWindowResponse {
        success: true,
        window_label: "spectator-viewport".to_string(),
        message: "janela do espectador aberta com sucesso".to_string(),
    })
}

/// Comando IPC: fechar janela do espectador.
#[tauri::command]
pub async fn close_spectator_window(
    state: tauri::AppHandle,
    _input: CloseSpectatorWindowCommand,
) -> Result<CloseSpectatorWindowResponse, AppError> {
    let app_state = state.state::<AppState>();
    let mut spectator = app_state.spectator_window.lock().map_err(|e| {
        AppError::Infrastructure(format!("erro ao acessar estado do espectador: {e}"))
    })?;

    if let Some(window) = state.get_webview_window("spectator-viewport") {
        let _ = window.close();
    }

    spectator.is_open = false;
    spectator.monitor_index = None;

    Ok(CloseSpectatorWindowResponse { success: true })
}

/// Comando IPC: obter status da janela do espectador.
#[tauri::command]
pub async fn get_spectator_window_status(
    state: tauri::AppHandle,
    _input: GetSpectatorWindowStatusCommand,
) -> Result<GetSpectatorWindowStatusResponse, AppError> {
    let app_state = state.state::<AppState>();
    let spectator = app_state.spectator_window.lock().map_err(|e| {
        AppError::Infrastructure(format!("erro ao acessar estado do espectador: {e}"))
    })?;

    let monitors = state.available_monitors();
    let available: Vec<String> = monitors
        .iter()
        .enumerate()
        .map(|(i, m)| format!("Monitor {} ({})", i + 1, m.name()))
        .collect();

    Ok(GetSpectatorWindowStatusResponse {
        is_open: spectator.is_open,
        monitor_index: spectator.monitor_index,
        available_monitors: available,
    })
}

/// Comando IPC: definir configuração de projeção ao vivo.
#[tauri::command]
pub async fn set_live_projection_state(
    state: tauri::AppHandle,
    input: SetLiveProjectionConfigCommand,
) -> Result<SetLiveProjectionConfigResponse, AppError> {
    // Emite evento Tauri para a janela do espectador (WebviewWindow) e para
    // navegadores dos jogadores (WebSocket do Passo 33 via battle_commands).
    let _ = state.emit(
        "live:projection_changed",
        serde_json::json!({
            "active_scene": input.projection_config.active_scene,
            "sync_gm_camera": input.projection_config.sync_gm_camera,
            "show_initiative_bar": input.projection_config.show_initiative_bar,
            "enemy_hp_visibility": input.projection_config.enemy_hp_visibility,
        }),
    );

    Ok(SetLiveProjectionConfigResponse { success: true })
}
