pub mod campaign;
pub mod combat;
pub mod cartography;
pub mod live_session;
pub mod rule_system;
pub mod narration;
pub mod quest;
pub mod spreadsheet;
pub mod character_sheet;

pub mod health;

/// Trait marcador para módulos de domínio (DDD). Reservado para acoplamento futuro.
#[allow(dead_code)]
pub trait DomainModule {
    fn name(&self) -> &'static str;
}

/// Registro dos módulos de domínio disponíveis.
///
/// Mantido ativo para evitar código morto enquanto os módulos ainda não são
/// totalmente consumidos pelos casos de uso das próximas etapas.
pub fn domain_modules() -> Vec<&'static str> {
    vec![
        campaign::CampaignModule.name(),
        combat::CombatModule.name(),
        cartography::CartographyModule.name(),
        live_session::LiveSessionModule.name(),
        rule_system::RuleSystemModule.name(),
        narration::NarrationModule.name(),
        quest::QuestModule.name(),
        spreadsheet::SpreadsheetModule.name(),
        character_sheet::CharacterSheetModule.name(),
    ]
}
