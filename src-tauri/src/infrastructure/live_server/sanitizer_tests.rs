// ============================================================================
// DungeonMaster — Testes de Sanitização de Segurança (Passo 33/50)
// Validações rigorosas do LivePayloadSanitizer para garantir zero vazamento
// de segredos do mestre via inspeção de rede no navegador dos jogadores.
// ============================================================================

use crate::infrastructure::live_server::protocol::{
    EnemyHpVisibility, LivePayloadSanitizer,
};

/// Cria um JSON de combatentes de teste com variedade de facções e estados.
fn test_combatants_json() -> String {
    r#"[
        {
            "id": "c1",
            "name": "Guerreiro da Party",
            "faction": "PARTY",
            "grid_x": 10,
            "grid_y": 10,
            "width_cells": 1,
            "height_cells": 1,
            "token_path": null,
            "hp": 45,
            "max_hp": 50,
            "ac": 18,
            "initiative": 15,
            "turn_action_state": "NORMAL",
            "is_alive": true,
            "conditions_json": "[]",
            "hidden_from_players": false
        },
        {
            "id": "c2",
            "name": "Orc Embruxado",
            "faction": "ENEMY",
            "grid_x": 25,
            "grid_y": 15,
            "width_cells": 1,
            "height_cells": 1,
            "token_path": null,
            "hp": 12,
            "max_hp": 15,
            "ac": 13,
            "initiative": 8,
            "turn_action_state": "NORMAL",
            "is_alive": true,
            "conditions_json": "[]",
            "hidden_from_players": false
        },
        {
            "id": "c3",
            "name": "Assassino Sombrio",
            "faction": "ENEMY",
            "grid_x": 40,
            "grid_y": 30,
            "width_cells": 1,
            "height_cells": 1,
            "token_path": null,
            "hp": 30,
            "max_hp": 30,
            "ac": 16,
            "initiative": 20,
            "turn_action_state": "NORMAL",
            "is_alive": true,
            "conditions_json": "[]",
            "hidden_from_players": true
        },
        {
            "id": "c4",
            "name": "Dragão Ancião",
            "faction": "ENEMY",
            "grid_x": 50,
            "grid_y": 40,
            "width_cells": 3,
            "height_cells": 3,
            "token_path": null,
            "hp": 200,
            "max_hp": 250,
            "ac": 22,
            "initiative": 10,
            "turn_action_state": "NORMAL",
            "is_alive": true,
            "conditions_json": "[{\"id\":\"cond-1\",\"name\":\"Assustado\",\"icon_name\":\"game-icons:fear\",\"category\":\"DEBUFF\",\"remaining_duration\":3}]",
            "hidden_from_players": false
        }
    ]"#
    .to_string()
}

fn test_fog_of_war_json() -> String {
    r#"{
        "wall_segments": [
            {"id": "w1", "wall_type": "SOLID_WALL", "x1": 0, "y1": 0, "x2": 100, "y2": 0, "blocks_vision": true},
            {"id": "w2", "wall_type": "DOOR", "x1": 100, "y1": 0, "x2": 110, "y2": 0, "blocks_vision": false}
        ],
        "light_sources": [
            {"id": "l1", "name": "Tocha", "x": 50, "y": 50, "bright_radius_px": 60, "dim_radius_px": 100, "color": "#FFD700", "is_active": true}
        ],
        "unexplored_color": "#000000",
        "explored_color": "#2a2a2a",
        "fog_opacity": 0.85
    }"#
    .to_string()
}

fn test_combat_log_json() -> String {
    r#"[
        {
            "id": "log-1",
            "timestamp": "2026-01-01T10:00:00Z",
            "round": 1,
            "turn_owner_name": "Guerreiro da Party",
            "event_type": "DAMAGE_APPLIED",
            "summary_text": "Guerreiro sofreu 5 de dano",
            "actor_name": "Orc",
            "target_names": ["Guerreiro da Party"],
            "details_json": "{}",
            "is_secret_gm_only": false
        },
        {
            "id": "log-2",
            "timestamp": "2026-01-01T10:01:00Z",
            "round": 1,
            "turn_owner_name": "Mestre",
            "event_type": "CUSTOM_NOTE",
            "summary_text": "Nota secreta: O dragão está fraco a fogo",
            "actor_name": "Mestre",
            "target_names": [],
            "details_json": "{}",
            "is_secret_gm_only": true
        }
    ]"#
    .to_string()
}

#[test]
fn test_sanitize_removes_hidden_combatants() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::ExactNumbers);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    // O Assassino Sombrio (c3) está marcado como hidden_from_players=true e deve ser removido.
    let ids: Vec<&str> = result
        .combatants
        .iter()
        .map(|c| c.id.as_str())
        .collect();
    assert!(!ids.contains(&"c3"), "Combatente oculto não deve aparecer");
    assert!(ids.contains(&"c1"), "Combatente da party deve aparecer");
    assert!(ids.contains(&"c2"), "Inimigo visível deve aparecer");
    assert!(ids.contains(&"c4"), "Dragão visível deve aparecer");
    assert_eq!(result.combatants.len(), 3, "Deve haver exatamente 3 combatentes");
}

#[test]
fn test_sanitize_enemy_hp_hidden() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::Hidden);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    let orc = result
        .combatants
        .iter()
        .find(|c| c.id == "c2")
        .expect("Orc deve existir");
    match &orc.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::Hidden => {}
        other => panic!("Esperava Hidden, encontrou {:?}", other),
    }

    // O Guerreiro da Party (facção PARTY) deve sempre mostrar HP exato.
    let warrior = result
        .combatants
        .iter()
        .find(|c| c.id == "c1")
        .expect("Guerreiro deve existir");
    match &warrior.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::Exact { current, max } => {
            assert_eq!(*current, 45);
            assert_eq!(*max, 50);
        }
        other => panic!("Esperava Exact para party, encontrou {:?}", other),
    }
}

#[test]
fn test_sanitize_enemy_hp_status_bar_only() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::HealthStatusBarOnly);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    // Orc com 12/15 HP (80%): Healthy.
    let orc = result
        .combatants
        .iter()
        .find(|c| c.id == "c2")
        .expect("Orc deve existir");
    match &orc.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::StatusBarOnly { level } => {
            assert_eq!(*level, crate::infrastructure::live_server::protocol::HealthStatusLevel::Healthy);
        }
        other => panic!("Esperava StatusBarOnly, encontrou {:?}", other),
    }

    // Dragão com 200/250 HP (80%): Healthy.
    let dragon = result
        .combatants
        .iter()
        .find(|c| c.id == "c4")
        .expect("Dragão deve existir");
    match &dragon.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::StatusBarOnly { level } => {
            assert_eq!(*level, crate::infrastructure::live_server::protocol::HealthStatusLevel::Healthy);
        }
        other => panic!("Esperava StatusBarOnly para dragão, encontrou {:?}", other),
    }

    // Nenhum combatente deve expor hp ou max_hp exatos.
    for c in &result.combatants {
        match &c.hp_display {
            crate::infrastructure::live_server::protocol::CombatantHpDisplay::Exact { .. } => {
                panic!("HP exato não deve vazar para inimigo {}", c.name);
            }
            _ => {}
        }
    }
}

#[test]
fn test_sanitize_filters_secret_log_entries() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::ExactNumbers);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    // O log-2 é marcado como is_secret_gm_only=true e deve estar na lista de expirados.
    assert!(
        result.expired_log_entries.contains(&"log-2".to_string()),
        "Log secreto deve estar na lista de expirados"
    );
    assert!(
        !result.expired_log_entries.contains(&"log-1".to_string()),
        "Log público não deve estar na lista de expirados"
    );
}

#[test]
fn test_sanitize_fog_of_war_includes_walls_and_lights() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::ExactNumbers);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    let fog = result.fog_of_war.expect("Fog of War deve existir");
    assert_eq!(fog.wall_segments.len(), 2);
    assert_eq!(fog.light_sources.len(), 1);
    assert_eq!(fog.unexplored_color, "#000000");
    assert_eq!(fog.explored_color, "#2a2a2a");
    assert!((fog.fog_opacity - 0.85).abs() < f64::EPSILON);
}

#[test]
fn test_sanitize_preserves_conditions_for_visible_combatants() {
    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::ExactNumbers);
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    let dragon = result
        .combatants
        .iter()
        .find(|c| c.id == "c4")
        .expect("Dragão deve existir");
    assert_eq!(dragon.conditions.len(), 1);
    assert_eq!(dragon.conditions[0].name, "Assustado");
    assert_eq!(dragon.conditions[0].remaining_duration, Some(3));
}

#[test]
fn test_sanitizer_default_is_health_status_bar_only() {
    let sanitizer = LivePayloadSanitizer::default();
    // Verifica que o padrão é HealthStatusBarOnly via comportamento: inimigo com HP baixo mostra status.
    let result = sanitizer.sanitize_battle_state(
        &test_combatants_json(),
        &test_fog_of_war_json(),
        &test_combat_log_json(),
        1,
        0,
    );

    let orc = result
        .combatants
        .iter()
        .find(|c| c.id == "c2")
        .expect("Orc deve existir");
    match &orc.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::StatusBarOnly { .. } => {}
        other => panic!("Padrão deveria ser StatusBarOnly, encontrou {:?}", other),
    }
}

#[test]
fn test_enemy_hp_visibility_critical_wounded() {
    // Cria combatente inimigo com HP muito baixo (10%).
    let critical_json = r#"[
        {
            "id": "c5",
            "name": "Goblin Ferido",
            "faction": "ENEMY",
            "grid_x": 5,
            "grid_y": 5,
            "width_cells": 1,
            "height_cells": 1,
            "token_path": null,
            "hp": 3,
            "max_hp": 30,
            "ac": 12,
            "initiative": 5,
            "turn_action_state": "NORMAL",
            "is_alive": true,
            "conditions_json": "[]",
            "hidden_from_players": false
        }
    ]"#
    .to_string();

    let sanitizer = LivePayloadSanitizer::new(EnemyHpVisibility::HealthStatusBarOnly);
    let result = sanitizer.sanitize_battle_state(
        &critical_json,
        &test_fog_of_war_json(),
        "[]",
        1,
        0,
    );

    let goblin = result
        .combatants
        .iter()
        .find(|c| c.id == "c5")
        .expect("Goblin deve existir");
    match &goblin.hp_display {
        crate::infrastructure::live_server::protocol::CombatantHpDisplay::StatusBarOnly { level } => {
            assert_eq!(
                *level,
                crate::infrastructure::live_server::protocol::HealthStatusLevel::CriticallyWounded
            );
        }
        other => panic!("Esperava CriticallyWounded, encontrou {:?}", other),
    }
}
