-- =============================================================================
-- DungeonMaster — Migração 0007: Enriquecimento de Lugares (Passo 20/50)
-- Adiciona colunas de enriquecimento à tabela `locations` para a Wiki de
-- Worldbuilding: ícone RPG, banner, clima/atmosfera e segredos do GM.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Colunas de enriquecimento na tabela locations
-- ---------------------------------------------------------------------------
ALTER TABLE locations ADD COLUMN icon_name TEXT;
ALTER TABLE locations ADD COLUMN banner_image_path TEXT;
ALTER TABLE locations ADD COLUMN climate_atmosphere TEXT;
ALTER TABLE locations ADD COLUMN gm_secrets TEXT;

-- ---------------------------------------------------------------------------
-- Índices para performance de consultas frequentes na Wiki
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_locations_type ON locations(location_type);
CREATE INDEX IF NOT EXISTS idx_locations_icon ON locations(icon_name);

-- ---------------------------------------------------------------------------
-- Atualiza triggers FTS5 para indexar as novas colunas de texto (clima e segredos)
-- nos registros de tipo 'location'.
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS locations_ai;
DROP TRIGGER IF EXISTS locations_ad;
DROP TRIGGER IF EXISTS locations_ad_delete;

CREATE TRIGGER IF NOT EXISTS locations_ai AFTER INSERT ON locations BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES (
        'location',
        new.name,
        COALESCE(new.arrival_narration, '') || ' ' || COALESCE(new.climate_atmosphere, ''),
        new.description,
        new.gm_secrets
    );
END;

CREATE TRIGGER IF NOT EXISTS locations_ad AFTER UPDATE ON locations BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'location', old.name, old.arrival_narration, old.description, old.gm_secrets);
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES (
        'location',
        new.name,
        COALESCE(new.arrival_narration, '') || ' ' || COALESCE(new.climate_atmosphere, ''),
        new.description,
        new.gm_secrets
    );
END;

CREATE TRIGGER IF NOT EXISTS locations_ad_delete AFTER DELETE ON locations BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'location', old.name, old.arrival_narration, old.description, old.gm_secrets);
END;

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0007', datetime('now'))
ON CONFLICT(version) DO NOTHING;
