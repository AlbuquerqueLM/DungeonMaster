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

    pub fn not_in_active_battle(campaign_id: &str) -> Self {
        Self {
            code: "NO_ACTIVE_BATTLE".to_string(),
            message: format!("Não há batalha ativa na campanha {campaign_id}."),
        }
    }

    pub fn invalid_stat_block(message: String) -> Self {
        Self {
            code: "INVALID_STAT_BLOCK".to_string(),
            message,
        }
    }
}

/// ============================================================================
/// Stat Blocks Compactos de NPC / Monstro (Passo 43/50)
/// Modelos polimórficos por sistema de RPG para instanciação rápida em combate.
/// ============================================================================

/// Categoria de importância de um NPC no Avatar Legends.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NpcImportanceCategory {
    Menor,
    Importante,
    Mestre,
}

impl NpcImportanceCategory {
    pub fn as_str(self) -> &'static str {
        match self {
            NpcImportanceCategory::Menor => "MENOR",
            NpcImportanceCategory::Importante => "IMPORTANTE",
            NpcImportanceCategory::Mestre => "MESTRE",
        }
    }

    /// Caixas de Fadiga padrão por categoria (Avatar Legends).
    pub fn fatigue_boxes(self) -> u8 {
        match self {
            NpcImportanceCategory::Menor => 3,
            NpcImportanceCategory::Importante => 5,
            NpcImportanceCategory::Mestre => 10,
        }
    }

    /// Valor do Equilíbrio padrão por categoria.
    pub fn balance(self) -> i8 {
        match self {
            NpcImportanceCategory::Menor => 0,
            NpcImportanceCategory::Importante => 0,
            NpcImportanceCategory::Mestre => 1,
        }
    }
}

/// Stat block compacto de ADD_2E.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Add2eStatBlock {
    pub ac: u8,
    pub hit_dice: String,        // ex: "3+2"
    pub hp_max: u16,
    pub hp_current: u16,
    pub thac0: u8,
    pub no_of_attacks: u8,
    pub damage_per_attack: String, // ex: "1d6+1"
    pub special_attacks: Option<String>,
    pub special_defenses: Option<String>,
    pub magic_resistance: Option<u8>, // %
    pub size: Option<String>,   // P/M/G/E/I
    pub morale: Option<u8>,     // 2-20
    pub movement: Option<String>,
    pub xp_value: Option<u32>,
}

/// Stat block compacto de HUNTERS_HUNTED (Storyteller).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HuntersHuntedStatBlock {
    pub physical_dots: u8,   // 1-5
    pub social_dots: u8,     // 1-5
    pub mental_dots: u8,     // 1-5
    pub vitality_boxes: u8,  // 7 níveis
    pub willpower_permanent: u8,
    pub willpower_temporary: u8,
    pub true_faith: u8,
    pub numina_levels: Option<String>,
    pub combat_attacks: Option<String>,
    pub combat_defenses: Option<String>,
    pub frenzy_limit: Option<u8>,
    pub rotschreck_limit: Option<u8>,
}

/// Stat block compacto de AVATAR_LEGENDS (PbtA).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AvatarLegendsStatBlock {
    pub importance: NpcImportanceCategory,
    pub principle: String,           // Princípio Único
    pub balance: i8,                 // -3 a +3
    pub fatigue_boxes: u8,           // 3/5/10
    pub available_conditions: Vec<String>,
    pub combat_techniques: Vec<String>,
}

/// Template polimórfico de stat block de NPC.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum NpcStatBlockTemplate {
    Add2e(Add2eStatBlock),
    HuntersHunted(HuntersHuntedStatBlock),
    AvatarLegends(AvatarLegendsStatBlock),
}

/// Comando: obter o stat block compacto de um NPC.
#[derive(Debug, Clone, Deserialize)]
pub struct GetNpcStatBlockTemplateCommand {
    pub npc_id: String,
}

/// Resposta do stat block compacto.
#[derive(Debug, Clone, Serialize)]
pub struct GetNpcStatBlockTemplateResponse {
    pub npc_id: String,
    pub system_type: String,
    pub template: NpcStatBlockTemplate,
}

/// Comando: instanciar um NPC em batalha ativa.
#[derive(Debug, Clone, Deserialize)]
pub struct SpawnNpcIntoActiveBattleCommand {
    pub campaign_id: String,
    pub npc_id: String,
    pub quantity: u32,
}

/// Resposta de instanciação em batalha.
#[derive(Debug, Clone, Serialize)]
pub struct SpawnNpcIntoActiveBattleResponse {
    pub success: bool,
    pub spawned_count: u32,
    pub combatant_ids: Vec<String>,
    pub message: String,
}

/// Módulo de domínio `npc` (marcador DDD).
pub struct NpcModule;

impl DomainModule for NpcModule {
    fn name(&self) -> &'static str {
        "npc"
    }
}
