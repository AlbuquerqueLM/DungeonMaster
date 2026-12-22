// ============================================================================
// DungeonMaster — Domínio de NPCs (Passo 21/50)
// Entidades puras, Value Objects e trait de repositório (agnóstico de framework)
// para a Wiki de Personagens Não-Jogadores com Q&A de diálogos.
// ============================================================================

use crate::domain::DomainModule;
use serde::{Deserialize, Serialize};

pub mod repository;

/// Disposição do NPC em relação à party.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NpcDisposition {
    Aliado,
    Neutro,
    Hostil,
    Desconhecido,
}

impl NpcDisposition {
    pub fn as_str(self) -> &'static str {
        match self {
            NpcDisposition::Aliado => "ALLY",
            NpcDisposition::Neutro => "NEUTRAL",
            NpcDisposition::Hostil => "HOSTIL",
            NpcDisposition::Desconhecido => "UNKNOWN",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "ALLY" => Some(NpcDisposition::Aliado),
            "NEUTRAL" => Some(NpcDisposition::Neutro),
            "HOSTIL" => Some(NpcDisposition::Hostil),
            "UNKNOWN" => Some(NpcDisposition::Desconhecido),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            NpcDisposition::Aliado => "Aliado",
            NpcDisposition::Neutro => "Neutro",
            NpcDisposition::Hostil => "Hostil",
            NpcDisposition::Desconhecido => "Desconhecido",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            NpcDisposition::Aliado,
            NpcDisposition::Neutro,
            NpcDisposition::Hostil,
            NpcDisposition::Desconhecido,
        ]
    }
}

/// Status do NPC na campanha.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NpcStatus {
    Vivo,
    Morto,
    Desaparecido,
    Preso,
}

impl NpcStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            NpcStatus::Vivo => "alive",
            NpcStatus::Morto => "dead",
            NpcStatus::Desaparecido => "missing",
            NpcStatus::Preso => "captured",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "alive" => Some(NpcStatus::Vivo),
            "dead" => Some(NpcStatus::Morto),
            "missing" => Some(NpcStatus::Desaparecido),
            "captured" => Some(NpcStatus::Preso),
            _ => None,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            NpcStatus::Vivo => "Vivo",
            NpcStatus::Morto => "Morto",
            NpcStatus::Desaparecido => "Desaparecido",
            NpcStatus::Preso => "Preso",
        }
    }

    pub fn all() -> Vec<Self> {
        vec![
            NpcStatus::Vivo,
            NpcStatus::Morto,
            NpcStatus::Desaparecido,
            NpcStatus::Preso,
        ]
    }
}

/// Entrada de Pergunta & Resposta do roteiro de diálogos do NPC.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DialogueQaEntry {
    pub id: String,
    pub question: String,
    pub answer: String,
    pub topic: Option<String>, // ex: "Rumores", "Segredos", "Missão", "Comércio"
    pub reveal_condition: Option<String>, // ex: "Exige teste de Persuasão"
    pub revealed: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// NPC residente hidratado (resumo para listagem).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NpcSummary {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: NpcDisposition,
    pub status: NpcStatus,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub home_location_id: Option<String>,
    pub home_location_name: Option<String>,
    pub dialogue_qa_count: u32,
    pub updated_at: String,
}

/// Entidade pura de domínio: um NPC da campanha.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Npc {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: NpcDisposition,
    pub status: NpcStatus,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub home_location_id: Option<String>,
    pub voice_and_mannerisms: Option<String>,
    pub appearance_summary: Option<String>,
    pub personality_traits: Option<String>,
    pub motivations: Option<String>,
    pub dialogue_qa_json: String,
    pub system_data_json: String,
    pub gm_secret_notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// Perfil completo do NPC (hidratado para o dossiê de interpretação).
#[derive(Debug, Clone, Serialize)]
pub struct NpcDetails {
    pub npc: Npc,
    pub home_location: Option<NpcHomeLocation>,
    pub linked_quests: Vec<LinkedNpcQuest>,
    pub dialogue_qa: Vec<DialogueQaEntry>,
}

/// Local onde o NPC mora (hidratação parcial do lugar).
#[derive(Debug, Clone, Serialize)]
pub struct NpcHomeLocation {
    pub id: String,
    pub name: String,
    pub location_type: String,
}

/// Missão vinculada a um NPC.
#[derive(Debug, Clone, Serialize)]
pub struct LinkedNpcQuest {
    pub id: String,
    pub title: String,
    pub status: String,
}

/// DTO de entrada para criação de NPC.
#[derive(Debug, Clone, Deserialize)]
pub struct CreateNpcInput {
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: Option<NpcDisposition>,
    pub status: Option<NpcStatus>,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub home_location_id: Option<String>,
    pub voice_and_mannerisms: Option<String>,
    pub appearance_summary: Option<String>,
    pub personality_traits: Option<String>,
    pub motivations: Option<String>,
    pub dialogue_qa_json: Option<String>,
    pub system_data_json: Option<String>,
    pub gm_secret_notes: Option<String>,
}

/// DTO de entrada para atualização de NPC.
#[derive(Debug, Clone, Deserialize, Default)]
pub struct UpdateNpcInput {
    pub name: Option<String>,
    pub role_or_title: Option<Option<String>>,
    pub faction: Option<Option<String>>,
    pub disposition: Option<NpcDisposition>,
    pub status: Option<NpcStatus>,
    pub portrait_path: Option<Option<String>>,
    pub token_path: Option<Option<String>>,
    pub home_location_id: Option<Option<String>>,
    pub voice_and_mannerisms: Option<Option<String>>,
    pub appearance_summary: Option<Option<String>>,
    pub personality_traits: Option<Option<String>>,
    pub motivations: Option<Option<String>>,
    pub dialogue_qa_json: Option<String>,
    pub system_data_json: Option<String>,
    pub gm_secret_notes: Option<Option<String>>,
}

/// Resposta de criação/atualização/obtenção de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct CreateNpcResponse {
    pub npc: Npc,
}

#[derive(Debug, Clone, Serialize)]
pub struct GetNpcResponse {
    pub npc: Npc,
}

#[derive(Debug, Clone, Serialize)]
pub struct ListNpcsResponse {
    pub npcs: Vec<NpcSummary>,
}

#[derive(Debug, Clone, Serialize)]
pub struct UpdateNpcResponse {
    pub npc: Npc,
}

#[derive(Debug, Clone, Serialize)]
pub struct GetNpcDetailsResponse {
    pub details: NpcDetails,
}

#[derive(Debug, Clone, Deserialize)]
pub struct DeleteNpcCommand {
    pub id: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct DeleteNpcResponse {
    pub id: String,
    pub success: bool,
}

/// Erro específico de domínio de NPC.
#[derive(Debug, Clone, serde::Serialize)]
#[allow(dead_code)]
pub struct NpcError {
    pub code: String,
    pub message: String,
}

impl NpcError {
    pub fn not_found(id: &str) -> Self {
        Self {
            code: "NPC_NOT_FOUND".to_string(),
            message: format!("NPC não encontrado: {id}"),
        }
    }

    pub fn validation(message: String) -> Self {
        Self {
            code: "NPC_VALIDATION".to_string(),
            message,
        }
    }
}

/// Módulo de domínio `npc` (marcador DDD).
pub struct NpcModule;

impl DomainModule for NpcModule {
    fn name(&self) -> &'static str {
        "npc"
    }
}
