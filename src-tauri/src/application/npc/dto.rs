// ============================================================================
// DungeonMaster — DTOs de NPCs (Passo 21/50)
// Comandos e respostas serializados via serde para IPC de NPCs.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::npc::{
    CreateNpcInput, DialogueQaEntry, Npc, NpcDetails, UpdateNpcInput,
};

/// Resposta de obtenção de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcResponse {
    pub npc: Npc,
}

/// Resposta de listagem de NPCs de uma campanha.
#[derive(Debug, Clone, Serialize)]
pub struct ListNpcsResponse {
    pub npcs: Vec<NpcSummaryDto>,
}

/// Resumo de NPC para catálogo do diretório.
#[derive(Debug, Clone, Serialize)]
pub struct NpcSummaryDto {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: String,
    pub status: String,
    pub portrait_path: Option<String>,
    pub token_path: Option<String>,
    pub home_location_id: Option<String>,
    pub home_location_name: Option<String>,
    pub dialogue_qa_count: u32,
    pub updated_at: String,
}

/// Resposta de criação de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct CreateNpcResponse {
    pub npc: Npc,
}

/// Resposta de atualização de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateNpcResponse {
    pub npc: Npc,
}

/// Resposta de obtenção de detalhes do NPC (hidratado).
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcDetailsResponse {
    pub details: NpcDetailsResponse,
}

/// Detalhes do NPC para resposta de hidratação.
#[derive(Debug, Clone, Serialize)]
pub struct NpcDetailsResponse {
    pub npc: Npc,
    pub home_location: Option<NpcHomeLocationDto>,
    pub linked_quests: Vec<LinkedNpcQuestDto>,
    pub dialogue_qa: Vec<DialogueQaEntryDto>,
}

/// Local onde o NPC mora (dto).
#[derive(Debug, Clone, Serialize)]
pub struct NpcHomeLocationDto {
    pub id: String,
    pub name: String,
    pub location_type: String,
}

/// Missão vinculada a um NPC (dto).
#[derive(Debug, Clone, Serialize)]
pub struct LinkedNpcQuestDto {
    pub id: String,
    pub title: String,
    pub status: String,
}

/// Entrada de Q&A de diálogo (dto).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DialogueQaEntryDto {
    pub id: String,
    pub question: String,
    pub answer: String,
    pub topic: Option<String>,
    pub reveal_condition: Option<String>,
    pub revealed: bool,
    pub created_at: String,
    pub updated_at: String,
}

/// Comando de criação de NPC (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct CreateNpcCommand {
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: Option<String>,
    pub status: Option<String>,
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

/// Comando de atualização de NPC (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateNpcCommand {
    pub id: String,
    pub name: Option<String>,
    pub role_or_title: Option<Option<String>>,
    pub faction: Option<Option<String>>,
    pub disposition: Option<String>,
    pub status: Option<String>,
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

/// Comando de exclusão de NPC (entrada via IPC).
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteNpcCommand {
    pub id: String,
}

/// Resposta de exclusão de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct DeleteNpcResponse {
    pub id: String,
    pub success: bool,
}

/// Comando de obtenção de NPC por ID.
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcCommand {
    pub id: String,
}

/// Comando de obtenção de detalhes de NPC.
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcDetailsCommand {
    pub npc_id: String,
}

/// Filtros de listagem de NPCs.
#[derive(Debug, Clone, Deserialize)]
pub struct ListNpcsFilters {
    pub disposition: Option<String>,
    pub status: Option<String>,
    pub home_location_id: Option<String>,
    pub query: Option<String>,
}

/// Converte CreateNpcCommand para CreateNpcInput.
impl From<CreateNpcCommand> for CreateNpcInput {
    fn from(cmd: CreateNpcCommand) -> Self {
        Self {
            campaign_id: cmd.campaign_id,
            name: cmd.name,
            role_or_title: cmd.role_or_title,
            faction: cmd.faction,
            disposition: cmd
                .disposition
                .as_deref()
                .and_then(|s| crate::domain::npc::NpcDisposition::from_str(s)),
            status: cmd
                .status
                .as_deref()
                .and_then(|s| crate::domain::npc::NpcStatus::from_str(s)),
            portrait_path: cmd.portrait_path,
            token_path: cmd.token_path,
            home_location_id: cmd.home_location_id,
            voice_and_mannerisms: cmd.voice_and_mannerisms,
            appearance_summary: cmd.appearance_summary,
            personality_traits: cmd.personality_traits,
            motivations: cmd.motivations,
            dialogue_qa_json: cmd.dialogue_qa_json,
            system_data_json: cmd.system_data_json,
            gm_secret_notes: cmd.gm_secret_notes,
        }
    }
}

/// Converte UpdateNpcCommand para UpdateNpcInput.
impl From<UpdateNpcCommand> for UpdateNpcInput {
    fn from(cmd: UpdateNpcCommand) -> Self {
        Self {
            name: cmd.name,
            role_or_title: cmd.role_or_title,
            faction: cmd.faction,
            disposition: cmd
                .disposition
                .as_deref()
                .and_then(|s| crate::domain::npc::NpcDisposition::from_str(s)),
            status: cmd
                .status
                .as_deref()
                .and_then(|s| crate::domain::npc::NpcStatus::from_str(s)),
            portrait_path: cmd.portrait_path,
            token_path: cmd.token_path,
            home_location_id: cmd.home_location_id,
            voice_and_mannerisms: cmd.voice_and_mannerisms,
            appearance_summary: cmd.appearance_summary,
            personality_traits: cmd.personality_traits,
            motivations: cmd.motivations,
            dialogue_qa_json: cmd.dialogue_qa_json,
            system_data_json: cmd.system_data_json,
            gm_secret_notes: cmd.gm_secret_notes,
        }
    }
}

/// Converte NpcSummary (domain) para NpcSummaryDto.
impl From<crate::domain::npc::NpcSummary> for NpcSummaryDto {
    fn from(s: crate::domain::npc::NpcSummary) -> Self {
        Self {
            id: s.id,
            campaign_id: s.campaign_id,
            name: s.name,
            role_or_title: s.role_or_title,
            faction: s.faction,
            disposition: s.disposition.as_str().to_string(),
            status: s.status.as_str().to_string(),
            portrait_path: s.portrait_path,
            token_path: s.token_path,
            home_location_id: s.home_location_id,
            home_location_name: s.home_location_name,
            dialogue_qa_count: s.dialogue_qa_count,
            updated_at: s.updated_at,
        }
    }
}

/// Converte DialogueQaEntry (domain) para DialogueQaEntryDto.
impl From<crate::domain::npc::DialogueQaEntry> for DialogueQaEntryDto {
    fn from(e: crate::domain::npc::DialogueQaEntry) -> Self {
        Self {
            id: e.id,
            question: e.question,
            answer: e.answer,
            topic: e.topic,
            reveal_condition: e.reveal_condition,
            revealed: e.revealed,
            created_at: e.created_at,
            updated_at: e.updated_at,
        }
    }
}

/// Converte Npc (domain) para NpcDto (para uso nos casos de uso e respostas).
#[derive(Debug, Clone, Serialize)]
pub struct NpcDto {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub role_or_title: Option<String>,
    pub faction: Option<String>,
    pub disposition: String,
    pub status: String,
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

impl From<Npc> for NpcDto {
    fn from(n: Npc) -> Self {
        Self {
            id: n.id,
            campaign_id: n.campaign_id,
            name: n.name,
            role_or_title: n.role_or_title,
            faction: n.faction,
            disposition: n.disposition.as_str().to_string(),
            status: n.status.as_str().to_string(),
            portrait_path: n.portrait_path,
            token_path: n.token_path,
            home_location_id: n.home_location_id,
            voice_and_mannerisms: n.voice_and_mannerisms,
            appearance_summary: n.appearance_summary,
            personality_traits: n.personality_traits,
            motivations: n.motivations,
            dialogue_qa_json: n.dialogue_qa_json,
            system_data_json: n.system_data_json,
            gm_secret_notes: n.gm_secret_notes,
            created_at: n.created_at,
            updated_at: n.updated_at,
        }
    }
}
