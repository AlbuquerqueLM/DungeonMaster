use serde::{Deserialize, Serialize};

use crate::domain::campaign::{
    CampaignDto, CampaignSummary, CreateCampaignInput, UpdateCampaignInput,
};

/// Resposta de criação de campanha.
#[derive(Debug, Clone, Serialize)]
pub struct CreateCampaignResponse {
    pub campaign: CampaignDto,
}

/// Resposta de listagem de campanhas.
#[derive(Debug, Clone, Serialize)]
pub struct ListCampaignsResponse {
    pub campaigns: Vec<CampaignSummary>,
}

/// Resposta de obtenção de campanha.
#[derive(Debug, Clone, Serialize)]
pub struct GetCampaignResponse {
    pub campaign: CampaignDto,
}

/// Comando de criação de campanha (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateCampaignCommand {
    pub name: String,
    pub narrator: String,
    pub system_type: String,
    pub cover_image_path: Option<String>,
    pub image_bytes: Option<Vec<u8>>, // bytes brutos da imagem enviada via IPC
    pub crop: Option<crate::infrastructure::media::processor::CropRect>,
}

/// Comando de atualização de campanha.
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateCampaignCommand {
    pub name: Option<String>,
    pub narrator: Option<String>,
    pub cover_image_path: Option<String>,
    pub settings_json: Option<String>,
    pub image_bytes: Option<Vec<u8>>,
    pub crop: Option<crate::infrastructure::media::processor::CropRect>,
}

/// Comando de exclusão de campanha.
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteCampaignCommand {
    pub id: String,
    pub confirmation_name: String,
}

/// Comando de toque de acesso.
#[derive(Debug, Clone, Deserialize)]
#[allow(dead_code)]
pub struct TouchCampaignAccessCommand {
    pub id: String,
}

/// Implementa conversão de CreateCampaignCommand para CreateCampaignInput.
impl From<CreateCampaignCommand> for CreateCampaignInput {
    fn from(cmd: CreateCampaignCommand) -> Self {
        Self {
            name: cmd.name,
            narrator: cmd.narrator,
            system_type: cmd.system_type,
            cover_image_path: cmd.cover_image_path,
        }
    }
}

/// Implementa conversão de UpdateCampaignCommand para UpdateCampaignInput.
impl From<UpdateCampaignCommand> for UpdateCampaignInput {
    fn from(cmd: UpdateCampaignCommand) -> Self {
        Self {
            name: cmd.name,
            narrator: cmd.narrator,
            cover_image_path: cmd.cover_image_path,
            settings_json: cmd.settings_json,
        }
    }
}
