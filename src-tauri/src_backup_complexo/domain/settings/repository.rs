// ============================================================================
// DungeonMaster — Trait de Repositório de Configurações (Passo 39/50)
// Contrato agnóstico de framework para persistência de configurações globais
// e serviço de limpeza de mídia órfã.
// ============================================================================

use crate::domain::settings::{
    ApplySettingsCommand, ApplySettingsResponse, GetSettingsCommand, GetSettingsResponse,
    OpenDataFolderCommand, OpenDataFolderResponse, ScanOrphanMediaCommand,
    ScanOrphanMediaResponse,
};
use crate::error::AppError;
use async_trait::async_trait;

/// Contrato para gerenciamento de configurações globais e limpeza de mídia órfã.
#[async_trait]
pub trait SettingsRepository: Send + Sync {
    /// Aplica as configurações globais da aplicação (persistidas em JSON).
    async fn apply_settings(
        &self,
        input: ApplySettingsCommand,
    ) -> Result<ApplySettingsResponse, AppError>;

    /// Retorna as configurações atuais da aplicação.
    async fn get_settings(
        &self,
        _input: GetSettingsCommand,
    ) -> Result<GetSettingsResponse, AppError>;

    /// Abre a pasta de dados do aplicativo no explorador de arquivos do SO.
    async fn open_data_folder(
        &self,
        _input: OpenDataFolderCommand,
    ) -> Result<OpenDataFolderResponse, AppError>;

    /// Escaneia arquivos de mídia órfãos (não referenciados em nenhuma tabela).
    /// Em modo dry_run apenas lista; em modo real remove os arquivos.
    async fn scan_orphan_media(
        &self,
        input: ScanOrphanMediaCommand,
    ) -> Result<ScanOrphanMediaResponse, AppError>;
}