// ============================================================================
// DungeonMaster — Entry Point Tauri (Passo 49/50)
// Versão mínima funcional para geração do instalador .exe NSIS
// ============================================================================

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::generate_context;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let _window = tauri::Window::builder(app, "main")
                .title("DungeonMaster — VTT")
                .inner_size(1200.0, 800.0)
                .resizable(true)
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
