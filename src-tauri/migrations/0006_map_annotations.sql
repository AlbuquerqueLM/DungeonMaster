-- =============================================================================
-- DungeonMaster — Migração 0006: Anotações de Mapa (Passo 18/50)
-- Adiciona colunas para persistência estruturada de marcadores (pins),
-- territórios/facções (polígonos) e rotas salvas no mapa.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Adiciona colunas de anotações à tabela maps
-- ---------------------------------------------------------------------------
ALTER TABLE maps ADD COLUMN territories_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE maps ADD COLUMN routes_json TEXT NOT NULL DEFAULT '[]';

-- ---------------------------------------------------------------------------
-- Índices para performance
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_maps_territories ON maps(territories_json);
CREATE INDEX IF NOT EXISTS idx_maps_routes ON maps(routes_json);

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0006', datetime('now'))
ON CONFLICT(version) DO NOTHING;
