// ============================================================================
// DungeonMaster — Servidor Live (Passo 32/50)
// Servidor HTTP/WebSocket embutido (Axum + Tokio Tungstenite) para transmissão
// remota da batalha ativa aos navegadores dos jogadores (Modo Live / VTT).
// ============================================================================

pub mod broadcaster;
pub mod protocol;
pub mod sanitizer;
pub mod server;

#[cfg(test)]
mod sanitizer_tests;

/// Marcador de módulo de infraestrutura `live_server`.
pub struct LiveServerModule;

impl crate::domain::DomainModule for LiveServerModule {
    fn name(&self) -> &'static str {
        "live_server"
    }
}
