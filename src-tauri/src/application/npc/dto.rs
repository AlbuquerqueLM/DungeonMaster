// ============================================================================
// DungeonMaster — DTOs de NPC (Passo 21/50 + 43/50)
// Comandos e respostas serializados via serde para IPC de NPCs.
// ============================================================================

use serde::{Deserialize, Serialize};

use crate::domain::npc::{
    Add2eStatBlock, AvatarLegendsStatBlock, CreateNpcInput, HuntersHuntedStatBlock,
    NpcImportanceCategory, NpcStatBlockTemplate,
};

/// Comando de entrada: criar um novo NPC.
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

/// Resposta de criação de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct CreateNpcResponse {
    pub npc: crate::domain::npc::Npc,
}

/// Comando de entrada: obter um NPC pelo ID.
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcCommand {
    pub id: String,
}

/// Resposta de obtenção de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcResponse {
    pub npc: crate::domain::npc::Npc,
}

/// Comando de entrada: listar NPCs de uma campanha.
#[derive(Debug, Clone, Deserialize, Default)]
pub struct ListNpcsFilters {
    pub disposition: Option<String>,
    pub status: Option<String>,
    pub home_location_id: Option<String>,
    pub query: Option<String>,
}

/// Resposta de listagem de NPCs.
#[derive(Debug, Clone, Serialize)]
pub struct ListNpcsResponse {
    pub npcs: Vec<crate::domain::npc::NpcSummary>,
}

/// Comando de entrada: atualizar um NPC.
#[derive(Debug, Clone, Deserialize, Default)]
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

/// Resposta de atualização de NPC.
#[derive(Debug, Clone, Serialize)]
pub struct UpdateNpcResponse {
    pub npc: crate::domain::npc::Npc,
}

/// Comando de entrada: excluir um NPC.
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

/// Comando de entrada: obter detalhes hidratados do NPC.
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcDetailsCommand {
    pub npc_id: String,
}

/// Resposta de detalhes hidratados do NPC.
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcDetailsResponse {
    pub details: crate::domain::npc::NpcDetails,
}

/// Comando de entrada: obter o stat block compacto de um NPC (Passo 43/50).
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcStatBlockTemplateCommand {
    pub npc_id: String,
}

/// Resposta do stat block compacto (Passo 43/50).
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcStatBlockTemplateResponse {
    pub npc_id: String,
    pub system_type: String,
    pub template: NpcStatBlockTemplate,
}

/// Comando de entrada: instanciar um NPC na batalha ativa (Passo 43/50).
#[derive(Debug, Clone, Deserialize)]
pub struct SpawnNpcIntoActiveBattleCommand {
    pub campaign_id: String,
    pub npc_id: String,
    pub quantity: u32,
}

/// Resposta de instanciação em batalha (Passo 43/50).
#[derive(Debug, Clone, Serialize)]
pub struct SpawnNpcIntoActiveBattleResponse {
    pub success: bool,
    pub spawned_count: u32,
    pub combatant_ids: Vec<String>,
    pub message: String,
}

/// Re-exporta tipos de domínio para uso na camada de apresentação.
pub use crate::domain::npc::{
    Add2eStatBlock as Add2eStatBlockDto, AvatarLegendsStatBlock as AvatarLegendsStatBlockDto,
    CreateNpcInput as CreateNpcInputDto, HuntersHuntedStatBlock as HuntersHuntedStatBlockDto,
    NpcImportanceCategory as NpcImportanceCategoryDto,
    NpcStatBlockTemplate as NpcStatBlockTemplateDto,
};
