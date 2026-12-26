// ============================================================================
// DungeonMaster — Aplicação de Live (Passo 32/50)
// DTOs e casos de uso para o servidor HTTP/WebSocket embutido (Modo Live).
// ============================================================================

pub mod dto;
pub mod use_cases;

/// Marcador DDD do módulo de aplicação `live`.
pub struct LiveApplicationModule;

impl crate::domain::DomainModule for LiveApplicationModule {
    fn name(&self) -> &'static str {
        "live"
    }
}
