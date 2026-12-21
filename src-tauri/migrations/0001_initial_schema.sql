-- =============================================================================
-- DungeonMaster — Migração 0001: Schema inicial
-- =============================================================================
-- Chaves primárias: UUIDv7 armazenado como TEXT (ordenáveis cronologicamente).
-- Timestamps: ISO-8601 em TEXT.
-- Colunas JSON: dados polimórficos dos sistemas de RPG.
-- =============================================================================

-- Tabela de controle de versão do esquema (gerenciada pelo sistema).
CREATE TABLE IF NOT EXISTS schema_version (
    version TEXT NOT NULL PRIMARY KEY,
    applied_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- campaigns: Campanhas de RPG
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    narrator TEXT NOT NULL,
    cover_image_path TEXT,
    system_type TEXT NOT NULL CHECK (system_type IN ('ADD_2E', 'HUNTERS_HUNTED', 'AVATAR_LEGENDS')),
    active_battle_id TEXT,
    settings_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- character_sheets: Fichas de personagem (PCs e NPCs)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS character_sheets (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    player_name TEXT NOT NULL DEFAULT '',
    is_npc BOOLEAN NOT NULL DEFAULT 0,
    portrait_path TEXT,
    token_path TEXT,
    system_data_json TEXT NOT NULL DEFAULT '{}',
    xp_log_json TEXT NOT NULL DEFAULT '[]',
    gm_secret_notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- npcs_metadata: Metadados de NPC (1:1 com character_sheets)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS npcs_metadata (
    sheet_id TEXT NOT NULL PRIMARY KEY REFERENCES character_sheets(id) ON DELETE CASCADE,
    home_location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
    personality_traits TEXT NOT NULL DEFAULT '[]',
    motivations TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'alive',
    dialogue_qa_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- locations: Lugares / Cenários (mapa mundi e regionais)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS locations (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    parent_location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    location_type TEXT NOT NULL DEFAULT 'generic',
    government_economy TEXT,
    description TEXT,
    arrival_narration TEXT,
    linked_regional_map_id TEXT REFERENCES maps(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- maps: Mapas Mundi, Mapas Regionais e Grids táticos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maps (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    map_type TEXT NOT NULL CHECK (map_type IN ('WORLD', 'REGIONAL', 'TACTICAL_GRID')),
    image_path TEXT NOT NULL,
    width_px INTEGER NOT NULL DEFAULT 0,
    height_px INTEGER NOT NULL DEFAULT 0,
    scale_config_json TEXT NOT NULL DEFAULT '{}',
    grid_config_json TEXT NOT NULL DEFAULT '{}',
    fog_of_war_json TEXT NOT NULL DEFAULT '{}',
    markers_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- quests: Missões / Quests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quests (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('BACKLOG', 'ACTIVE', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'ARCHIVED')),
    priority INTEGER NOT NULL DEFAULT 0,
    difficulty INTEGER NOT NULL DEFAULT 0,
    description TEXT,
    objectives_json TEXT NOT NULL DEFAULT '[]',
    positive_consequences TEXT,
    negative_consequences TEXT,
    rewards_json TEXT NOT NULL DEFAULT '{}',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- narration_canvases: Telas de narração (narrativos, nós e arestas)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS narration_canvases (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    viewport_json TEXT NOT NULL DEFAULT '{}',
    nodes_json TEXT NOT NULL DEFAULT '[]',
    edges_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- spreadsheets: Planilhas de campanha
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS spreadsheets (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    workbook_data_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- assets_library: Biblioteca de ativos (tokens, cenários, armas, efeitos)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets_library (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('TOKEN', 'SCENERY', 'WEAPON', 'EFFECT')),
    name TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    file_path TEXT NOT NULL,
    thumbnail_path TEXT,
    default_width_cells INTEGER NOT NULL DEFAULT 1,
    default_height_cells INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- battles: Batalhas de combate
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS battles (
    id TEXT NOT NULL PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    grid_map_id TEXT REFERENCES maps(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('PREPARED', 'ACTIVE', 'FINISHED')),
    current_round INTEGER NOT NULL DEFAULT 1,
    active_turn_index INTEGER NOT NULL DEFAULT 0,
    combatants_json TEXT NOT NULL DEFAULT '[]',
    active_effects_json TEXT NOT NULL DEFAULT '[]',
    combat_log_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- Índices para performance de consultas frequentes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_character_sheets_campaign_id ON character_sheets(campaign_id);
CREATE INDEX IF NOT EXISTS idx_character_sheets_is_npc ON character_sheets(is_npc);
CREATE INDEX IF NOT EXISTS idx_locations_campaign_id ON locations(campaign_id);
CREATE INDEX IF NOT EXISTS idx_locations_parent ON locations(parent_location_id);
CREATE INDEX IF NOT EXISTS idx_maps_campaign_id ON maps(campaign_id);
CREATE INDEX IF NOT EXISTS idx_maps_type ON maps(map_type);
CREATE INDEX IF NOT EXISTS idx_quests_campaign_id ON quests(campaign_id);
CREATE INDEX IF NOT EXISTS idx_quests_status ON quests(status);
CREATE INDEX IF NOT EXISTS idx_assets_library_campaign_id ON assets_library(campaign_id);
CREATE INDEX IF NOT EXISTS idx_assets_library_category ON assets_library(category);
CREATE INDEX IF NOT EXISTS idx_battles_campaign_id ON battles(campaign_id);
CREATE INDEX IF NOT EXISTS idx_battles_status ON battles(status);
CREATE INDEX IF NOT EXISTS idx_npcs_home_location ON npcs_metadata(home_location_id);

-- ---------------------------------------------------------------------------
-- Tabela virtual FTS5 para busca global instantânea
-- Indexa títulos, nomes, descrições e notas de campanhas, personagens, NPCs,
-- lugares e missões.
-- ---------------------------------------------------------------------------
CREATE VIRTUAL TABLE IF NOT EXISTS global_search_fts USING fts5(
    content_type,   -- 'campaign' | 'character' | 'npc' | 'location' | 'quest'
    title,
    body,
    description,
    secret_notes,
    tokenize = 'unicode61'
);

-- ---------------------------------------------------------------------------
-- Triggers: mantém o FTS5 sincronizado com campaigns
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS campaigns_ai AFTER INSERT ON campaigns BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('campaign', new.name, new.narrator, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS campaigns_ad AFTER UPDATE ON campaigns BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'campaign', old.name, old.narrator, NULL, NULL);
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('campaign', new.name, new.narrator, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS campaigns_ad_delete AFTER DELETE ON campaigns BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'campaign', old.name, old.narrator, NULL, NULL);
END;

-- ---------------------------------------------------------------------------
-- Triggers: mantém o FTS5 sincronizado com character_sheets
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS character_sheets_ai AFTER INSERT ON character_sheets BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('character', new.name, NULL, NULL, new.gm_secret_notes);
END;

CREATE TRIGGER IF NOT EXISTS character_sheets_ad AFTER UPDATE ON character_sheets BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'character', old.name, NULL, NULL, old.gm_secret_notes);
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('character', new.name, NULL, NULL, new.gm_secret_notes);
END;

CREATE TRIGGER IF NOT EXISTS character_sheets_ad_delete AFTER DELETE ON character_sheets BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'character', old.name, NULL, NULL, old.gm_secret_notes);
END;

-- ---------------------------------------------------------------------------
-- Triggers: mantém o FTS5 sincronizado com npcs_metadata (via character_sheets)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS npcs_metadata_ai AFTER INSERT ON npcs_metadata BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'npc', cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad AFTER UPDATE ON npcs_metadata BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    SELECT 'delete', old.rowid, 'npc', cs.name, NULL, NULL
    FROM character_sheets cs WHERE cs.id = old.sheet_id;
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    SELECT 'npc', cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad_delete AFTER DELETE ON npcs_metadata BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    SELECT 'delete', old.rowid, 'npc', cs.name, NULL, NULL
    FROM character_sheets cs WHERE cs.id = old.sheet_id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: mantém o FTS5 sincronizado com locations
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS locations_ai AFTER INSERT ON locations BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('location', new.name, new.arrival_narration, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS locations_ad AFTER UPDATE ON locations BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'location', old.name, old.arrival_narration, old.description, NULL);
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('location', new.name, new.arrival_narration, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS locations_ad_delete AFTER DELETE ON locations BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'location', old.name, old.arrival_narration, old.description, NULL);
END;

-- ---------------------------------------------------------------------------
-- Triggers: mantém o FTS5 sincronizado com quests
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS quests_ai AFTER INSERT ON quests BEGIN
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('quest', new.title, new.objectives_json, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS quests_ad AFTER UPDATE ON quests BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'quest', old.title, old.objectives_json, old.description, NULL);
    INSERT INTO global_search_fts (content_type, title, body, description, secret_notes)
    VALUES ('quest', new.title, new.objectives_json, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS quests_ad_delete AFTER DELETE ON quests BEGIN
    INSERT INTO global_search_fts(global_search_fts, rowid, content_type, title, body, description, secret_notes)
    VALUES ('delete', old.rowid, 'quest', old.title, old.objectives_json, old.description, NULL);
END;

-- ---------------------------------------------------------------------------
-- Registro da versão da migration aplicada
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0001', datetime('now'))
ON CONFLICT(version) DO NOTHING;
