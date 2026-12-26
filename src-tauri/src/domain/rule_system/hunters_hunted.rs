/* ============================================================================
   DungeonMaster — Hunters Hunted Strategy (Passo 06/50)
   Implementação de Caçadores Caçados (Vampiro: A Máscara V1–V3).
   
   Características:
   - Recurso: WoundTrack Escalonado (7 níveis: Escoriado, Machucado, Ferido,
     Ferido Gravemente, Espancado, Aleijado, Incapacitado)
   - Tipagem de dano: Contusivo (/), Letal (X), Agravado (*)
   - Trilhas: Força de Vontade (Permanente/Temporária), Pontos de Fé/Numina/Sangue
   - Atributos (escala 1-5 bolinhas): Físicos, Sociais, Mentais, Talentos,
     Perícias, Conhecimentos, Virtudes, Humanidade/Trilha
   - Movimento: metros por turno (baseado em Destreza/Vigor)
   - Visão: Normal, Sentidos Aguçados, Percepção da Aura
   - Iniciativa: 1d10 + Destreza + Raciocínio (ordem DECRESCENTE, maior primeiro)
   ============================================================================ */

use serde_json::{json, Value};

use crate::domain::rule_system::strategy::RuleSystemStrategy;
use crate::domain::rule_system::types::*;

#[derive(Debug)]
pub struct HuntersHuntedStrategy;

impl RuleSystemStrategy for HuntersHuntedStrategy {
    fn system_type(&self) -> SystemType {
        SystemType::HuntersHunted
    }

    fn label(&self) -> &'static str {
        "Caçadores Caçados (Vampiro: A Máscara V1–V3)"
    }

    fn get_default_sheet_template(&self) -> SheetTemplate {
        SheetTemplate {
            system_type: SystemType::HuntersHunted,
            template: json!({
                "attributes": {
                    "physical": {
                        "strength": 1,
                        "dexterity": 1,
                        "stamina": 1
                    },
                    "social": {
                        "charisma": 1,
                        "manipulation": 1,
                        "appearance": 1
                    },
                    "mental": {
                        "perception": 1,
                        "intelligence": 1,
                        "wits": 1
                    }
                },
                "abilities": {
                    "talents": [],
                    "skills": [],
                    "knowledges": []
                },
                "virtues": {
                    "conscience": 1,
                    "self_control": 1,
                    "courage": 1
                },
                "humanity": 7,
                "willpower": {
                    "permanent": 1,
                    "temporary": 1
                },
                "health": {
                    "wound_track": [
                        {"level": "bruised", "penalty": 0, "damage_type": null},
                        {"level": "hurt", "penalty": -1, "damage_type": null},
                        {"level": "wounded", "penalty": -1, "damage_type": null},
                        {"level": "gravely_wounded", "penalty": -2, "damage_type": null},
                        {"level": "maimed", "penalty": -2, "damage_type": null},
                        {"level": "crippled", "penalty": -5, "damage_type": null},
                        {"level": "incapacitated", "penalty": null, "damage_type": null}
                    ]
                },
                "blood_pool": {
                    "current": 0,
                    "maximum": 0
                }
            }),
        }
    }

    fn get_health_resource_model(&self) -> HealthResourceModel {
        HealthResourceModel {
            kind: HealthResourceKind::WoundTrack,
            fields: json!({
                "wound_track": [],
                "damage_types": ["bashing", "lethal", "aggravated"]
            }),
            bar_label: "Trilha de Ferimentos".to_string(),
            bar_color: "#6366F1".to_string(),
        }
    }

    fn get_movement_config(&self) -> MovementConfig {
        MovementConfig {
            unit: MovementUnit::Meters,
            base_distance: 7,
            difficult_terrain_multiplier: 2.0,
        }
    }

    fn get_vision_rules(&self) -> VisionRules {
        VisionRules {
            default_mode: "normal".to_string(),
            modes: vec![
                VisionMode {
                    id: "normal".to_string(),
                    label: "Normal".to_string(),
                    range_feet: None,
                    range_meters: None,
                },
                VisionMode {
                    id: "keen_senses".to_string(),
                    label: "Sentidos Aguçados".to_string(),
                    range_feet: None,
                    range_meters: None,
                },
                VisionMode {
                    id: "aura_perception".to_string(),
                    label: "Percepção da Aura".to_string(),
                    range_feet: None,
                    range_meters: None,
                },
            ],
        }
    }

    fn calculate_initiative_order(
        &self,
        combatants: &[Value],
    ) -> Result<InitiativeOrder, RuleSystemError> {
        let mut results: Vec<InitiativeResult> = combatants
            .iter()
            .filter_map(|c| {
                let id = c.get("id")?.as_str()?.to_string();
                let name = c.get("name")?.as_str()?.to_string();
                let dexterity = c
                    .get("dexterity")
                    .and_then(|v| v.as_i64())
                    .unwrap_or(0) as i32;
                let wits = c.get("wits").and_then(|v| v.as_i64()).unwrap_or(0) as i32;
                let die_roll: i32 = 1 + (fastrand::u32(1..=10) as i32);
                let initiative_value = die_roll + dexterity + wits;
                Some(InitiativeResult {
                    combatant_id: id,
                    combatant_name: name,
                    initiative_value,
                    breakdown: format!(
                        "1d10 ({die_roll}) + Dex ({dexterity}) + Wits ({wits}) = {initiative_value}"
                    ),
                })
            })
            .collect();

        // Caçadores Caçados: ordem DECRESCENTE (maior resultado ataca primeiro)
        results.sort_by_key(|a| std::cmp::Reverse(a.initiative_value));

        Ok(InitiativeOrder {
            system_type: SystemType::HuntersHunted,
            ordered: results,
        })
    }

    fn validate_sheet_payload(&self, json: &Value) -> Result<(), RuleSystemError> {
        let attributes = json
            .get("attributes")
            .ok_or_else(|| RuleSystemError::validation_failed("campo 'attributes' ausente".to_string()))?;
        for group in ["physical", "social", "mental"] {
            if attributes.get(group).is_none() {
                return Err(RuleSystemError::validation_failed(format!(
                    "grupo de atributos '{group}' ausente em attributes"
                )));
            }
        }
        let health = json.get("health").ok_or_else(|| {
            RuleSystemError::validation_failed("campo 'health' ausente".to_string())
        })?;
        if health.get("wound_track").is_none() {
            return Err(RuleSystemError::validation_failed(
                "campo 'wound_track' ausente em health".to_string(),
            ));
        }
        Ok(())
    }
}
