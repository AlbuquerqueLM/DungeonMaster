
## 15. Persistência, Armazenamento de Mídia e Zero-Data-Loss (Passo 07/50)

O `StorageManager` (`src-tauri/src/infrastructure/storage/manager.rs`) resolve o diretório de dados do usuário via `dirs::data_dir()` e constrói a raiz `<app_data>/DungeonMaster/Data`. Toda a persistência reside nessa árvore, nunca na pasta de instalação do `.exe`.

A árvore é criada idempotentemente no boot (`ensure_dirs`):

| Subpasta | Conteúdo |
|----------|----------|
| `/db/` | `dungeonmaster.sqlite` (+ `-wal`, `-shm`) |
| `/media/campaigns/` | Capas de campanhas |
| `/media/portraits/` | Retratos de personagens/NPCs |
| `/media/tokens/` | Tokens de batalha (jogadores, NPCs, monstros, cenários, armas, efeitos) |
| `/media/maps/` | Mapas Mundi, Mapas Regionais, Grids táticos (alta resolução) |
| `/media/thumbnails/` | Miniaturas geradas para carregamento instantâneo |
| `/backups/` | Snapshots de segurança pré-atualização |
| `/logs/` | Logs rotativos de diagnóstico |

### 15.1 Protocolo `dm-media://`

Registrado em `tauri::Builder` via `register_uri_scheme_protocol("dm-media", ...)`. O handler:
- Resolve URIs do formato `dm-media://<categoria>/<arquivo>`.
- Bloqueia *Path Traversal* (`..`, caminhos absolutos, segmento `:`).
- Confirma que o caminho resolvido permanece dentro da raiz da categoria (via `canonicalize` + `starts_with`).
- Retorna os bytes do arquivo com o `Content-Type` adequado.

### 15.2 Banco de dados SQLite (SQLx + PRAGMAs)

- **Driver:** `sqlx::sqlite::SqlitePool` com runtime `tokio`.
- **Pool:** `max_connections(10)`, `min_connections(2)`, `acquire_timeout(5s)`.
- **PRAGMAs aplicados a cada conexão:**
  - `journal_mode = WAL` (leituras simultâneas sem bloqueio em escritas intensas)
  - `synchronous = NORMAL` (velocidade de I/O com segurança contra falhas de app)
  - `foreign_keys = ON` (integridade referencial em cascata)
  - `temp_store = MEMORY`, `cache_size = -64000` (64 MB de cache de RAM)
  - `busy_timeout = 5000` (evita `SQLITE_BUSY` sob rajadas)

### 15.3 Schema e Migrations

Execução automática via `sqlx::migrate!("./migrations")` no boot do Tauri, antes da janela principal.

- **Migration `0001_initial_schema.sql`:** schema relacional completo.
- **Chaves primárias:** UUIDv7 (ordenáveis cronologicamente) armazenadas como `TEXT`.
- **Timestamps:** ISO-8601 em `TEXT`.
- **Colunas JSON:** dados polimórficos dos sistemas de RPG (`settings_json`, `system_data_json`, `xp_log_json`, `fog_of_war_json`, `markers_json`, `objectives_json`, `rewards_json`, `combatants_json`, etc.).
- **CHECK constraints estritas:**
  - `campaigns.system_type`: `'ADD_2E'`, `'HUNTERS_HUNTED'`, `'AVATAR_LEGENDS'`
  - `maps.map_type`: `'WORLD'`, `'REGIONAL'`, `'TACTICAL_GRID'`
  - `quests.status`: `'BACKLOG'`, `'ACTIVE'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'FAILED'`, `'ARCHIVED'`
  - `assets_library.category`: `'TOKEN'`, `'SCENERY'`, `'WEAPON'`, `'EFFECT'`
  - `battles.status`: `'PREPARED'`, `'ACTIVE'`, `'FINISHED'`
- **Tabelas:** `campaigns`, `character_sheets`, `npcs_metadata`, `locations`, `maps`, `quests`, `narration_canvases`, `spreadsheets`, `assets_library`, `battles`, `schema_version`.
- **Índices:** FKs frequentes (`campaign_id`, `is_npc`, `map_type`, `status`, `category`, etc.).
- **Busca global:** tabela virtual `FTS5` `global_search_fts` indexando títulos/nomes/descrições/notas de campanhas, personagens, NPCs, lugares e missões, mantida por triggers automáticos (`AFTER INSERT/UPDATE/DELETE`) para busca em sub-milissegundos.

### 15.4 Estado global (`AppState`)

Injetado via `tauri::Manager::manage`, contendo `SqlitePool` (banco) e `StorageManager` (sistema de arquivos isolado). Disponível a todos os comandos IPC e casos de uso.

### 15.5 Telemetria (`system_health_check` atualizado)

O comando IPC retorna agora, além dos dados de runtime/SO:
- `app_data_path`: caminho exato do diretório AppData isolado
- `db_path`: caminho do banco SQLite
- `sqlite_wal_mode`: booleano confirmando modo WAL ativo
- `last_migration_version`: versão da última migration aplicada
- `db_size_bytes`: tamanho atual do arquivo do banco em bytes
