#![allow(dead_code)]

use crate::domain::rule_system::{
    add_2e::Add2eStrategy,
    avatar_legends::AvatarLegendsStrategy,
    hunters_hunted::HuntersHuntedStrategy,
    registry::RuleSystemRegistry,
    strategy::RuleSystemStrategy,
    types::*,
};

#[tokio::test]
async fn rule_system_templates_sao_gerados() {
    let registry = RuleSystemRegistry::get();

    let add2e = registry.get_strategy(SystemType::Add2e).unwrap();
    let template = add2e.get_default_sheet_template();
    assert_eq!(template.system_type, SystemType::Add2e);
    assert!(template.template.get("attributes").is_some());
    assert!(template.template.get("combat").is_some());

    let hh = registry.get_strategy(SystemType::HuntersHunted).unwrap();
    let template = hh.get_default_sheet_template();
    assert_eq!(template.system_type, SystemType::HuntersHunted);
    assert!(template.template.get("attributes").is_some());
    assert!(template.template.get("health").is_some());

    let al = registry.get_strategy(SystemType::AvatarLegends).unwrap();
    let template = al.get_default_sheet_template();
    assert_eq!(template.system_type, SystemType::AvatarLegends);
    assert!(template.template.get("attributes").is_some());
    assert!(template.template.get("fatigue").is_some());
}

#[tokio::test]
async fn rule_system_iniciativa_ad2e_ordem_crescente() {
    let add2e = Add2eStrategy;
    let combatants = serde_json::json!([
        {"id": "1", "name": "Guerreiro", "speed_factor": 2},
        {"id": "2", "name": "Mago", "speed_factor": 5},
        {"id": "3", "name": "Ladino", "speed_factor": 1}
    ]);

    let order = add2e
        .calculate_initiative_order(combatants.as_array().unwrap())
        .unwrap();

    let values: Vec<i32> = order.ordered.iter().map(|c| c.initiative_value).collect();
    for i in 1..values.len() {
        assert!(values[i - 1] <= values[i], "AD&D 2E deve ser ordem crescente");
    }
}

#[tokio::test]
async fn rule_system_iniciativa_hunters_hunted_ordem_decrescente() {
    let hh = HuntersHuntedStrategy;
    let combatants = serde_json::json!([
        {"id": "1", "name": "Vampiro", "dexterity": 3, "wits": 2},
        {"id": "2", "name": "Humano", "dexterity": 2, "wits": 3}
    ]);

    let order = hh
        .calculate_initiative_order(combatants.as_array().unwrap())
        .unwrap();

    let values: Vec<i32> = order.ordered.iter().map(|c| c.initiative_value).collect();
    for i in 1..values.len() {
        assert!(values[i - 1] >= values[i], "Caçadores Caçados deve ser ordem decrescente");
    }
}

#[tokio::test]
async fn rule_system_validacao_sheet_add2e() {
    let add2e = Add2eStrategy;

    let valido = serde_json::json!({
        "attributes": {
            "strength": 10,
            "dexterity": 10,
            "constitution": 10,
            "intelligence": 10,
            "wisdom": 10,
            "charisma": 10
        },
        "combat": {
            "hp_current": 10,
            "hp_max": 10,
            "thac0": 20
        }
    });
    assert!(add2e.validate_sheet_payload(&valido).is_ok());

    let invalido = serde_json::json!({
        "attributes": {
            "strength": 10
        },
        "combat": {
            "hp_current": 10,
            "hp_max": 10,
            "thac0": 20
        }
    });
    assert!(add2e.validate_sheet_payload(&invalido).is_err());
}

#[tokio::test]
async fn rule_system_validacao_sheet_avatar_legends() {
    let al = AvatarLegendsStrategy;

    let valido = serde_json::json!({
        "attributes": {
            "creativity": 0,
            "focus": 1,
            "harmony": -1,
            "passion": 2
        }
    });
    assert!(al.validate_sheet_payload(&valido).is_ok());

    let invalido = serde_json::json!({
        "attributes": {
            "creativity": 5,
            "focus": 0,
            "harmony": 0,
            "passion": 0
        }
    });
    assert!(al.validate_sheet_payload(&invalido).is_err());
}

#[tokio::test]
async fn rule_system_list_systems_retorna_tres() {
    let registry = RuleSystemRegistry::get();
    let systems = registry.list_systems();
    assert_eq!(systems.len(), 3);

    let types: Vec<SystemType> = systems.iter().map(|s| s.system_type).collect();
    assert!(types.contains(&SystemType::Add2e));
    assert!(types.contains(&SystemType::HuntersHunted));
    assert!(types.contains(&SystemType::AvatarLegends));

    for s in &systems {
        assert!(!s.label.is_empty());
        assert!(!s.health_color.is_empty());
        assert!(!s.icon.is_empty());
        assert!(!s.vision_modes.is_empty());
    }
}
