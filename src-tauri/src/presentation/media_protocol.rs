use std::path::Path;

use tauri::http::{header, Request, Response, StatusCode};

use crate::error::AppError;
use crate::infrastructure::storage::{MediaCategory, StorageManager};

/// Instância global do StorageManager para uso no handler do protocolo.
use std::sync::OnceLock;
static GLOBAL_STORAGE: OnceLock<StorageManager> = OnceLock::new();

/// Preenche o StorageManager global para uso pelo protocolo dm-media://.
pub fn set_global(storage: StorageManager) -> Result<(), AppError> {
    match GLOBAL_STORAGE.set(storage) {
        Ok(()) => Ok(()),
        Err(_) => Err(AppError::Infrastructure(
            "storage global do protocolo de mídia já inicializado".into(),
        )),
    }
}

/// Handler do protocolo customizado `dm-media://`.
///
/// Permite que o frontend carregue imagens de mapas 16k, retratos e tokens
/// diretamente via `<img src="dm-media://localhost/maps/..." />` sem converter
/// para Base64 via IPC (evitando destruição da memória RAM).
///
/// Segurança estrita: bloqueia qualquer tentativa de Path Traversal retornando
/// HTTP 403 Forbidden se o caminho resolvido estiver fora da pasta `/media/`.
pub fn handle_dm_media_request(_ctx: (), request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let uri = request.uri().to_string();
    let storage = match GLOBAL_STORAGE.get() {
        Some(s) => s,
        None => {
            return erro_resposta(
                StatusCode::INTERNAL_SERVER_ERROR,
                "armazenamento de mídia não inicializado".to_string(),
            )
        }
    };

    // Aceita tanto `dm-media://localhost/<categoria>/<arquivo>` quanto
    // `dm-media://<categoria>/<arquivo>`.
    let stripped = uri
        .strip_prefix("dm-media://")
        .or_else(|| uri.strip_prefix("dm-media://localhost/"))
        .unwrap_or(&uri);

    let stripped = if let Some(rest) = stripped.strip_prefix("localhost/") {
        rest
    } else {
        stripped
    };

    let mut parts = stripped.splitn(2, '/');
    let category_str = match parts.next() {
        Some(c) => c,
        None => {
            return erro_resposta(
                StatusCode::BAD_REQUEST,
                "URI dm-media sem categoria".to_string(),
            )
        }
    };
    let rest = match parts.next() {
        Some(r) => r,
        None => {
            return erro_resposta(
                StatusCode::BAD_REQUEST,
                "URI dm-media sem caminho de arquivo".to_string(),
            )
        }
    };

    // Mapeia categoria da string para o enum.
    let category = match category_str {
        "campaigns" => MediaCategory::Campaigns,
        "portraits" => MediaCategory::Portraits,
        "tokens" => MediaCategory::Tokens,
        "maps" => MediaCategory::Maps,
        "thumbnails" => MediaCategory::Thumbnails,
        _ => {
            return erro_resposta(
                StatusCode::BAD_REQUEST,
                format!("categoria de mídia desconhecida: {category_str}"),
            )
        }
    };

    // --- Segurança estrita contra Path Traversal ---
    // Bloqueia segmentos perigosos antes mesmo de tentar resolver.
    if rest.contains("..")
        || rest.contains("\\..")
        || rest.starts_with('/')
        || rest.contains(':')
        || rest.contains('\\')
    {
        return erro_resposta(
            StatusCode::FORBIDDEN,
            "acesso negado: tentativa de path traversal ou caminho inválido".to_string(),
        );
    }

    let category_dir = storage.media_path(category);
    let resolved = category_dir.join(rest);

    // Canonicaliza a raiz da categoria e o caminho resolvido.
    let canonical_root = match category_dir.canonicalize() {
        Ok(c) => c,
        Err(_) => {
            return erro_resposta(
                StatusCode::NOT_FOUND,
                "diretório de categoria não encontrado".to_string(),
            )
        }
    };
    let canonical_resolved = match resolved.canonicalize() {
        Ok(c) => c,
        Err(_) => {
            return erro_resposta(
                StatusCode::NOT_FOUND,
                "arquivo de mídia não encontrado".to_string(),
            )
        }
    };

    // Valida que o caminho resolvido começa exatamente com o prefixo da pasta
    // /media/<categoria>/ (defesa em profundidade).
    if !canonical_resolved.starts_with(&canonical_root) {
        return erro_resposta(
            StatusCode::FORBIDDEN,
            "acesso negado: caminho fora do escopo da categoria de mídia".to_string(),
        );
    }

    // Lê o arquivo. Para arquivos grandes (mapas 16k), isso ainda é feito em
    // memória pelo Tauri URI scheme; em etapas futuras pode-se migrar para
    // streaming com `Range` requests.
    match std::fs::read(&canonical_resolved) {
        Ok(bytes) => {
            let content_type = content_type_da_extensao(&canonical_resolved);
            Response::builder()
                .status(StatusCode::OK)
                .header(header::CONTENT_TYPE, content_type)
                .header(
                    header::CACHE_CONTROL,
                    "public, max-age=31536000, immutable",
                )
                .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                .body(bytes)
                .unwrap()
        }
        Err(_) => erro_resposta(
            StatusCode::NOT_FOUND,
            "arquivo de mídia não encontrado".to_string(),
        ),
    }
}

/// Resposta de erro HTTP padronizada para o protocolo dm-media.
fn erro_resposta(status: StatusCode, mensagem: String) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
        .body(mensagem.into_bytes())
        .unwrap()
}

/// Infere o Content-Type com base na extensão do arquivo (magic bytes/extensão).
fn content_type_da_extensao(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "avif" => "image/avif",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        "ogg" => "audio/ogg",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "json" => "application/json",
        "txt" => "text/plain; charset=utf-8",
        "pdf" => "application/pdf",
        "bin" => "application/octet-stream",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn content_type_mapeia_extensoes() {
        assert_eq!(content_type_da_extensao(Path::new("a.png")), "image/png");
        assert_eq!(content_type_da_extensao(Path::new("a.jpg")), "image/jpeg");
        assert_eq!(content_type_da_extensao(Path::new("a.webp")), "image/webp");
        assert_eq!(
            content_type_da_extensao(Path::new("a.map16k")),
            "application/octet-stream"
        );
    }
}
