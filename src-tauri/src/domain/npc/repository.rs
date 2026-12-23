// ============================================================================
// DungeonMaster — Repositório de NPCs (Passo 21/50)
// Contrato agnóstico de framework para persistência e hidratação de NPCs
// com Q&A de diálogos e vínculo bidirecional com Lugares.
// ============================================================================

use crate::domain::npc::repository::NpcRepository;
use crate::domain::npc::{
    CreateNpcInput, GetNpcStatBlockTemplateCommand, GetNpcStatBlockTemplateResponse,
    Npc, NpcDetails, NpcSummary, SpawnNpcIntoActiveBattleCommand,
    SpawnNpcIntoActiveBattleResponse, UpdateNpcInput,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato de persistência e hidratação de NPCs da Wiki de Worldbuilding.
#[async_trait]
pub trait NpcRepository: Send + Sync {
    /// Cria um novo NPC (ficha is_npc = 1 + metadados) e retorna a entidade criada.
    async fn create(&self, input: CreateNpcInput) -> Result<Npc, AppError>;

    /// Busca um NPC pelo ID.
    async fn find_by_id(&self, id: &str) -> Result<Option<Npc>, AppError>;

    /// Lista todos os NPCs de uma campanha (resumo para catálogo).
    async fn list_by_campaign(
        &self,
        campaign_id: &str,
    ) -> Result<Vec<NpcSummary>, AppError>;

    /// Atualiza um NPC existente e retorna a entidade atualizada.
    async fn update(
        &self,
        id: &str,
        input: UpdateNpcInput,
    ) -> Result<Npc, AppError>;

    /// Exclui um NPC pelo ID (remove ficha e metadados em cascata).
    async fn delete(&self, id: &str) -> Result<(), AppError>;

    /// Retorna o perfil completo do NPC hidratado (ficha + metadados + lugar +
    /// missões vinculadas + roteiro Q&A).
    async fn find_details_by_id(&self, npc_id: &str) -> Result<Option<NpcDetails>, AppError>;

    /// Extrai o stat block compacto de um NPC a partir do system_data_json.
    async fn get_stat_block_template(
        &self,
        input: GetNpcStatBlockTemplateCommand,
    ) -> Result<GetNpcStatBlockTemplateResponse, AppError>;

    /// Instancia um ou mais exemplares de um NPC na batalha ativa da campanha,
    /// rolando PV quando aplicável (ex: Dados de Vida no ADD_2E).
    async fn spawn_npc_into_active_battle(
        &self,
        input: SpawnNpcIntoActiveBattleCommand,
    ) -> Result<SpawnNpcIntoActiveBattleResponse, AppError>;
}
