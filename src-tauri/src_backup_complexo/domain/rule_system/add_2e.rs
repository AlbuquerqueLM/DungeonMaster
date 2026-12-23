/* ============================================================================
   DungeonMaster — AD&D 2E Strategy (Passo 06/50)
   Implementação de Advanced Dungeons & Dragons 2ª Edição.
   
   Características:
   - Recurso: NumericPool (PV corrente/máximo/temporário, CA descendente, THAC0)
   - Atributos com Força Excepcional (00-100 quando Força == 18)
   - Jogadas de Proteção: Paralisia/Veneno/Morte, Bastões/Cajados/Varinhas,
     Petrificação/Polimorfismo, Sopro de Dragão, Magia
   - Movimento: base 12 (unidades AD&D, convertido para pés/metros)
   - Visão: Normal, Infravision (60ft), Ultravision
   - Iniciativa: 1d10 + Fator de Velocidade (ordem CRESCENTE, menor primeiro)
   ============================================================================ */

use serde_json::{json, Value};

use crate::domain::rule_system::strategy::RuleSystemStrategy;
use crate::domain::rule_system::types::*;

#[derive(Debug)]
pub struct Add2eStrategy;

impl RuleSystemStrategy for Add2eStrategy {
    fn system_type(&self) -> SystemType {
        SystemType::Add2e
    }

    fn label(&self) -> &'static str {
        "Advanced Dungeons & Dragons 2E"
    }

    fn get_default_sheet_template(&self) -> SheetTemplate {
        SheetTemplate {
            system_type: SystemType::Add2e,
            template: json!({
                "attributes": {
                    "strength": 10,
                    "exceptional_strength": null,
                    "dexterity": 10,
                    "constitution": 10,
                    "intelligence": 10,
                    "wisdom": 10,
                    "charisma": 10
                },
                "combat": {
                    "hp_current": 10,
                    "hp_max": 10,
                    "hp_temp": 0,
                    "ac_base": 10,
                    "ac_touch": 10,
                    "ac_surprise": 10,
                    "thac0": 20
                },
                "saving_throws": {
                    "paralysis_poison_death": 10,
                    "rod_staff_wand": 11,
                    "petrification_polymorph": 12,
                    "dragon_breath": 13,
                    "spell_magic": 14
                },
                "movement": {
                    "base_adnd_units": 12
                },
                "xp_log": [],
                "gm_secret_notes": null
            }),
        }
    }

    fn get_health_resource_model(&self) -> HealthResourceModel {
        HealthResourceModel {
            kind: HealthResourceKind::NumericPool,
            fields: json!({
                "hp_current": 0,
                "hp_max": 0,
                "hp_temp": 0
            }),
            bar_label: "Pontos de Vida".to_string(),
            bar_color: "#DC2626".to_string(),
        }
    }

    fn get_movement_config(&self) -> MovementConfig {
        MovementConfig {
            unit: MovementUnit::Feet,
            base_distance: 12,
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
                    id: "infravision".to_string(),
                    label: "Infravision (60ft)".to_string(),
                    range_feet: Some(60),
                    range_meters: None,
                },
                VisionMode {
                    id: "ultravision".to_string(),
                    label: "Ultravision".to_string(),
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
                let speed_factor = c
                    .get("speed_factor")
                    .and_then(|v| v.as_i64())
                    .unwrap_or(0) as i32;
                let die_roll: i32 = 1 + (fastrand::u32(1..=10) as i32);
                let initiative_value = die_roll + speed_factor;
                Some(InitiativeResult {
                    combatant_id: id,
                    combatant_name: name,
                    initiative_value,
                    breakdown: format!("1d10 ({die_roll}) + Speed Factor ({speed_factor}) = {initiative_value}"),
                })
            })
            .collect();

        // AD&D 2E: ordem CRESCENTE (menor resultado ataca primeiro)
        results.sort_by_key(|a| a.initiative_value);

        Ok(InitiativeOrder {
            system_type: SystemType::Add2e,
            ordered: results,
        })
    }

    fn validate_sheet_payload(&self, json: &Value) -> Result<(), RuleSystemError> {
        let attributes = json
            .get("attributes")
            .ok_or_else(|| RuleSystemError::validation_failed("campo 'attributes' ausente".to_string()))?;
        for attr in ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"] {
            if attributes.get(attr).is_none() {
                return Err(RuleSystemError::validation_failed(format!(
                    "atributo obrigatório '{attr}' ausente em attributes"
                )));
            }
        }
        let combat = json.get("combat").ok_or_else(|| {
            RuleSystemError::validation_failed("campo 'combat' ausente".to_string())
        })?;
        for field in ["hp_current", "hp_max", "thac0"] {
            if combat.get(field).is_none() {
                return Err(RuleSystemError::validation_failed(format!(
                    "campo obrigatório '{field}' ausente em combat"
                )));
            }
        }
        Ok(())
    }
}
