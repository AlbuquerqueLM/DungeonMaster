// ============================================================================
// DungeonMaster — Aplicação de Dados (Passo 40/50)
// DTOs e casos de uso para o motor de rolagem de dados.
// ============================================================================

pub mod dto;
pub mod use_cases;

/// Marcador DDD do módulo de aplicação `dice`.
pub struct DiceApplicationModule;

impl crate::domain::DomainModule for DiceApplicationModule {
    fn name(&self) -> &'static str {
        "dice"
    }
}