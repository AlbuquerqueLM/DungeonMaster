/* ============================================================================
   DungeonMaster — Avatar Legends Strategy (Passo 06/50)
   Implementação de Avatar Legends: The Roleplaying Game.
   
   Características:
   - Recurso: FatigueAndConditions (Fadiga 0-5 caixas, 5 Condições Emocionais,
     Balance Track -3 a +3 entre Princípios do Arquétipo)
   - Atributos: Criatividade, Foco, Harmonia, Paixão (valores -2 a +3)
   - Treinamentos: Dobra/Armas/Tecnologia (Água, Terra, Fogo, Ar, Armas, Tecnologia)
   - Movimento: narrativo/tático por zonas ou metros
   - Visão: padrão
   - Iniciativa: Fases de Troca de Golpes (Defender e Manobrar, Avançar e Atacar,
     Evadir e Observar) ordenadas por postura escolhida no turno
   ============================================================================ */

use serde_json::{json, Value};

use crate::domain::rule_system::strategy::RuleSystemStrategy;
use crate::domain::rule_system::types::*;

#[derive(Debug)]
pub struct AvatarLegendsStrategy;

impl RuleSystemStrategy for AvatarLegendsStrategy {
    fn system_type(&self) -> SystemType {
        SystemType::AvatarLegends
    }

    fn label(&self) -> &'static str {
        "Avatar Legends: The Roleplaying Game"
    }

    fn get_default_sheet_template(&self) -> SheetTemplate {
        SheetTemplate {
            system_type: SystemType::AvatarLegends,
            template: json!({
                "attributes": {
                    "creativity": 0,
                    "focus": 0,
                    "harmony": 0,
                    "passion": 0
                },
                "trainings": {
                    "water": 0,
                    "earth": 0,
                    "fire": 0,
                    "air": 0,
                    "weapons": 0,
                    "technology": 0
                },
                "balance_track": 0,
                "fatigue": 0,
                "conditions": {
                    "afraid": false,
                    "angry": false,
                    "guilty": false,
                    "insecure": false,
                    "spooked": false
                },
                "principles": {
                    "principle_one": "",
                    "principle_two": ""
                }
            }),
        }
    }

    fn get_health_resource_model(&self) -> HealthResourceModel {
        HealthResourceModel {
            kind: HealthResourceKind::FatigueConditions,
            fields: json!({
                "fatigue": 0,
                "max_fatigue": 5,
                "conditions": []
            }),
            bar_label: "Fadiga".to_string(),
            bar_color: "#10B981".to_string(),
        }
    }

    fn get_movement_config(&self) -> MovementConfig {
        MovementConfig {
            unit: MovementUnit::Meters,
            base_distance: 3,
            difficult_terrain_multiplier: 2.0,
        }
    }

    fn get_vision_rules(&self) -> VisionRules {
        VisionRules {
            default_mode: "normal".to_string(),
            modes: vec![VisionMode {
                id: "normal".to_string(),
                label: "Normal".to_string(),
                range_feet: None,
                range_meters: None,
            }],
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
                let phase = c
                    .get("combat_phase")
                    .and_then(|v| v.as_str())
                    .unwrap_or("defend_and_maneuver");
                let phase_order = match phase {
                    "defend_and_maneuver" => 1,
                    "advance_and_attack" => 2,
                    "evade_and_observe" => 3,
                    _ => 1,
                };
                Some(InitiativeResult {
                    combatant_id: id,
                    combatant_name: name,
                    initiative_value: phase_order,
                    breakdown: format!("Fase de Combate: {phase}"),
                })
            })
            .collect();

        // Avatar Legends: ordenação por fase de troca de golpes
        results.sort_by_key(|a| a.initiative_value);

        Ok(InitiativeOrder {
            system_type: SystemType::AvatarLegends,
            ordered: results,
        })
    }

    fn validate_sheet_payload(&self, json: &Value) -> Result<(), RuleSystemError> {
        let attributes = json
            .get("attributes")
            .ok_or_else(|| RuleSystemError::validation_failed("campo 'attributes' ausente".to_string()))?;
        for attr in ["creativity", "focus", "harmony", "passion"] {
            if attributes.get(attr).is_none() {
                return Err(RuleSystemError::validation_failed(format!(
                    "atributo obrigatório '{attr}' ausente em attributes"
                )));
            }
            let val = attributes.get(attr).and_then(|v| v.as_i64()).unwrap_or(0);
            if !(-2..=3).contains(&val) {
                return Err(RuleSystemError::validation_failed(format!(
                    "atributo '{attr}' deve estar entre -2 e +3, encontrado {val}"
                )));
            }
        }
        Ok(())
    }
}
