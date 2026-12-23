/* ============================================================================
   DungeonMaster — Rule System Types (Passo 06/50)
   Tipos compartilhados pelo motor polimórfico de sistemas de RPG.
   ============================================================================ */

use serde::{Deserialize, Serialize};

/// Identificadores estritos dos sistemas de RPG suportados.
///
/// Estes valores devem bater com as CHECK constraints do banco:
/// `campaigns.system_type IN ('ADD_2E', 'HUNTERS_HUNTED', 'AVATAR_LEGENDS')`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Hash)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SystemType {
    Add2e,
    HuntersHunted,
    AvatarLegends,
}

impl SystemType {
    /// Label humano para exibição em formulários e seletores.
    #[allow(dead_code)]
    pub fn label(self) -> &'static str {
        match self {
            SystemType::Add2e => "Advanced Dungeons & Dragons 2E",
            SystemType::HuntersHunted => "Caçadores Caçados (Vampiro: A Máscara V1–V3)",
            SystemType::AvatarLegends => "Avatar Legends: The Roleplaying Game",
        }
    }

    /// Cor de tema do recurso vital (usada em barras de HP/ferimentos).
    #[allow(dead_code)]
    pub fn health_color(self) -> &'static str {
        match self {
            SystemType::Add2e => "#DC2626",      // crimson
            SystemType::HuntersHunted => "#6366F1", // arcane
            SystemType::AvatarLegends => "#10B981", // emerald
        }
    }

    /// Ícone temático do sistema (prefixo Iconify).
    pub fn icon(self) -> &'static str {
        match self {
            SystemType::Add2e => "game-icons:d20",
            SystemType::HuntersHunted => "game-icons:blood-drop",
            SystemType::AvatarLegends => "game-icons:yin-yang",
        }
    }
}

/// Modelo de recurso de saúde/vitalidade de um combatente.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HealthResourceModel {
    pub kind: HealthResourceKind,
    pub fields: serde_json::Value,
    pub bar_label: String,
    pub bar_color: String,
}

/// Tipos de recurso de saúde suportados.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum HealthResourceKind {
    NumericPool,   // PV corrente/máximo/temporário (AD&D 2E)
    WoundTrack,    // Trilha de ferimentos escalonada (Caçadores Caçados)
    FatigueConditions, // Fadiga + condições emocionais (Avatar Legends)
}

/// Configuração de deslocamento de um sistema.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MovementConfig {
    pub unit: MovementUnit,
    pub base_distance: u32,      // por turno
    pub difficult_terrain_multiplier: f32, // ex: 2.0 = metade
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum MovementUnit {
    Feet,
    Meters,
}

/// Regras de visão padrão de um sistema (para integração futura com Fog of War).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisionRules {
    pub modes: Vec<VisionMode>,
    pub default_mode: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VisionMode {
    pub id: String,
    pub label: String,
    pub range_feet: Option<u32>,
    pub range_meters: Option<u32>,
}

/// Resultado do cálculo de iniciativa de um combatente.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct InitiativeResult {
    pub combatant_id: String,
    pub combatant_name: String,
    pub initiative_value: i32,
    pub breakdown: String, // explicação textual do cálculo
}

/// Template inicial de ficha (JSON válido para system_data_json).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct SheetTemplate {
    pub system_type: SystemType,
    pub template: serde_json::Value,
}

/// Resultado de uma ordenação de iniciativa (lista ordenada).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct InitiativeOrder {
    pub system_type: SystemType,
    pub ordered: Vec<InitiativeResult>,
}

/// Erros específicos do motor de regras.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct RuleSystemError {
    pub code: String,
    pub message: String,
}

impl RuleSystemError {
    #[expect(dead_code)]
    pub fn not_found(system: &str) -> Self {
        Self {
            code: "RULE_SYSTEM_NOT_FOUND".to_string(),
            message: format!("Sistema de regras não encontrado: {system}"),
        }
    }

    #[expect(dead_code)]
    pub fn validation_failed(detail: String) -> Self {
        Self {
            code: "RULE_SYSTEM_VALIDATION_FAILED".to_string(),
            message: detail,
        }
    }
}

/// DTO de um sistema de RPG (serializável para o frontend).
#[derive(Debug, Clone, Serialize)]
pub struct RuleSystemDto {
    pub system_type: SystemType,
    pub label: String,
    pub health_color: String,
    pub icon: String,
    pub movement_unit: String,
    pub base_distance: u32,
    pub vision_modes: Vec<String>,
}
