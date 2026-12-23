use std::path::PathBuf;
use std::sync::OnceLock;

use tauri::http::{header, Request, Response, StatusCode};

use crate::error::AppError;

const APP_NAME: &str = "DungeonMaster";
const DATA_SUBDIR: &str = "Data";

/// Instância global do gerenciador de armazenamento, preenchida no `setup`
/// do Tauri e consumida pelo handler do protocolo `dm-media://`.
static GLOBAL_STORAGE: OnceLock<StorageManager> = OnceLock::new();

/// Subcategorias de mídia suportadas pela suíte.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MediaCategory {
    Campaigns,
    Portraits,
    Tokens,
    Maps,
    Thumbnails,
}

impl MediaCategory {
    /// Nome do subdiretório da categoria na pasta de mídia.
    ///
    /// Reservado para uso futuro direto (atualmente acessado via `media_path`).
    #[allow(dead_code)]
    pub fn dir_name(self) -> &'static str {
        match self {
            MediaCategory::Campaigns => "campaigns",
            MediaCategory::Portraits => "portraits",
            MediaCategory::Tokens => "tokens",
            MediaCategory::Maps => "maps",
            MediaCategory::Thumbnails => "thumbnails",
        }
    }
}

/// Gerenciador de sistema de arquivos isolado do usuário.
///
/// Toda a persistência (banco, mídia, backups, logs) reside exclusivamente em
/// um diretório dedicado do usuário (ex: `%LOCALAPPDATA%\DungeonMaster\Data` no
/// Windows / `~/.local/share/DungeonMaster/Data` no Linux). NUNCA gravamos nada
/// na pasta de instalação do executável.
#[derive(Debug, Clone)]
pub struct StorageManager {
    pub app_data_dir: PathBuf,
    pub db_dir: PathBuf,
    /// Diretório raiz de mídia (reservado para uso futuro direto).
    #[allow(dead_code)]
    pub media_dir: PathBuf,
    pub campaigns_dir: PathBuf,
    pub portraits_dir: PathBuf,
    pub tokens_dir: PathBuf,
    pub maps_dir: PathBuf,
    pub thumbnails_dir: PathBuf,
    pub backups_dir: PathBuf,
    pub logs_dir: PathBuf,
}

impl StorageManager {
    /// Constrói o gerenciador a partir do diretório de dados do usuário do SO.
    pub fn new() -> Result<Self, AppError> {
        let base = dirs::data_dir()
            .ok_or_else(|| {
                AppError::Infrastructure(
                    "não foi possível resolver o diretório de dados do usuário (AppData)".into(),
                )
            })?
            .join(APP_NAME)
            .join(DATA_SUBDIR);

        let media_dir = base.join("media");

        Ok(Self {
            app_data_dir: base.clone(),
            db_dir: base.join("db"),
            media_dir: media_dir.clone(),
            campaigns_dir: media_dir.join("campaigns"),
            portraits_dir: media_dir.join("portraits"),
            tokens_dir: media_dir.join("tokens"),
            maps_dir: media_dir.join("maps"),
            thumbnails_dir: media_dir.join("thumbnails"),
            backups_dir: base.join("backups"),
            logs_dir: base.join("logs"),
        })
    }

    /// Cria idempotentemente toda a árvore de diretórios isolada.
    pub fn ensure_dirs(&self) -> Result<(), AppError> {
        for dir in [
            &self.db_dir,
            &self.campaigns_dir,
            &self.portraits_dir,
            &self.tokens_dir,
            &self.maps_dir,
            &self.thumbnails_dir,
            &self.backups_dir,
            &self.logs_dir,
        ] {
            std::fs::create_dir_all(dir).map_err(|e| {
                AppError::Infrastructure(format!("falha ao criar diretório {:?}: {}", dir, e))
            })?;
        }
        tracing::info!(app_data_dir = %self.app_data_dir.display(), "árvore de diretórios isolada garantida");
        Ok(())
    }

    /// Caminho do banco de dados principal.
    pub fn db_path(&self) -> PathBuf {
        self.db_dir.join("dungeonmaster.sqlite")
    }

    /// Caminho da pasta de mídia para uma categoria.
    pub fn media_path(&self, category: MediaCategory) -> PathBuf {
        match category {
            MediaCategory::Campaigns => self.campaigns_dir.clone(),
            MediaCategory::Portraits => self.portraits_dir.clone(),
            MediaCategory::Tokens => self.tokens_dir.clone(),
            MediaCategory::Maps => self.maps_dir.clone(),
            MediaCategory::Thumbnails => self.thumbnails_dir.clone(),
        }
    }

    /// Resolve um URI `dm-media://<categoria>/<arquivo>` para um caminho absoluto
    /// dentro da pasta de mídia isolada, bloqueando tentativas de Path Traversal.
    ///
    /// Reservado: mantido para uso futuro direto (atualmente o protocolo usa
    /// `presentation::media_protocol::handle_dm_media_request`).
    #[allow(dead_code)]
    pub fn resolve_dm_media_uri(&self, uri: &str) -> Result<PathBuf, AppError> {
        let stripped = uri
            .strip_prefix("dm-media://")
            .ok_or_else(|| {
                AppError::InvalidIpc(format!("URI inválida (espera-se dm-media://): {uri}"))
            })?;

        let mut parts = stripped.splitn(2, '/');
        let category_str = parts
            .next()
            .ok_or_else(|| AppError::InvalidIpc("URI dm-media sem categoria".into()))?;
        let rest = parts
            .next()
            .ok_or_else(|| AppError::InvalidIpc("URI dm-media sem caminho de arquivo".into()))?;

        let category = match category_str {
            "campaigns" => MediaCategory::Campaigns,
            "portraits" => MediaCategory::Portraits,
            "tokens" => MediaCategory::Tokens,
            "maps" => MediaCategory::Maps,
            "thumbnails" => MediaCategory::Thumbnails,
            _ => {
                return Err(AppError::InvalidIpc(format!(
                    "categoria de mídia desconhecida: {category_str}"
                )))
            }
        };

        if rest.contains("..") || rest.contains("\\..") || rest.starts_with('/') || rest.contains(':')
        {
            return Err(AppError::InvalidIpc(
                "caminho de mídia bloqueado: tentativa de path traversal ou caminho absoluto".into(),
            ));
        }

        let category_dir = self.media_path(category);
        let resolved = category_dir.join(rest);

        let canonical_root = category_dir
            .canonicalize()
            .unwrap_or_else(|_| category_dir.clone());
        let canonical_resolved = resolved
            .canonicalize()
            .unwrap_or_else(|_| resolved.clone());

        if !canonical_resolved.starts_with(&canonical_root) {
            return Err(AppError::InvalidIpc(
                "caminho de mídia bloqueado: fora do escopo da categoria".into(),
            ));
        }

        Ok(resolved)
    }

    /// Retorna a instância global preenchida no setup do Tauri.
    ///
    /// Reservado para uso futuro por casos de uso que precisam do storage sem
    /// ter acesso ao `AppState`.
    #[allow(dead_code)]
    pub fn global() -> Option<&'static StorageManager> {
        GLOBAL_STORAGE.get()
    }

    /// Preenche a instância global (chamado uma única vez no `setup`).
    ///
    /// Reservado: mantido para uso futuro direto.
    #[allow(dead_code)]
    pub fn set_global(sm: StorageManager) -> Result<(), AppError> {
        match GLOBAL_STORAGE.set(sm) {
            Ok(()) => Ok(()),
            Err(_) => Err(AppError::Infrastructure(
                "storage global já inicializado".into(),
            )),
        }
    }

    /// Handler do protocolo customizado `dm-media://`.
    ///
    /// Reservado: mantido para uso futuro direto (atualmente o protocolo usa
    /// `presentation::media_protocol::handle_dm_media_request`).
    #[allow(dead_code)]
    pub fn handle_dm_media_request(request: Request<Vec<u8>>) -> Response<Vec<u8>> {
        let uri = request.uri().to_string();
        let storage = match GLOBAL_STORAGE.get() {
            Some(s) => s,
            None => return erro_resposta(StatusCode::INTERNAL_SERVER_ERROR, "armazenamento não inicializado".to_string()),
        };

        let path = match storage.resolve_dm_media_uri(&uri) {
            Ok(p) => p,
            Err(e) => return erro_resposta(StatusCode::BAD_REQUEST, format!("{e}")),
        };

        match std::fs::read(&path) {
            Ok(bytes) => {
                let content_type = content_type_da_extensao(&path);
                Response::builder()
                    .status(StatusCode::OK)
                    .header(header::CONTENT_TYPE, content_type)
                    .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                    .body(bytes)
                    .unwrap()
            }
            Err(_) => erro_resposta(StatusCode::NOT_FOUND, "arquivo de mídia não encontrado".to_string()),
        }
    }
}

impl Default for StorageManager {
    fn default() -> Self {
        Self::new().expect("StorageManager deve ser inicializado com diretório de dados válido")
    }
}

/// Resposta de erro HTTP padronizada para o protocolo dm-media.
///
/// Reservado: mantido para uso futuro direto.
#[allow(dead_code)]
fn erro_resposta(status: StatusCode, mensagem: String) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
        .body(mensagem.into_bytes())
        .unwrap()
}

/// Infere o Content-Type com base na extensão do arquivo.
///
/// Reservado: mantido para uso futuro direto.
#[allow(dead_code)]
fn content_type_da_extensao(path: &std::path::Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        "ogg" => "audio/ogg",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "json" => "application/json",
        "txt" => "text/plain; charset=utf-8",
        "pdf" => "application/pdf",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolve_uri_rejeita_path_traversal() {
        let sm = StorageManager::new().unwrap();
        for bad in [
            "dm-media://maps/../../etc/passwd",
            "dm-media://maps/../maps/escape",
            "dm-media://maps/C:\\\\Windows\\\\win.ini",
            "dm-media://maps/:win",
        ] {
            assert!(
                sm.resolve_dm_media_uri(bad).is_err(),
                "URI deve ser rejeitada: {bad}"
            );
        }
        assert!(sm.resolve_dm_media_uri("dm-media://maps/token_goblin.png").is_ok());
    }

    #[test]
    fn resolve_uri_rejeita_categoria_invalida() {
        let sm = StorageManager::new().unwrap();
        assert!(sm
            .resolve_dm_media_uri("dm-media://invalida/arquivo.png")
            .is_err());
    }

    #[test]
    fn content_type_mapeia_extensoes() {
        use std::path::Path;
        assert_eq!(content_type_da_extensao(Path::new("a.png")), "image/png");
        assert_eq!(content_type_da_extensao(Path::new("a.jpg")), "image/jpeg");
        assert_eq!(content_type_da_extensao(Path::new("a.webp")), "image/webp");
        assert_eq!(content_type_da_extensao(Path::new("a.json")), "application/json");
        assert_eq!(
            content_type_da_extensao(Path::new("a.bin")),
            "application/octet-stream"
        );
    }
}
