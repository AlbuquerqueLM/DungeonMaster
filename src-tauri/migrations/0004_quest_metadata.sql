-- =============================================================================
-- DungeonMaster — Migração 0004: Metadados de Missões (Quests)
-- =============================================================================
-- Adiciona colunas dedicadas de metadados à tabela quests:
--   faction_or_patron: facção ou contratante da missão
--   icon_name: ícone RPG associado à missão
--   archived_at: timestamp de arquivamento (quando status = ARCHIVED)
-- =============================================================================

ALTER TABLE quests ADD COLUMN faction_or_patron TEXT;
ALTER TABLE quests ADD COLUMN icon_name TEXT;
ALTER TABLE quests ADD COLUMN archived_at TEXT;

-- Índice para consultas frequentes por facção/patron
CREATE INDEX IF NOT EXISTS idx_quests_faction ON quests(faction_or_patron);

-- Atualiza a versão do esquema
INSERT INTO schema_version (version, applied_at) VALUES ('0004', datetime('now'))
ON CONFLICT(version) DO NOTHING;
