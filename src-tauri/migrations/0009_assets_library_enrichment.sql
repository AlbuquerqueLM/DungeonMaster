-- =============================================================================
-- DungeonMaster — Migração 0009: Enriquecimento da Biblioteca de Ativos (Passo 24/50)
-- Adiciona colunas de chroma key e tolerância de fundo à tabela `assets_library`
-- para suporte a ativos de combate com remoção de fundo (tokens, cenários, armas, efeitos).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Colunas de enriquecimento na tabela assets_library
-- ---------------------------------------------------------------------------
ALTER TABLE assets_library ADD COLUMN chroma_key_color TEXT;
ALTER TABLE assets_library ADD COLUMN bg_tolerance INTEGER NOT NULL DEFAULT 30
    CHECK (bg_tolerance BETWEEN 0 AND 100);

-- ---------------------------------------------------------------------------
-- Índices para consultas frequentes de filtro na biblioteca de ativos
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_assets_library_category ON assets_library(category);
CREATE INDEX IF NOT EXISTS idx_assets_library_name ON assets_library(name);
CREATE INDEX IF NOT EXISTS idx_assets_library_chroma_key ON assets_library(chroma_key_color);

-- ---------------------------------------------------------------------------
-- Atualiza triggers FTS5 para indexar as novas colunas de texto
-- (chroma_key_color) nos registros de tipo 'asset'.
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS assets_library_ai;
DROP TRIGGER IF EXISTS assets_library_ad;
DROP TRIGGER IF EXISTS assets_library_ad_delete;

CREATE TRIGGER IF NOT EXISTS assets_library_ai AFTER INSERT ON assets_library BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'asset', new.name,
           COALESCE(new.chroma_key_color, '') || ' ' || COALESCE(new.tags_json, ''),
           NULL,
           NULL
    WHERE 1=1;
END;

CREATE TRIGGER IF NOT EXISTS assets_library_ad AFTER UPDATE ON assets_library BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    SELECT 'delete', old.rowid, 'asset', old.name, NULL, NULL, NULL;
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'asset', new.name,
           COALESCE(new.chroma_key_color, '') || ' ' || COALESCE(new.tags_json, ''),
           NULL,
           NULL
    WHERE 1=1;
END;

CREATE TRIGGER IF NOT EXISTS assets_library_ad_delete AFTER DELETE ON assets_library BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, secret_notes)
    SELECT 'delete', old.rowid, 'asset', old.name, NULL, NULL, NULL;
END;

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0009', datetime('now'))
ON CONFLICT(version) DO NOTHING;
