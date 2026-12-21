# DungeonMaster ‚Äî ARCHITECTURE.md

Documento vivo de governan√ßa t√©cnica. Deve ser consultado e atualizado ao final de **cada** uma das 50 etapas.

---

## 1. Vis√£o geral

**DungeonMaster** √© uma su√≠te enterprise de gest√£o, administra√ß√£o e transmiss√£o ao vivo (VTT/Live) de mesas de RPG.
√â um **desktop h√≠brido nativo**: frontend web (React) executado dentro de um Webview, com backend em Rust orquestrado pelo **Tauri v2**.

## 2. Stack tecnol√≥gica

| Camada | Tecnologia | Justificativa |
|--------|-----------|---------------|
| Runtime / Desktop | Tauri v2 | Baixo overhead, bin√°rio √∫nico, Webview do SO, APIs de sistema seguras |
| Backend / SO | Rust (Edition 2021) | Seguran√ßa de mem√≥ria, concorr√™ncia (tokio), manipula√ß√£o de arquivos pesados (mapas 16k) |
| Frontend / UI | React 18 + TypeScript 5 (strict) | Ecossistema maduro, tipagem estrita, renderiza√ß√£o declarativa |
| Build tool | Vite + SWC | Compila√ß√£o instant√¢nea (HMR r√°pido) |
| Estiliza√ß√£o | TailwindCSS + CSS Variables | Dark Mode de alto contraste, design tokens din√¢micos |
| Estado global | Zustand (immer + persist) | Reatividade de alta frequ√™ncia (c√¢mera, combate), persist√™ncia leve |
| Sincroniza√ß√£o ass√≠ncrona | TanStack Query | Cache e sincronia com comandos IPC do Tauri |
| WASM (prepara√ß√£o) | Rust ‚Üí WASM | Raycasting de Fog of War e pathfinding no frontend |
| Scripting (prepara√ß√£o) | Python / Lua | Engine de regras customizadas (etapas futuras) |

## 3. Organiza√ß√£o do monorepo

```
dungeonmaster/
‚îú‚îÄ package.json, vite.config.ts, tsconfig.json, tailwind.config.js, ...
‚îú‚îÄ index.html
‚îú‚îÄ src/                          # Frontend (React + TS)
‚îÇ  ‚îú‚îÄ core/                      # ipcClient (invoke tipado), interceptadores, constantes
‚îÇ  ‚îú‚îÄ shared/                    # Design System, tipos globais, hooks, store (zustand)
‚îÇ  ‚îú‚îÄ modules/                   # M√≥dulos por dom√≠nio funcional
‚îÇ  ‚îÇ  ‚îú‚îÄ home/                   # Grupo In√≠cio
‚îÇ  ‚îÇ  ‚îú‚îÄ campaign/               # Narra√ß√µes, Planilhas, Miss√µes, Fichas
‚îÇ  ‚îÇ  ‚îú‚îÄ worldbuilding/          # Mapa Mundi, Mapas Regionais, Lugares, NPCs, Grids
‚îÇ  ‚îÇ  ‚îú‚îÄ combat/                 # Batalha, Tokens, Cen√°rios, Armas, Efeitos
‚îÇ  ‚îÇ  ‚îú‚îÄ live/                   # Vis√£o do Espectador, Live, Mensagens, Jogadores
‚îÇ  ‚îÇ  ‚îî‚îÄ settings/               # Configura√ß√µes
‚îÇ  ‚îî‚îÄ test/                      # Setup Vitest (jsdom)
‚îú‚îÄ src-tauri/                    # Backend (Rust)
‚îÇ  ‚îú‚îÄ Cargo.toml
‚îÇ  ‚îú‚îÄ build.rs
‚îÇ  ‚îú‚îÄ tauri.conf.json
‚îÇ  ‚îú‚îÄ capabilities/default.json
‚îÇ  ‚îú‚îÄ migrations/                # Migrations SQL embutidas (ex: 0001_initial_schema.sql)
‚îÇ  ‚îú‚îÄ windows/                   # Hooks NSIS do instalador Windows
‚îÇ  ‚îÇ  ‚îî‚îÄ installer.nsh
‚îÇ  ‚îî‚îÄ src/
‚îÇ     ‚îú‚îÄ main.rs                 # Entry Tauri, invoke_handler, setup, inje√ß√£o de AppState
‚îÇ     ‚îú‚îÄ app_state.rs            # Estado global (SqlitePool + StorageManager + BackupService) via Manager::manage
‚îÇ     ‚îú‚îÄ error.rs                # AppError unificado (thiserror + serde)
‚îÇ     ‚îú‚îÄ domain/                 # Entidades puras, VOs, Traits (campaign, combat, cartography, live_session, rule_system, health)
‚îÇ     ‚îú‚îÄ application/            # Casos de uso, DTOs (serde)
‚îÇ     ‚îú‚îÄ infrastructure/
‚îÇ     ‚îÇ  ‚îú‚îÄ backup/              # BackupService (VACUUM INTO, zip + SHA-256, rota√ß√£o 7 backups)
‚îÇ     ‚îÇ  ‚îú‚îÄ database/            # Pool SQLx (SqlitePoolOptions), PRAGMAs, conex√£o, migrations
‚îÇ     ‚îÇ  ‚îú‚îÄ storage/             # StorageManager (AppData isolado, √°rvore de diret√≥rios)
‚îÇ     ‚îÇ  ‚îî‚îÄ telemetry/           # Pipeline de logging (tracing-subscriber + tracing-appender + panic hook)
‚îÇ     ‚îî‚îÄ presentation/
‚îÇ        ‚îú‚îÄ commands.rs          # Comandos #[tauri::command] (health, backup, diagn√≥sticos, pasta de dados)
‚îÇ        ‚îî‚îÄ media_protocol.rs    # Protocolo customizado dm-media:// (streaming, anti-path-traversal, 403)
‚îî‚îÄ Governan√ßa
   ‚îú‚îÄ ARCHITECTURE.md
   ‚îî‚îÄ PROGRESS.md
```

## 4. Padr√µes de projeto adotados

- **SOLID**: responsabilidade √∫nica, aberto/fechado, substitui√ß√£o de Liskov, segrega√ß√£o de interface, invers√£o de depend√™ncia.
- **DDD (Domain-Driven Design)**: camada `domain/` agn√≥stica de framework (entidades, value objects, traits de reposit√≥rio); `application/` orquestra casos de uso; `infrastructure/` implementa detalhes concretos; `presentation/` exp√µe apenas via IPC.
- **Strategy**: resolu√ß√£o de regras de sistema (D&D 5e / Pathfinder / Tormenta) via traits intercambi√°veis.
- **Observer**: Zustand assina slices de estado; componentes reagem a mudan√ßas de c√¢mbio de c√¢mera/combate.
- **Camadas estritas**: `domain` n√£o conhece `application`/`infrastructure`/`presentation`; `application` conhece `domain`; `infrastructure` e `presentation` conhecem `domain` e `application`.

## 5. Conven√ß√µes de nomenclatura

- **Rust**: `snake_case` para arquivos, m√≥dulos, fun√ß√µes e vari√°veis; `PascalCase` para types, traits, enums, structs; erros em `AppError` com c√≥digo est√°tico (`code()`) + mensagem.
- **TypeScript**: `PascalCase` para componentes/types/interfaces; `camelCase` para vari√°veis/fun√ß√µes; constantes em `SCREAMING_SNAKE` ou `camelCase` conforme contexto; arquivos de p√°gina `page.tsx`, √≠ndice `index.ts`.
- **IPC**: comandos em `snake_case` (ex. `system_health_check`).
- **CSS**: classes utilit√°rias Tailwind; vari√°veis de design system prefixadas `--dm-*`.

## 6. Modelo de comunica√ß√£o

- **IPC (Rust ‚Üî React)**: `tauri::command` invocado via `@tauri-apps/api` `invoke`. Retornos e erros serializados com `serde`.
- **Comandos IPC expostos:**
  - `system_health_check`: telemetria de runtime/SO, armazenamento isolado, status WAL, √∫ltima migration, tamanho do banco.
  - `create_manual_backup`: cria backup manual via `VACUUM INTO` + zip + SHA-256.
  - `list_backups`: lista backups dispon√≠veis em `/backups/` com metadados e hash SHA-256.
  - `restore_backup`: restaura backup validado com backup de emerg√™ncia pr√©-sobrescrita.
  - `get_app_diagnostics`: retornando vers√£o do build, caminho de instala√ß√£o vs caminho de dados isolado, lista de backups, √∫ltimos eventos de log.
  - `open_data_folder`: abre o diret√≥rio `Data` no gerenciador de arquivos do SO.
- **Protocolo URI customizado `dm-media://`**: registrado via `tauri::Builder::register_uri_scheme_protocol`. Serve arquivos de m√≠dia armazenados na pasta isolada do usu√°rio. Suporta `dm-media://localhost/<categoria>/<arquivo>`. O handler bloqueia ativamente *Path Traversal* (`..`, caminhos absolutos, segmento `:`) retornando HTTP `403 Forbidden`, e restringe o acesso ao escopo da categoria de m√≠dia (`campaigns`, `portraits`, `tokens`, `maps`, `thumbnails`). Retorna headers `Cache-Control: public, max-age=31536000, immutable` e `Access-Control-Allow-Origin: *` para compatibilidade com texturas WebGL.
- **WebSocket/HTTP local**: servidor embarcado em Axum (etapas futuras) para transmiss√£o ao vivo de espectadores (Live/VTT).
- **Contrato de erro**: `AppError` serializado como `{ code: string, message: string }` (tag `code`, content `message`). O TypeScript consome via `DmError`.
- **Estado sincronizado**: TanStack Query faz cache das chamadas IPC; Zustand gerencia estado local reativo (tema, c√¢mera, combate).

## 7. Regras de isolamento de dados

- **Regra cr√≠tica (Zero-Data-Loss):** NENHUM dado de usu√°rio, banco de dados, log, cache ou arquivo de imagem √© gravado na pasta de instala√ß√£o do execut√°vel (ex: `C:\Program Files\DungeonMaster`). Todo o armazenamento persistente reside exclusivamente em um diret√≥rio dedicado do usu√°rio (`%LOCALAPPDATA%\DungeonMaster\Data` no Windows / `~/.local/share/DungeonMaster/Data` no Linux), gerenciado pelo `StorageManager`.
- **Instalador Windows (NSIS):** O instalador `DungeonMaster_Setup.exe` usa `installMode: "currentUser"` e sobrescreve apenas bin√°rios/resources na atualiza√ß√£o, **nunca tocando ou limpando** a pasta isolada de dados. O desinstalador pergunta explicitamente se o usu√°rio deseja manter ou remover os dados das campanhas (padr√£o seguro: manter).
- **Backup transacional:** Antes de aplicar migrations no startup, um backup autom√°tico √© criado via `VACUUM INTO` (snapshot consistente a quente em modo WAL). Backups s√£o compactados em `.zip` com Deflate, contendo `manifest.json` com hash SHA-256. Rota√ß√£o mant√©m os √∫ltimos 7 backups autom√°ticos.
- Cada m√≥dulo de dom√≠nio √© isolado; n√£o h√° importa√ß√£o direta de `modules/*` dentro de outro `modules/*` sem passar por camada compartilhada (`shared/`) ou caso de uso (`application/`).
- Banco de dados embarcado (SQLite) acessado apenas via `infrastructure/database/`; `domain/` exp√µe traits de reposit√≥rio.
- Arquivos pesados (mapas 16k) manipulados no backend Rust; o frontend recebe apenas metadados/tiles via IPC ou protocolo `dm-media://`.
- N√£o armazenar segredos em estado global persistido (Zustand `persist` apenas prefer√™ncias de UI).
- Backups pr√©-atualiza√ß√£o s√£o armazenados em `/backups/` dentro do diret√≥rio de dados do usu√°rio, garantindo recupera√ß√£o em atualiza√ß√µes futuras do execut√°vel `.exe`.

## 8. Qualidade est√°tica

- TypeScript: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`.
- ESLint: regras TypeScript estritas + React Hooks; `--max-warnings 0`.
- Prettier: formata√ß√£o determin√≠stica (`prettier --check`).
- Vitest + React Testing Library + jsdom.
- Rust: `cargo test` e `cargo clippy -- -D warnings` devem passar sem alertas.

## 9. Prepara√ß√£o poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para c√°lculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.

## 15. Design System ‚Äî Tokens Sem√¢nticos e Dark Mode (Passo 04/50)

## 10. Persist√™ncia, Armazenamento de M√≠dia e Zero-Data-Loss (Passo 02/50)

### 10.1 Isolamento de diret√≥rios (`StorageManager`)

O `StorageManager` (`src-tauri/src/infrastructure/storage/manager.rs`) resolve o diret√≥rio de dados do usu√°rio via `dirs::data_dir()` e constr√≥i a raiz `<app_data>/DungeonMaster/Data`. Toda a persist√™ncia reside nessa √°rvore, nunca na pasta de instala√ß√£o do `.exe`.

A √°rvore √© criada idempotentemente no boot (`ensure_dirs`):

| Subpasta | Conte√∫do |
|----------|----------|
| `/db/` | `dungeonmaster.sqlite` (+ `-wal`, `-shm`) |
| `/media/campaigns/` | Capas de campanhas |
| `/media/portraits/` | Retratos de personagens/NPCs |
| `/media/tokens/` | Tokens de batalha (jogadores, NPCs, monstros, cen√°rios, armas, efeitos) |
| `/media/maps/` | Mapas Mundi, Mapas Regionais, Grids t√°ticos (alta resolu√ß√£o) |
| `/media/thumbnails/` | Miniaturas geradas para carregamento instant√¢neo |
| `/backups/` | Snapshots de seguran√ßa pr√©-atualiza√ß√£o |
| `/logs/` | Logs rotativos de diagn√≥stico |

### 10.2 Protocolo `dm-media://`

Registrado em `tauri::Builder` via `register_uri_scheme_protocol("dm-media", ...)`. O handler:
- Resolve URIs do formato `dm-media://<categoria>/<arquivo>`.
- Bloqueia *Path Traversal* (`..`, caminhos absolutos, segmento `:`).
- Confirma que o caminho resolvido permanece dentro da raiz da categoria (via `canonicalize` + `starts_with`).
- Retorna os bytes do arquivo com o `Content-Type` adequado.

### 10.3 Banco de dados SQLite (SQLx + PRAGMAs)

- **Driver:** `sqlx::sqlite::SqlitePool` com runtime `tokio`.
- **Pool:** `max_connections(10)`, `min_connections(2)`, `acquire_timeout(5s)`.
- **PRAGMAs aplicados a cada conex√£o:**
  - `journal_mode = WAL` (leituras simult√¢neas sem bloqueio em escritas intensas)
  - `synchronous = NORMAL` (velocidade de I/O com seguran√ßa contra falhas de app)
  - `foreign_keys = ON` (integridade referencial em cascata)
  - `temp_store = MEMORY`, `cache_size = -64000` (64 MB de cache em RAM)
  - `busy_timeout = 5000` (evita `SQLITE_BUSY` sob rajadas)

### 10.4 Schema e Migrations

Execu√ß√£o autom√°tica via `sqlx::migrate!("./migrations")` no boot do Tauri, antes da janela principal.

- **Migration `0001_initial_schema.sql`:** schema relacional completo.
- **Chaves prim√°rias:** UUIDv7 (orden√°veis cronologicamente) armazenadas como `TEXT`.
- **Timestamps:** ISO-8601 em `TEXT`.
- **Colunas JSON:** dados polim√≥rficos dos sistemas de RPG (`settings_json`, `system_data_json`, `xp_log_json`, `fog_of_war_json`, `markers_json`, `objectives_json`, `rewards_json`, `combatants_json`, etc.).
- **CHECK constraints estritas:**
  - `campaigns.system_type`: `'ADD_2E'`, `'HUNTERS_HUNTED'`, `'AVATAR_LEGENDS'`
  - `maps.map_type`: `'WORLD'`, `'REGIONAL'`, `'TACTICAL_GRID'`
  - `quests.status`: `'BACKLOG'`, `'ACTIVE'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'FAILED'`, `'ARCHIVED'`
  - `assets_library.category`: `'TOKEN'`, `'SCENERY'`, `'WEAPON'`, `'EFFECT'`
  - `battles.status`: `'PREPARED'`, `'ACTIVE'`, `'FINISHED'`
- **Tabelas:** `campaigns`, `character_sheets`, `npcs_metadata`, `locations`, `maps`, `quests`, `narration_canvases`, `spreadsheets`, `assets_library`, `battles`, `schema_version`.
- **√çndices:** FKs frequentes (`campaign_id`, `is_npc`, `map_type`, `status`, `category`, etc.).
- **Busca global:** tabela virtual `FTS5` `global_search_fts` indexando t√≠tulos/nomes/descri√ß√µes/notas de campanhas, personagens, NPCs, lugares e miss√µes, mantida por triggers autom√°ticos (`AFTER INSERT/UPDATE/DELETE`) para busca em sub-milissegundos.

### 10.5 Estado global (`AppState`)

Injetado via `tauri::Manager::manage`, contendo `SqlitePool` (banco) e `StorageManager` (sistema de arquivos isolado). Dispon√≠vel a todos os comandos IPC e casos de uso.

### 10.6 Telemetria (`system_health_check` atualizado)

O comando IPC retorna agora, al√©m dos dados de runtime/SO:
- `app_data_path`: caminho exato do diret√≥rio AppData isolado
- `db_path`: caminho do banco SQLite
- `sqlite_wal_mode`: booleano confirmando modo WAL ativo
- `last_migration_version`: vers√£o da √∫ltima migration aplicada
- `db_size_bytes`: tamanho atual do arquivo do banco em bytes

## 11. Release Engineering ‚Äî Instalador Windows NSIS (Passo 03/50)

O instalador `DungeonMaster_Setup.exe` √© gerado com **NSIS** (`targets: ["nsis"]` no `tauri.conf.json`):

- **`installMode: "currentUser"`**: evita problemas de eleva√ß√£o de privil√©gio UAC e garante acesso consistente ao perfil do usu√°rio.
- **Atualiza√ß√£o sobreposta (overwrite):** ao executar uma nova vers√£o do instalador, apenas bin√°rios e recursos do programa s√£o sobrescritos. A pasta isolada `%LOCALAPPDATA%\DungeonMaster\Data` √© **nunca tocada ou limpa**.
- **Hook NSIS customizado** (`src-tauri/windows/installer.nsh`):
  - Na instala√ß√£o: verifica se o diret√≥rio de dados j√° existe; se n√£o, cria a √°rvore vazia (`/db/`, `/media/{campaigns,portraits,tokens,maps,thumbnails}/`, `/backups/`, `/logs/`).
  - Na desinstala√ß√£o: pergunta explicitamente se o usu√°rio deseja manter ou remover os dados das campanhas (padr√£o seguro: **manter**).

## 12. Motor de Backup Transacional At√¥mico (Passo 03/50)

O `BackupService` (`src-tauri/src/infrastructure/backup/service.rs`) garante Zero-Data-Loss:

- **Snapshot consistente a quente:** utiliza `VACUUM INTO '<caminho>'` do SQLite via SQLx. Nunca usa `std::fs::copy` enquanto o banco est√° em modo WAL (evita corrup√ß√£o).
- **Compacta√ß√£o:** o snapshot √© compactado em `.zip` com compress√£o Deflate, nomeado como `dm_backup_v<vers√£o>_<timestamp>.zip`, contendo o banco `.sqlite` e um `manifest.json` com hash **SHA-256** para valida√ß√£o de integridade.
- **Rota√ß√£o inteligente:** mant√©m automaticamente os √∫ltimos **7 backups autom√°ticos**, expurgando os mais antigos de forma ass√≠ncrona.
- **Restaura√ß√£o segura:** `restore_backup(backup_filename)` valida o hash SHA-256, cria um backup de emerg√™ncia do estado atual antes de sobrescrever, e restaura o banco validado.
- **Execu√ß√£o no backup:** um backup autom√°tico √© executado no boot **antes** das migrations do SQLite.

## 13. Observabilidade & Logs Estruturados Rotativos (Passo 03/50)

O pipeline de logging (`src-tauri/src/infrastructure/telemetry/logger.rs`) utiliza:

- **`tracing-subscriber`** com `EnvFilter`: n√≠vel `INFO` em produ√ß√£o, `DEBUG` em desenvolvimento.
- **`tracing-appender`** com `RollingFileAppender`: rota√ß√£o di√°ria de arquivos em `%LOCALAPPDATA%\DungeonMaster\Data\logs\dungeonmaster.log`.
- **Hook global de panic** (`std::panic::set_hook`): registra o backtrace completo no arquivo de log antes de qualquer encerramento inesperado.
- **Logs em JSON** para facilitar ingest√£o em sistemas de observabilidade externa.

## 14. Prepara√ß√£o poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para c√°lculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.

## 15. Design System ‚Äî Tokens Sem√¢nticos e Dark Mode (Passo 04/50)
## 15. Design System ó Tokens Sem‚nticos e Dark Mode (Passo 04/50)

O Design System do DungeonMaster È construÌdo sobre CSS Custom Properties (\src/shared/theme/tokens.css\) integrado ao TailwindCSS, projetado especificamente para ambientes de mesa de RPG com iluminaÁ„o reduzida (Dark Mode exclusivo de alto contraste e estÈtica *Dark Fantasy / Arcane UI*).

### 15.1 Hierarquia de SuperfÌcies (Elevation Layers)

| Token | Valor | Uso |
|-------|-------|-----|
| \--dm-bg-void\ | \#090A0F\ | Fundo profundo de canvas e ·reas externas |
| \--dm-bg-obsidian\ | \#11131A\ | Background principal da aplicaÁ„o e painÈis base |
| \--dm-bg-slate\ | \#181B24\ | Cards, containers elevados e sidebars |
| \--dm-bg-elevated\ | \#212634\ | Modais, dropdowns, popovers e estados de hover |
| \--dm-bg-interactive\ | \#2B3142\ | Elementos ativos e seleÁıes |

### 15.2 Paleta Sem‚ntica & Acentos Tem·ticos

| Token | Valor | Uso |
|-------|-------|-----|
| \--dm-accent-gold\ | \#D4AF37\ | AÁ„o prim·ria, destaques arcanos, bordas de foco |
| \--dm-accent-crimson\ | \#DC2626\ | Combate, dano, alertas crÌticos, PV baixo |
| \--dm-accent-emerald\ | \#10B981\ | Cura, sucesso, conexıes ativas no Modo Live |
| \--dm-accent-arcane\ | \#6366F1\ | Magia, condiÁıes especiais, links de narraÁ„o |

### 15.3 Tipografia

| Token | Fonte | Uso |
|-------|-------|-----|
| \--dm-font-display\ | Cinzel | TÌtulos tem·ticos com tracking refinado |
| \--dm-font-ui\ | Inter / Plus Jakarta Sans | Interface funcional |
| \--dm-font-mono\ | JetBrains Mono | Dados numÈricos, tabelas, planilhas (com \	abular-nums\) |

### 15.4 Scrollbars Nativas

Scrollbars finas e escuras (\::-webkit-scrollbar\) com track em \--dm-bg-obsidian\ e thumb em \--dm-bg-slate\, integradas ‡ estÈtica Dark Mode.

## 16. Motor de Iconografia RPG (Passo 04/50)

O motor de iconografia est· em \src/shared/components/icons/\ e È baseado em:

- **\@iconify/react\** com pacotes offline: \@iconify-json/game-icons\, \@iconify-json/tabler\, \@iconify-json/lucide\ ó mais de 4.500 Ìcones funcionam 100% offline, sem CDN.
- **SVGs customizados locais** de RPG-Awesome (dragon, sword, shield, skull, potion, spell, map, crossed-swords, heart, dice-d20, users, target, alert-triangle, check, close) para funcionamento completo sem conex„o de rede.

### 16.1 Componente \RpgIcon\

Propriedades:
- \
ame\: suporte direto a prefixos (\game-icons:broadsword\, \a:dragon\, \	abler:map-pin\, \lucide:swords\).
- \ariant\: \'default' \| 'embossed' \| 'glow-gold' \| 'glow-crimson' \| 'glow-arcane' \| 'badge'\ ó aplica filtros SVG \drop-shadow\, bordas met·licas ou fundo circular estilizado.
- \size\: presets (\xs\, \sm\, \md\, \lg\, \xl\) ou valor numÈrico em pixels.
- \spin\: animaÁ„o de rotaÁ„o para Ìcones de carregamento.

### 16.2 Componente \IconPickerModal\

Seletor visual de Ìcones RPG com:
- Busca instant‚nea em memÛria.
- Filtro por categoria (Armas, Magias, Monstros, Status/CondiÁıes, Mapas/Lugares, UI/Controles).
- VirtualizaÁ„o via CSS grid para renderizar milhares de SVGs sem travar a interface.
- Usado pelo narrador ao criar missıes, condiÁıes, marcadores de mapa e nÛs de narraÁ„o.

### 16.3 AtribuiÁ„o de LicenÁas (Tela "Sobre / CrÈditos")

| Conjunto | LicenÁa | Fonte |
|----------|---------|-------|
| Game-icons.net | CC BY 3.0 | game-icons.net |
| RPG-Awesome | BSD-2-Clause | RPGAwesome.com |
| Tabler Icons | MIT | tabler-icons.io |
| Lucide | ISC | lucide.dev |

## 17. Biblioteca de Primitivos de UI (Passo 04/50)

Os componentes atÙmicos est„o em \src/shared/components/ui/\ e s„o altamente polidos, acessÌveis (suporte a teclado e ARIA) e padronizados:

| Componente | Variantes/Recursos |
|------------|-------------------|
| \Button\ | \primary-gold\, \secondary-slate\, \danger-crimson\, \ghost\, \outline\; tamanhos \sm/md/lg\; estado \loading\ com spinner; Ìcones esquerdo/direito |
| \Input\ | ValidaÁ„o visual, prefixo/sufixo, variantes \default/error/success\ |
| \Textarea\ | ValidaÁ„o visual, linhas configur·veis |
| \Select\ | Estilo consistente com campos de formul·rio |
| \NumberStepper\ | Controles \+/-\ r·pidos para PV, XP, deslocamento; \min/max/step\ |
| \Card\ | Container elevado, cabeÁalho opcional (tÌtulo, subtÌtulo, Ìcone RPG, aÁıes), rodapÈ |
| \Panel\ | Container lateral/principal com cabeÁalho e conte˙do scroll·vel |
| \Badge\ | Etiquetas sem‚nticas: \default\, \gold\, \crimson\, \emerald\, \rcane\, \slate\ |
| \Modal\ | Overlay com backdrop blur, animaÁ„o de entrada/saÌda, fechamento via \Esc\ |
| \Drawer\ | Painel lateral com animaÁ„o de slide, fechamento via \Esc\ |
| \Tooltip\ | Tooltip rico com suporte a atalhos de teclado em \<kbd>\ |
| \EmptyState\ | Componente padr„o para abas vazias com Ìcone RPG, tÌtulo, descriÁ„o e bot„o de aÁ„o |

Todos os componentes seguem as convenÁıes de nomenclatura (PascalCase para componentes, \dm-*\ para CSS variables) e s„o exportados via barrel em \src/shared/components/ui/index.ts\.

## 18. Showcase de ValidaÁ„o Visual

Acesse a partir da tela inicial (bot„o "Design System") em \src/modules/home/showcase.tsx\. Exibe:
- Paleta completa de cores Dark Mode com amostras visuais.
- Todos os primitivos de UI em funcionamento.
- DemonstraÁ„o interativa do \IconPickerModal\ carregando Ìcones offline de \game-icons\ e \lucide\.
- DemonstraÁ„o de \Modal\ e \Drawer\ com fechamento via \Esc\.

## 19. AppShell ó Casca Principal da Aplicacao (Passo 05/50)

O AppShell (src/shared/components/layout/AppShell.tsx) e a casca principal que integra a Sidebar e o WorkspaceTabs, gerenciando o estado das abas abertas (abrir, fechar, fixar, reordenar) e sincronizando com a campanha ativa e dados de combate/live.

## 20. Sidebar Movel/RetraÌvel/Redimensionavel (Passo 05/50)

A Sidebar (src/shared/components/layout/Sidebar.tsx) e a barra lateral de navegacao com foco em ergonomia e ganho de area util de tela:

### 20.1 Modos de Exibicao

| Modo | Largura | Descricao |
|------|---------|-----------|
| Expandido | 240-340px | Exibe seletor de campanha, grupos colapsaveis e abas com icones e badges |
| Compacto / Icon-Rail | 56px | Apenas icones dos grupos/abas com Tooltip instantaneo ao passar o mouse |
| Gaveta Movel / Floating Drawer | Variavel | Overlay deslizante por cima do conte˙do (Modo Imersao) |

### 20.2 Funcionalidades

- **Drag-to-Resize**: Handle vertical na borda direita para ajustar largura exata
- **Persistencia**: Largura, modo recolhido e grupos expandidos salvos no Zustand (useLayoutStore)
- **Badges de status**: Indicador pulsante verde em Abrir Live quando transmissao ativa; badge numerico de combatentes na Batalha Atual
- **Seletor de campanha**: Exibe campanha ativa e sistema de RPG no topo (modo expandido)

## 21. Workspace Multi-Abas e Titlebar Customizada (Passo 05/50)

O WorkspaceTabs (src/shared/components/layout/WorkspaceTabs.tsx) implementa experiencia de trabalho multitarefa semelhante a IDEs modernas:

### 21.1 Barra de Abas (Tab Bar)

- Abas abertas exibidas na barra superior do workspace
- Evita duplicatas da mesma rota
- Reordenamento via drag-and-drop
- Fechamento individual (Ctrl+W)
- Fixacao (Pin) de abas crÌticas (ex: Batalha Atual)
- Alternancia rapida (Ctrl+Tab / Ctrl+Shift+Tab)
- Command Palette (Ctrl+K - reserva)

### 21.2 Preservacao de Estado (Keep-Alive Seletivo)

Para abas pesadas (Narracoes, Planilhas, Mapa Mundi, Batalha Atual), utiliza ocultacao CSS para instancias ativas recentemente, evitando recarregamentos custosos de WebGL ou perda de posicao de camera.

### 21.3 Titlebar Integrada

Barra superior compacta exibindo:
- Nome da Campanha Ativa
- Badge do Sistema de RPG (ADD_2E, CaÁadores CaÁados, Avatar Legends)
- Status da Live
- Acesso rapido ao Command Palette
- Contadores de abas abertas

## 22. Scaffolding Modular das Views & Error Boundaries (Passo 05/50)

### 22.1 ModuleErrorBoundary

O ModuleErrorBoundary (src/shared/components/layout/ModuleErrorBoundary.tsx) captura falhas isoladas de um modulo de aba sem derrubar o restante da aplicacao, exibindo um estado de erro elegante com opcao de recarregar.

### 22.2 22 Abas Estruturadas

Cada aba possui um componente base/placeholder encapsulado por ModuleErrorBoundary, com EmptyState elegante preparado para receber recursos reais nos proximos passos:

| Grupo | Aba | Componente |
|-------|-----|------------|
| Inicio | dashboard | Command Center da Campanha |
| Campanha | narrations | Narracoes (Canvas Obsidian) |
| Campanha | spreadsheets | Planilhas (Engine Excel) |
| Campanha | quests | Missoes (Kanban) |
| Campanha | sheets | Fichas de Personagens |
| Ambientacao | world-map | Mapa Mundi |
| Ambientacao | regional-maps | Mapas Regionais |
| Ambientacao | locations | Lugares (Wiki) |
| Ambientacao | npcs | NPCs (Wiki & Dialogos) |
| Ambientacao | grids | Grids Taticos |
| Combate | current-battle | Batalha Atual |
| Combate | battle-list | Listas de Batalhas |
| Combate | tokens | Tokens |
| Combate | scenery | Cenarios |
| Combate | weapons | Armas |
| Combate | effects | Efeitos |
| Modo Live | spectator-view | Visao do Espectador |
| Modo Live | open-live | Abrir Live |
| Modo Live | send-images | Enviar Imagens |
| Modo Live | send-message | Enviar Mensagem |
| Modo Live | configure-players | Configurar Jogadores |
| Configuracoes | general-settings | Preferencias, Backups & Atalhos |

### 22.3 Atalhos de Teclado

| Atalho | Acao |
|--------|------|
| Ctrl+\ | Recolher/expandir sidebar |
| Ctrl+W | Fechar aba ativa |
| Ctrl+Tab | Proxima aba |
| Ctrl+Shift+Tab | Aba anterior |
| Ctrl+K | Command Palette (reserva) |

## 23. Preparacao poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para calculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.

## 23. Motor Polimorfo de Sistemas de RPG (Passo 06/50)

O motor polimorfico de sistemas de RPG segue o padrao Strategy + Registry, permitindo injecao de diferentes sistemas de regras sem acoplamento condicional (sem if/else espalhados pelo codigo).

### 23.1 Arquitetura

O backend Rust define a trait RuleSystemStrategy em src-tauri/src/domain/rule_system/strategy.rs, implementada por tres estrategias concretas:
- Add2eStrategy ó Advanced Dungeons & Dragons 2E
- HuntersHuntedStrategy ó CaÁadores CaÁados (Vampiro: A M·scara V1ñV3)
- AvatarLegendsStrategy ó Avatar Legends: The Roleplaying Game

O RuleSystemRegistry (src-tauri/src/domain/rule_system/registry.rs) e um singleton que gerencia todas as estrategias e permite consulta por SystemType.

### 23.2 Sistemas Suportados

| Sistema | Identificador | Recurso de Vida | Movimento | Vis„o | Iniciativa |
|---------|--------------|-----------------|-----------|-------|------------|
| AD&D 2E | ADD_2E | NumericPool (PV, CA, THAC0) | PÈs, base 12 | Normal, Infravision, Ultravision | 1d10 + Speed Factor (crescente) |
| CaÁadores CaÁados | HUNTERS_HUNTED | WoundTrack (7 nÌveis, / X *) | Metros, base 7 | Normal, Sentidos AguÁados, PercepÁ„o Aura | 1d10 + Dex + RaciocÌnio (decrescente) |
| Avatar Legends | AVATAR_LEGENDS | FatigueAndConditions (Fadiga, 5 condiÁıes, Balance Track) | Metros, base 3 | Normal | Fases de Troca de Golpes |

### 23.3 Capacidades de Cada EstratÈgia

Cada estrategia expoe:
- get_default_sheet_template() ó Template JSON inicial de ficha
- get_health_resource_model() ó Modelo de recurso de vitalidade
- get_movement_config() ó Configuracao de deslocamento
- get_vision_rules() ó Regras de visao para Fog of War
- calculate_initiative_order() ó Ordenacao de iniciativa
- alidate_sheet_payload() ó Validacao de integridade do JSON

### 23.4 Frontend (TypeScript)

O frontend espelha o backend em src/core/ruleSystems/:
- IRuleSystemAdapter interface tipada
- Tres adaptadores concretos: Add2eAdapter, HuntersHuntedAdapter, AvatarLegendsAdapter
- uleSystemRegistry singleton
- Hook useActiveRuleSystem() que le o system_type da campanha ativa no Zustand e entrega o adaptador correspondente

### 23.5 Contratos IPC

| Comando | Descricao |
|---------|-----------|
| get_supported_rule_systems | Lista todos os sistemas com metadados |
| get_system_metadata | Retorna detalhes de um sistema especifico |

## 24. Preparacao poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para calculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.
 
 # #   1 5 .   P e r s i s t √ ™ n c i a ,   A r m a z e n a m e n t o   d e   M √ ≠ d i a   e   Z e r o - D a t a - L o s s   ( P a s s o   0 7 / 5 0 )  
  
 O   ` S t o r a g e M a n a g e r `   ( ` s r c - t a u r i / s r c / i n f r a s t r u c t u r e / s t o r a g e / m a n a g e r . r s ` )   r e s o l v e   o   d i r e t √ ≥ r i o   d e   d a d o s   d o   u s u √ ° r i o   v i a   ` d i r s : : d a t a _ d i r ( ) `   e   c o n s t r √ ≥ i   a   r a i z   ` < a p p _ d a t a > / D u n g e o n M a s t e r / D a t a ` .   T o d a   a   p e r s i s t √ ™ n c i a   r e s i d e   n e s s a   √ ° r v o r e ,   n u n c a   n a   p a s t a   d e   i n s t a l a √ ß √ £ o   d o   ` . e x e ` .  
  
 A   √ ° r v o r e   √ ©   c r i a d a   i d e m p o t e n t e m e n t e   n o   b o o t   ( ` e n s u r e _ d i r s ` ) :  
  
 |   S u b p a s t a   |   C o n t e √ ∫ d o   |  
 | - - - - - - - - - - | - - - - - - - - - - |  
 |   ` / d b / `   |   ` d u n g e o n m a s t e r . s q l i t e `   ( +   ` - w a l ` ,   ` - s h m ` )   |  
 |   ` / m e d i a / c a m p a i g n s / `   |   C a p a s   d e   c a m p a n h a s   |  
 |   ` / m e d i a / p o r t r a i t s / `   |   R e t r a t o s   d e   p e r s o n a g e n s / N P C s   |  
 |   ` / m e d i a / t o k e n s / `   |   T o k e n s   d e   b a t a l h a   ( j o g a d o r e s ,   N P C s ,   m o n s t r o s ,   c e n √ ° r i o s ,   a r m a s ,   e f e i t o s )   |  
 |   ` / m e d i a / m a p s / `   |   M a p a s   M u n d i ,   M a p a s   R e g i o n a i s ,   G r i d s   t √ ° t i c o s   ( a l t a   r e s o l u √ ß √ £ o )   |  
 |   ` / m e d i a / t h u m b n a i l s / `   |   M i n i a t u r a s   g e r a d a s   p a r a   c a r r e g a m e n t o   i n s t a n t √ ¢ n e o   |  
 |   ` / b a c k u p s / `   |   S n a p s h o t s   d e   s e g u r a n √ ß a   p r √ © - a t u a l i z a √ ß √ £ o   |  
 |   ` / l o g s / `   |   L o g s   r o t a t i v o s   d e   d i a g n √ ≥ s t i c o   |  
  
 # # #   1 5 . 1   P r o t o c o l o   ` d m - m e d i a : / / `  
  
 R e g i s t r a d o   e m   ` t a u r i : : B u i l d e r `   v i a   ` r e g i s t e r _ u r i _ s c h e m e _ p r o t o c o l ( " d m - m e d i a " ,   . . . ) ` .   O   h a n d l e r :  
 -   R e s o l v e   U R I s   d o   f o r m a t o   ` d m - m e d i a : / / < c a t e g o r i a > / < a r q u i v o > ` .  
 -   B l o q u e i a   * P a t h   T r a v e r s a l *   ( ` . . ` ,   c a m i n h o s   a b s o l u t o s ,   s e g m e n t o   ` : ` ) .  
 -   C o n f i r m a   q u e   o   c a m i n h o   r e s o l v i d o   p e r m a n e c e   d e n t r o   d a   r a i z   d a   c a t e g o r i a   ( v i a   ` c a n o n i c a l i z e `   +   ` s t a r t s _ w i t h ` ) .  
 -   R e t o r n a   o s   b y t e s   d o   a r q u i v o   c o m   o   ` C o n t e n t - T y p e `   a d e q u a d o .  
  
 # # #   1 5 . 2   B a n c o   d e   d a d o s   S Q L i t e   ( S Q L x   +   P R A G M A s )  
  
 -   * * D r i v e r : * *   ` s q l x : : s q l i t e : : S q l i t e P o o l `   c o m   r u n t i m e   ` t o k i o ` .  
 -   * * P o o l : * *   ` m a x _ c o n n e c t i o n s ( 1 0 ) ` ,   ` m i n _ c o n n e c t i o n s ( 2 ) ` ,   ` a c q u i r e _ t i m e o u t ( 5 s ) ` .  
 -   * * P R A G M A s   a p l i c a d o s   a   c a d a   c o n e x √ £ o : * *  
     -   ` j o u r n a l _ m o d e   =   W A L `   ( l e i t u r a s   s i m u l t √ ¢ n e a s   s e m   b l o q u e i o   e m   e s c r i t a s   i n t e n s a s )  
     -   ` s y n c h r o n o u s   =   N O R M A L `   ( v e l o c i d a d e   d e   I / O   c o m   s e g u r a n √ ß a   c o n t r a   f a l h a s   d e   a p p )  
     -   ` f o r e i g n _ k e y s   =   O N `   ( i n t e g r i d a d e   r e f e r e n c i a l   e m   c a s c a t a )  
     -   ` t e m p _ s t o r e   =   M E M O R Y ` ,   ` c a c h e _ s i z e   =   - 6 4 0 0 0 `   ( 6 4   M B   d e   c a c h e   d e   R A M )  
     -   ` b u s y _ t i m e o u t   =   5 0 0 0 `   ( e v i t a   ` S Q L I T E _ B U S Y `   s o b   r a j a d a s )  
  
 # # #   1 5 . 3   S c h e m a   e   M i g r a t i o n s  
  
 E x e c u √ ß √ £ o   a u t o m √ ° t i c a   v i a   ` s q l x : : m i g r a t e ! ( " . / m i g r a t i o n s " ) `   n o   b o o t   d o   T a u r i ,   a n t e s   d a   j a n e l a   p r i n c i p a l .  
  
 -   * * M i g r a t i o n   ` 0 0 0 1 _ i n i t i a l _ s c h e m a . s q l ` : * *   s c h e m a   r e l a c i o n a l   c o m p l e t o .  
 -   * * C h a v e s   p r i m √ ° r i a s : * *   U U I D v 7   ( o r d e n √ ° v e i s   c r o n o l o g i c a m e n t e )   a r m a z e n a d a s   c o m o   ` T E X T ` .  
 -   * * T i m e s t a m p s : * *   I S O - 8 6 0 1   e m   ` T E X T ` .  
 -   * * C o l u n a s   J S O N : * *   d a d o s   p o l i m √ ≥ r f i c o s   d o s   s i s t e m a s   d e   R P G   ( ` s e t t i n g s _ j s o n ` ,   ` s y s t e m _ d a t a _ j s o n ` ,   ` x p _ l o g _ j s o n ` ,   ` f o g _ o f _ w a r _ j s o n ` ,   ` m a r k e r s _ j s o n ` ,   ` o b j e c t i v e s _ j s o n ` ,   ` r e w a r d s _ j s o n ` ,   ` c o m b a t a n t s _ j s o n ` ,   e t c . ) .  
 -   * * C H E C K   c o n s t r a i n t s   e s t r i t a s : * *  
     -   ` c a m p a i g n s . s y s t e m _ t y p e ` :   ` ' A D D _ 2 E ' ` ,   ` ' H U N T E R S _ H U N T E D ' ` ,   ` ' A V A T A R _ L E G E N D S ' `  
     -   ` m a p s . m a p _ t y p e ` :   ` ' W O R L D ' ` ,   ` ' R E G I O N A L ' ` ,   ` ' T A C T I C A L _ G R I D ' `  
     -   ` q u e s t s . s t a t u s ` :   ` ' B A C K L O G ' ` ,   ` ' A C T I V E ' ` ,   ` ' I N _ P R O G R E S S ' ` ,   ` ' C O M P L E T E D ' ` ,   ` ' F A I L E D ' ` ,   ` ' A R C H I V E D ' `  
     -   ` a s s e t s _ l i b r a r y . c a t e g o r y ` :   ` ' T O K E N ' ` ,   ` ' S C E N E R Y ' ` ,   ` ' W E A P O N ' ` ,   ` ' E F F E C T ' `  
     -   ` b a t t l e s . s t a t u s ` :   ` ' P R E P A R E D ' ` ,   ` ' A C T I V E ' ` ,   ` ' F I N I S H E D ' `  
 -   * * T a b e l a s : * *   ` c a m p a i g n s ` ,   ` c h a r a c t e r _ s h e e t s ` ,   ` n p c s _ m e t a d a t a ` ,   ` l o c a t i o n s ` ,   ` m a p s ` ,   ` q u e s t s ` ,   ` n a r r a t i o n _ c a n v a s e s ` ,   ` s p r e a d s h e e t s ` ,   ` a s s e t s _ l i b r a r y ` ,   ` b a t t l e s ` ,   ` s c h e m a _ v e r s i o n ` .  
 -   * * √ ç n d i c e s : * *   F K s   f r e q u e n t e s   ( ` c a m p a i g n _ i d ` ,   ` i s _ n p c ` ,   ` m a p _ t y p e ` ,   ` s t a t u s ` ,   ` c a t e g o r y ` ,   e t c . ) .  
 -   * * B u s c a   g l o b a l : * *   t a b e l a   v i r t u a l   ` F T S 5 `   ` g l o b a l _ s e a r c h _ f t s `   i n d e x a n d o   t √ ≠ t u l o s / n o m e s / d e s c r i √ ß √ µ e s / n o t a s   d e   c a m p a n h a s ,   p e r s o n a g e n s ,   N P C s ,   l u g a r e s   e   m i s s √ µ e s ,   m a n t i d a   p o r   t r i g g e r s   a u t o m √ ° t i c o s   ( ` A F T E R   I N S E R T / U P D A T E / D E L E T E ` )   p a r a   b u s c a   e m   s u b - m i l i s s e g u n d o s .  
  
 # # #   1 5 . 4   E s t a d o   g l o b a l   ( ` A p p S t a t e ` )  
  
 I n j e t a d o   v i a   ` t a u r i : : M a n a g e r : : m a n a g e ` ,   c o n t e n d o   ` S q l i t e P o o l `   ( b a n c o )   e   ` S t o r a g e M a n a g e r `   ( s i s t e m a   d e   a r q u i v o s   i s o l a d o ) .   D i s p o n √ ≠ v e l   a   t o d o s   o s   c o m a n d o s   I P C   e   c a s o s   d e   u s o .  
  
 # # #   1 5 . 5   T e l e m e t r i a   ( ` s y s t e m _ h e a l t h _ c h e c k `   a t u a l i z a d o )  
  
 O   c o m a n d o   I P C   r e t o r n a   a g o r a ,   a l √ © m   d o s   d a d o s   d e   r u n t i m e / S O :  
 -   ` a p p _ d a t a _ p a t h ` :   c a m i n h o   e x a t o   d o   d i r e t √ ≥ r i o   A p p D a t a   i s o l a d o  
 -   ` d b _ p a t h ` :   c a m i n h o   d o   b a n c o   S Q L i t e  
 -   ` s q l i t e _ w a l _ m o d e ` :   b o o l e a n o   c o n f i r m a n d o   m o d o   W A L   a t i v o  
 -   ` l a s t _ m i g r a t i o n _ v e r s i o n ` :   v e r s √ £ o   d a   √ ∫ l t i m a   m i g r a t i o n   a p l i c a d a  
 -   ` d b _ s i z e _ b y t e s ` :   t a m a n h o   a t u a l   d o   a r q u i v o   d o   b a n c o   e m   b y t e s  
 