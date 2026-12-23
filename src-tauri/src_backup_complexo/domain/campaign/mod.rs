use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Entidade pura de domínio: uma campanha de RPG.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Campaign {
    pub id: String,
    pub name: String,
    pub narrator: String,
    pub system_type: String, // 'ADD_2E', 'HUNTERS_HUNTED', 'AVATAR_LEGENDS'
    pub cover_image_path: Option<String>,
    pub active_battle_id: Option<String>,
    pub settings_json: String,
    pub created_at: String,
    pub updated_at: String,
}

/// Módulo de domínio `campaign` (marcador DDD).
pub struct CampaignModule;

impl DomainModule for CampaignModule {
    fn name(&self) -> &'static str {
        "campaign"
    }
}

/// DTO de entrada para criação de campanha.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCampaignInput {
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
}

/// DTO de entrada para atualização de campanha.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCampaignInput {
    pub name: Option<String>,
    pub narrator: Option<String>,
    pub cover_image_path: Option<String>,
    pub settings_json: Option<String>,
}

/// DTO de saída para campanha.
#[derive(Debug, Clone, Serialize)]
pub struct CampaignDto {
    pub id: String,
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
    pub active_battle_id: Option<String>,
    pub settings_json: String,
    pub created_at: String,
    pub updated_at: String,
}

/// Resumo de campanha para listagem.
#[derive(Debug, Clone, Serialize)]
pub struct CampaignSummary {
    pub id: String,
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
    pub updated_at: String,
    pub total_sheets: i64,
    pub total_npcs: i64,
    pub total_quests: i64,
    pub total_locations: i64,
}

/// Erro específico de domínio de campanha.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct CampaignError {
    pub code: String,
    pub message: String,
}

impl CampaignError {
    #[allow(dead_code)]
    pub fn system_type_immutable() -> Self {
        Self {
            code: "SYSTEM_TYPE_IMMUTABLE".to_string(),
            message: "O sistema de regras não pode ser alterado após a criação da campanha".to_string(),
        }
    }

    #[allow(dead_code)]
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "CAMPAIGN_NOT_FOUND".to_string(),
            message: format!("Campanha não encontrada: {id}"),
        }
    }

    #[allow(dead_code)]
    pub fn confirmation_mismatch() -> Self {
        Self {
            code: "CONFIRMATION_MISMATCH".to_string(),
            message: "O nome de confirmação não corresponde ao nome da campanha".to_string(),
        }
    }

    #[allow(dead_code)]
    pub fn validation(message: String) -> Self {
        Self {
            code: "CAMPAIGN_VALIDATION".to_string(),
            message,
        }
    }
}
