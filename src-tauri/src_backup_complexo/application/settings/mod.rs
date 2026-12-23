// ============================================================================
// DungeonMaster — Aplicação de Configurações (Passo 39/50)
// DTOs e casos de uso para o módulo de configurações globais.
// ============================================================================

pub mod dto;
pub mod use_cases;

/// Marcador DDD do módulo de aplicação `settings`.
pub struct SettingsApplicationModule;

impl crate::domain::DomainModule for SettingsApplicationModule {
    fn name(&self) -> &'static str {
        "settings"
    }
}