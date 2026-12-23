// ============================================================================
// DungeonMaster — Application: DTOs de Empacotador de Campanhas (Passo 41/50)
// Objetos de transferência de dados para exportação/importação .dmpack.
// ============================================================================

use crate::domain::pack_manager::{
    DmpackEntityCounts, ExportCampaignDmpackCommand, ExportCampaignDmpackResponse,
    ImportCampaignDmpackCommand, ImportCampaignDmpackResponse, InspectDmpackCommand,
    InspectDmpackResponse,
};

/// Caso de uso: exportar campanha para .dmpack.
pub struct ExportCampaignDmpackUseCase {
    pub repo: crate::infrastructure::pack_manager::PackManagerImpl,
}

impl ExportCampaignDmpackUseCase {
    pub fn new(repo: crate::infrastructure::pack_manager::PackManagerImpl) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ExportCampaignDmpackCommand,
    ) -> Result<ExportCampaignDmpackResponse, crate::error::AppError> {
        self.repo.export_campaign_dmpack(input).await
    }
}

/// Caso de uso: inspecionar arquivo .dmpack (preview).
pub struct InspectDmpackUseCase {
    pub repo: crate::infrastructure::pack_manager::PackManagerImpl,
}

impl InspectDmpackUseCase {
    pub fn new(repo: crate::infrastructure::pack_manager::PackManagerImpl) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: InspectDmpackCommand,
    ) -> Result<InspectDmpackResponse, crate::error::AppError> {
        self.repo.inspect_dmpack_file(input).await
    }
}

/// Caso de uso: importar campanha de .dmpack.
pub struct ImportCampaignDmpackUseCase {
    pub repo: crate::infrastructure::pack_manager::PackManagerImpl,
}

impl ImportCampaignDmpackUseCase {
    pub fn new(repo: crate::infrastructure::pack_manager::PackManagerImpl) -> Self {
        Self { repo }
    }

    pub async fn execute(
        &self,
        input: ImportCampaignDmpackCommand,
    ) -> Result<ImportCampaignDmpackResponse, crate::error::AppError> {
        self.repo.import_campaign_dmpack(input).await
    }
}

/// Re-exporta tipos de domínio para uso na camada de apresentação.
pub use crate::domain::pack_manager::{
    DmpackEntityCounts, ExportCampaignDmpackCommand, ExportCampaignDmpackResponse,
    ImportCampaignDmpackCommand, ImportCampaignDmpackResponse, InspectDmpackCommand,
    InspectDmpackResponse,
};
