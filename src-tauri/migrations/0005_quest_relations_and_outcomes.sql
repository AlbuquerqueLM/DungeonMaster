-- =============================================================================
-- DungeonMaster — Migração 0005: Relacionamentos e Desfechos de Missões (Quests)
-- =============================================================================
-- Adiciona colunas para rastreamento de desfecho e vínculos de entidades:
--   outcome_notes: relatório real do desfecho (o que aconteceu na mesa)
--   outcome_resolved_at: timestamp do encerramento da missão
--   resolution_status: status final quando resolvido (COMPLETED/FAILED/ARCHIVED)
--   linked_entities_json: JSON de entidades vinculadas (NPCs e lugares)
-- Cria a tabela quest_outcome_history para histórico de desfechos.
-- =============================================================================

ALTER TABLE quests ADD COLUMN outcome_notes TEXT;
ALTER TABLE quests ADD COLUMN outcome_resolved_at TEXT;
ALTER TABLE quests ADD COLUMN resolution_status TEXT;
ALTER TABLE quests ADD COLUMN linked_entities_json TEXT NOT NULL DEFAULT '[]';

-- Índice para consultas por status de resolução
CREATE INDEX IF NOT EXISTS idx_quests_resolution_status ON quests(resolution_status);

-- Tabela de histórico de desfechos de missões (auditoria do que aconteceu na mesa)
CREATE TABLE IF NOT EXISTS quest_outcome_history (
    id TEXT NOT NULL PRIMARY KEY,
    quest_id TEXT NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    resolution_status TEXT NOT NULL CHECK (resolution_status IN ('COMPLETED', 'FAILED', 'ARCHIVED')),
    outcome_notes TEXT,
    applied_consequences_summary TEXT,
    session_timestamp TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quest_outcome_history_quest_id ON quest_outcome_history(quest_id);
CREATE INDEX IF NOT EXISTS idx_quest_outcome_history_campaign_id ON quest_outcome_history(campaign_id);

-- Atualiza a versão do esquema
INSERT INTO schema_version (version, applied_at) VALUES ('0005', datetime('now'))
ON CONFLICT(version) DO NOTHING;
