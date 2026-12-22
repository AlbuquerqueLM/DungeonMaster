-- =============================================================================
-- DungeonMaster — Migração 0003: Expansão da cobertura FTS5
-- =============================================================================
-- Expande o índice global_search_fts para cobrir todas as entidades:
-- SHEET, NPC, LOCATION, QUEST, NARRATION, SPREADSHEET, MAP.
-- Adiciona coluna campaign_id para filtro direto por campanha.
-- Tokenizer: unicode61 remove_diacritics 2 (busca insensível a acentos em PT-BR).
-- =============================================================================

-- Remove triggers antigos que referenciam o esquema FTS5 anterior
DROP TRIGGER IF EXISTS campaigns_ai;
DROP TRIGGER IF EXISTS campaigns_ad;
DROP TRIGGER IF EXISTS campaigns_ad_delete;
DROP TRIGGER IF EXISTS character_sheets_ai;
DROP TRIGGER IF EXISTS character_sheets_ad;
DROP TRIGGER IF EXISTS character_sheets_ad_delete;
DROP TRIGGER IF EXISTS npcs_metadata_ai;
DROP TRIGGER IF EXISTS npcs_metadata_ad;
DROP TRIGGER IF EXISTS npcs_metadata_ad_delete;
DROP TRIGGER IF EXISTS locations_ai;
DROP TRIGGER IF EXISTS locations_ad;
DROP TRIGGER IF EXISTS locations_ad_delete;
DROP TRIGGER IF EXISTS quests_ai;
DROP TRIGGER IF EXISTS quests_ad;
DROP TRIGGER IF EXISTS quests_ad_delete;

-- Remove a tabela virtual FTS5 antiga (não há ALTER TABLE em FTS5)
DROP TABLE IF EXISTS global_search_fts;

-- Recria a tabela virtual com coluna campaign_id e tokenizer com remoção de diacríticos
CREATE VIRTUAL TABLE IF NOT EXISTS global_search_fts USING fts5(
    content_type,   -- 'campaign' | 'character' | 'npc' | 'location' | 'quest' | 'narration' | 'spreadsheet' | 'map'
    entity_id,      -- UUID do registro fonte
    campaign_id,    -- UUID da campanha para isolamento de dados
    title,
    body,
    description,
    secret_notes,
    tokenize = 'unicode61 remove_diacritics 2'
);

-- ---------------------------------------------------------------------------
-- Triggers: campaigns
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS campaigns_ai AFTER INSERT ON campaigns BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('campaign', new.id, new.id, new.name, new.narrator, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS campaigns_ad AFTER UPDATE ON campaigns BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'campaign' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('campaign', new.id, new.id, new.name, new.narrator, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS campaigns_ad_delete AFTER DELETE ON campaigns BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'campaign' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: character_sheets (SHEET - fichas de personagem)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS character_sheets_ai AFTER INSERT ON character_sheets BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('character', new.id, new.campaign_id, new.name, NULL, NULL, new.gm_secret_notes);
END;

CREATE TRIGGER IF NOT EXISTS character_sheets_ad AFTER UPDATE ON character_sheets BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'character' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('character', new.id, new.campaign_id, new.name, NULL, NULL, new.gm_secret_notes);
END;

CREATE TRIGGER IF NOT EXISTS character_sheets_ad_delete AFTER DELETE ON character_sheets BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'character' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: npcs_metadata (NPC - metadados de NPC via character_sheets)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS npcs_metadata_ai AFTER INSERT ON npcs_metadata BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    SELECT 'npc', cs.id, cs.campaign_id, cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad AFTER UPDATE ON npcs_metadata BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'npc' AND entity_id = old.sheet_id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    SELECT 'npc', cs.id, cs.campaign_id, cs.name, NULL, NULL, NULL
    FROM character_sheets cs WHERE cs.id = new.sheet_id;
END;

CREATE TRIGGER IF NOT EXISTS npcs_metadata_ad_delete AFTER DELETE ON npcs_metadata BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'npc' AND entity_id = old.sheet_id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: locations (LOCATION - lugares / cenários)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS locations_ai AFTER INSERT ON locations BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('location', new.id, new.campaign_id, new.name, new.arrival_narration, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS locations_ad AFTER UPDATE ON locations BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'location' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('location', new.id, new.campaign_id, new.name, new.arrival_narration, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS locations_ad_delete AFTER DELETE ON locations BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'location' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: quests (MISSÕES)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS quests_ai AFTER INSERT ON quests BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('quest', new.id, new.campaign_id, new.title, new.objectives_json, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS quests_ad AFTER UPDATE ON quests BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'quest' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('quest', new.id, new.campaign_id, new.title, new.objectives_json, new.description, NULL);
END;

CREATE TRIGGER IF NOT EXISTS quests_ad_delete AFTER DELETE ON quests BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'quest' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: narration_canvases (NARRAÇÃO - telas de narração)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS narration_canvases_ai AFTER INSERT ON narration_canvases BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('narration', new.id, new.campaign_id, new.title, new.nodes_json, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS narration_canvases_ad AFTER UPDATE ON narration_canvases BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'narration' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('narration', new.id, new.campaign_id, new.title, new.nodes_json, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS narration_canvases_ad_delete AFTER DELETE ON narration_canvases BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'narration' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: spreadsheets (PLANILHA)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS spreadsheets_ai AFTER INSERT ON spreadsheets BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('spreadsheet', new.id, new.campaign_id, new.title, new.workbook_data_json, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS spreadsheets_ad AFTER UPDATE ON spreadsheets BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'spreadsheet' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('spreadsheet', new.id, new.campaign_id, new.title, new.workbook_data_json, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS spreadsheets_ad_delete AFTER DELETE ON spreadsheets BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'spreadsheet' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Triggers: maps (MAPA - Mapas Mundi, Regionais e Grids)
-- ---------------------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS maps_ai AFTER INSERT ON maps BEGIN
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('map', new.id, new.campaign_id, new.name, NULL, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS maps_ad AFTER UPDATE ON maps BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'map' AND entity_id = old.id;
    INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
    VALUES ('map', new.id, new.campaign_id, new.name, NULL, NULL, NULL);
END;

CREATE TRIGGER IF NOT EXISTS maps_ad_delete AFTER DELETE ON maps BEGIN
    DELETE FROM global_search_fts WHERE content_type = 'map' AND entity_id = old.id;
END;

-- ---------------------------------------------------------------------------
-- Backfill: popula o FTS5 com dados existentes nas tabelas fonte
-- ---------------------------------------------------------------------------
INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'campaign', id, id, name, narrator, NULL, NULL FROM campaigns;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'character', id, campaign_id, name, NULL, NULL, gm_secret_notes FROM character_sheets;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'npc', cs.id, cs.campaign_id, cs.name, NULL, NULL, NULL
FROM npcs_metadata nm JOIN character_sheets cs ON cs.id = nm.sheet_id;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'location', id, campaign_id, name, arrival_narration, description, NULL FROM locations;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'quest', id, campaign_id, title, objectives_json, description, NULL FROM quests;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'narration', id, campaign_id, title, nodes_json, NULL, NULL FROM narration_canvases;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'spreadsheet', id, campaign_id, title, workbook_data_json, NULL, NULL FROM spreadsheets;

INSERT INTO global_search_fts (content_type, entity_id, campaign_id, title, body, description, secret_notes)
SELECT 'map', id, campaign_id, name, NULL, NULL, NULL FROM maps;

-- ---------------------------------------------------------------------------
-- Registro da versão da migration
-- ---------------------------------------------------------------------------
INSERT INTO schema_version (version, applied_at) VALUES ('0003', datetime('now'))
ON CONFLICT(version) DO NOTHING;
