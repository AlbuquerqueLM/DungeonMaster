// ============================================================================
// DungeonMaster — Biblioteca Pública (Passo 46/50)
// Versão mínima funcional para geração do instalador .exe (Passo 49/50)
// ============================================================================

pub mod error;

pub use crate::error::AppError;

pub fn greet() -> Result<String, AppError> {
    Ok("DungeonMaster — VTT pronto para instalação".to_string())
}
