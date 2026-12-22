-- =============================================================================
-- DungeonMaster — Migração 0008: Enriquecimento de NPCs (Passo 21/50)
-- Adiciona colunas de enriquecimento à tabela `npcs_metadata` para a Wiki de
-- NPCs: título/ocupação, facção, voz e trejeitos, resumo de aparência e
-- disposição (Aliado / Neutro / Hostil / Desconhecido).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Colunas de enriquecimento na tabela npcs_metadata
-- ---------------------------------------------------------------------------
ALTER TABLE npcs_metadata ADD COLUMN role_or_title TEXT;
ALTER TABLE npcs_metadata ADD COLUMN faction TEXT;
ALTER TABLE npcs_metadata ADD COLUMN voice_and_mannerisms TEXT;
ALTER TABLE npcs_metadata ADD COLUMN appearance_summary TEXT;
ALTER TABLE npcs_metadata ADD COLUMN disposition TEXT NOT NULL DEFAULT 'UNKNOWN'
    CHECK (disposition IN ('ALLY', 'NEUTRAL', 'HOSTILE', 'UNKNOWN'));

-- ---------------------------------------------------------------------------
-- Índices para consultas frequentes de filtro no diretório de NPCs
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_npcs_disposition ON npc_metadata(disposition);
CREATE INDEX IF NOT EXISTS idx_npcs_faction ON npcs_metadata(faction);
CREATE INDEX IF NOT EXISTS idx_npcs_home_location ON npcs_metadata(home_location_id);

-- ---------------------------------------------------------------------------
-- Atualiza triggers FTS5 para indexar as novas colunas de texto
-- (role_or_title, faction, voice_and_mannerisms, appearance_summary, disposition)
-- nos registros de tipo 'npc'.
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS npcs_metadata_ai;
DROP TRIGGER IF EXISTS npcs_metadata_ad;
DROP TRIGGER IF EXISTS npcs_metadata_ad_delete;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ai AFTER INSERT ON npcs_metadata BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'npc', cs.name,
           COALESCE(new.role_or_title, '') || ' ' || COALESCE(new.faction, '') || ' ' ||
           COALESCE(new.voice_and_mannerisms, '') || ' ' || COALESCE(new.appearance_summary, ''),
           NULL,
           NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad AFTER UPDATE ON npcs_metadata BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    SELECT 'delete', old.rowid, 'npc', cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = old.sheet_id;
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'npc', cs.name,
           COALESCE(new.role_or_title, '') || ' ' || COALESCE(new.faction, '') || ' ' ||
           COALESCE(new.voice_and_mannerisms, '') || ' ' || COALESCE(new.appearance_summary, ''),
           NULL,
           NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad_delete AFTER DELETE ON npcs_metadata BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, secret_notes)
    SELECT 'delete', old.rowid, 'npc', cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = old.sheet_id;
END;

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0008', datetime('now'))
ON CONFLICT(version) DO NOTHING;
