-- =============================================================================
-- DungeonMaster — Migração 0010: Iniciativa e Turnos de Combate (Passo 27/50)
-- Adiciona tabela combatents e colunas de rastreamento de iniciativa/turno
-- à tabela battles para suporte ao rastreador de iniciativa.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tabela combatants: combatentes individuais de uma batalha
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS combatants (
    id TEXT NOT NULL PRIMARY KEY,
    battle_id TEXT NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    faction TEXT NOT NULL CHECK (faction IN ('PARTY', 'ALLY', 'ENEMY', 'NEUTRAL')),
    grid_x INTEGER NOT NULL DEFAULT 0,
    grid_y INTEGER NOT NULL DEFAULT 0,
    width_cells INTEGER NOT NULL DEFAULT 1,
    height_cells INTEGER NOT NULL DEFAULT 1,
    token_path TEXT,
    hp INTEGER NOT NULL DEFAULT 0,
    max_hp INTEGER NOT NULL DEFAULT 0,
    ac INTEGER NOT NULL DEFAULT 10,
    initiative INTEGER NOT NULL DEFAULT 0,
    initiative_bonus INTEGER NOT NULL DEFAULT 0,
    initiative_roll_value INTEGER NOT NULL DEFAULT 0,
    conditions_json TEXT NOT NULL DEFAULT '[]',
    turn_action_state TEXT NOT NULL DEFAULT 'NORMAL'
        CHECK (turn_action_state IN ('NORMAL', 'DELAYED', 'READY_ACTION', 'DEFEATED')),
    is_alive BOOLEAN NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- Colunas de rastreamento de turno na tabela battles
-- ---------------------------------------------------------------------------
ALTER TABLE battles ADD COLUMN current_turn_index INTEGER NOT NULL DEFAULT 0;
ALTER TABLE battles ADD COLUMN initiative_mode TEXT NOT NULL DEFAULT 'ALL'
    CHECK (initiative_mode IN ('ALL', 'NPCS_ONLY', 'RESET'));
ALTER TABLE battles ADD COLUMN round_started_at TEXT;

-- ---------------------------------------------------------------------------
-- Índices para performance de consultas de iniciativa
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_combatants_battle_id ON combatants(battle_id);
CREATE INDEX IF NOT EXISTS idx_combatants_initiative ON combatants(initiative);
CREATE INDEX IF NOT EXISTS idx_battles_initiative_mode ON battles(initiative_mode);

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0010', datetime('now'))
ON CONFLICT(version) DO NOTHING;
