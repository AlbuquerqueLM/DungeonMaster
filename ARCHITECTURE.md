# DungeonMaster — ARCHITECTURE.md

Documento vivo de governança técnica. Deve ser consultado e atualizado ao final de **cada** uma das 50 etapas.

---

## 1. Visão geral

**DungeonMaster** é uma suíte enterprise de gestão, administração e transmissão ao vivo (VTT/Live) de mesas de RPG.
É um **desktop híbrido nativo**: frontend web (React) executado dentro de um Webview, com backend em Rust orquestrado pelo **Tauri v2**.

## 2. Stack tecnológica

| Camada | Tecnologia | Justificativa |
|--------|-----------|---------------|
| Runtime / Desktop | Tauri v2 | Baixo overhead, binário único, Webview do SO, APIs de sistema seguras |
| Backend / SO | Rust (Edition 2021) | Segurança de memória, concorrência (tokio), manipulação de arquivos pesados (mapas 16k) |
| Frontend / UI | React 18 + TypeScript 5 (strict) | Ecossistema maduro, tipagem estrita, renderização declarativa |
| Build tool | Vite + SWC | Compilação instantânea (HMR rápido) |
| Estilização | TailwindCSS + CSS Variables | Dark Mode de alto contraste, design tokens dinâmicos |
| Estado global | Zustand (immer + persist) | Reatividade de alta frequência (câmera, combate), persistência leve |
| Sincronização assíncrona | TanStack Query | Cache e sincronia com comandos IPC do Tauri |
| WASM (preparação) | Rust → WASM | Raycasting de Fog of War e pathfinding no frontend |
| Scripting (preparação) | Python / Lua | Engine de regras customizadas (etapas futuras) |

## 3. Organização do monorepo

```
dungeonmaster/
├─ package.json, vite.config.ts, tsconfig.json, tailwind.config.js, ...
├─ index.html
├─ src/                          # Frontend (React + TS)
│  ├─ core/                      # ipcClient (invoke tipado), interceptadores, constantes
│  ├─ shared/                    # Design System, tipos globais, hooks, store (zustand)
│  ├─ modules/                   # Módulos por domínio funcional
│  │  ├─ home/                   # Grupo Início
│  │  ├─ campaign/               # Narrações, Planilhas, Missões, Fichas
│  │  ├─ worldbuilding/          # Mapa Mundi, Mapas Regionais, Lugares, NPCs, Grids
│  │  ├─ combat/                 # Batalha, Tokens, Cenários, Armas, Efeitos
│  │  ├─ live/                   # Visão do Espectador, Live, Mensagens, Jogadores
│  │  └─ settings/               # Configurações
│  └─ test/                      # Setup Vitest (jsdom)
├─ src-tauri/                    # Backend (Rust)
│  ├─ Cargo.toml
│  ├─ build.rs
│  ├─ tauri.conf.json
│  ├─ capabilities/default.json
│  ├─ migrations/                # Migrations SQL embutidas (ex: 0001_initial_schema.sql)
│  ├─ windows/                   # Hooks NSIS do instalador Windows
│  │  └─ installer.nsh
│  └─ src/
│     ├─ main.rs                 # Entry Tauri, invoke_handler, setup, injeção de AppState
│     ├─ app_state.rs            # Estado global (SqlitePool + StorageManager + BackupService) via Manager::manage
│     ├─ error.rs                # AppError unificado (thiserror + serde)
│     ├─ domain/                 # Entidades puras, VOs, Traits (campaign, combat, cartography, live_session, rule_system, health)
│     ├─ application/            # Casos de uso, DTOs (serde)
│     ├─ infrastructure/
│     │  ├─ backup/              # BackupService (VACUUM INTO, zip + SHA-256, rotação 7 backups)
│     │  ├─ database/            # Pool SQLx (SqlitePoolOptions), PRAGMAs, conexão, migrations
│     │  ├─ storage/             # StorageManager (AppData isolado, árvore de diretórios)
│     │  └─ telemetry/           # Pipeline de logging (tracing-subscriber + tracing-appender + panic hook)
│     └─ presentation/
│        ├─ commands.rs          # Comandos #[tauri::command] (health, backup, diagnósticos, pasta de dados)
│        └─ media_protocol.rs    # Protocolo customizado dm-media:// (streaming, anti-path-traversal, 403)
└─ Governança
   ├─ ARCHITECTURE.md
   └─ PROGRESS.md
```

## 4. Padrões de projeto adotados

- **SOLID**: responsabilidade única, aberto/fechado, substituição de Liskov, segregação de interface, inversão de dependência.
- **DDD (Domain-Driven Design)**: camada `domain/` agnóstica de framework (entidades, value objects, traits de repositório); `application/` orquestra casos de uso; `infrastructure/` implementa detalhes concretos; `presentation/` expõe apenas via IPC.
- **Strategy**: resolução de regras de sistema (D&D 5e / Pathfinder / Tormenta) via traits intercambiáveis.
- **Observer**: Zustand assina slices de estado; componentes reagem a mudanças de câmbio de câmera/combate.
- **Camadas estritas**: `domain` não conhece `application`/`infrastructure`/`presentation`; `application` conhece `domain`; `infrastructure` e `presentation` conhecem `domain` e `application`.

## 5. Convenções de nomenclatura

- **Rust**: `snake_case` para arquivos, módulos, funções e variáveis; `PascalCase` para types, traits, enums, structs; erros em `AppError` com código estático (`code()`) + mensagem.
- **TypeScript**: `PascalCase` para componentes/types/interfaces; `camelCase` para variáveis/funções; constantes em `SCREAMING_SNAKE` ou `camelCase` conforme contexto; arquivos de página `page.tsx`, índice `index.ts`.
- **IPC**: comandos em `snake_case` (ex. `system_health_check`).
- **CSS**: classes utilitárias Tailwind; variáveis de design system prefixadas `--dm-*`.

## 6. Modelo de comunicação

- **IPC (Rust ↔ React)**: `tauri::command` invocado via `@tauri-apps/api` `invoke`. Retornos e erros serializados com `serde`.
- **Comandos IPC expostos:**
  - `system_health_check`: telemetria de runtime/SO, armazenamento isolado, status WAL, última migration, tamanho do banco.
  - `create_manual_backup`: cria backup manual via `VACUUM INTO` + zip + SHA-256.
  - `list_backups`: lista backups disponíveis em `/backups/` com metadados e hash SHA-256.
  - `restore_backup`: restaura backup validado com backup de emergência pré-sobrescrita.
  - `get_app_diagnostics`: retornando versão do build, caminho de instalação vs caminho de dados isolado, lista de backups, últimos eventos de log.
  - `open_data_folder`: abre o diretório `Data` no gerenciador de arquivos do SO.
- **Protocolo URI customizado `dm-media://`**: registrado via `tauri::Builder::register_uri_scheme_protocol`. Serve arquivos de mídia armazenados na pasta isolada do usuário. Suporta `dm-media://localhost/<categoria>/<arquivo>`. O handler bloqueia ativamente *Path Traversal* (`..`, caminhos absolutos, segmento `:`) retornando HTTP `403 Forbidden`, e restringe o acesso ao escopo da categoria de mídia (`campaigns`, `portraits`, `tokens`, `maps`, `thumbnails`). Retorna headers `Cache-Control: public, max-age=31536000, immutable` e `Access-Control-Allow-Origin: *` para compatibilidade com texturas WebGL.
- **WebSocket/HTTP local**: servidor embarcado em Axum (etapas futuras) para transmissão ao vivo de espectadores (Live/VTT).
- **Contrato de erro**: `AppError` serializado como `{ code: string, message: string }` (tag `code`, content `message`). O TypeScript consome via `DmError`.
- **Estado sincronizado**: TanStack Query faz cache das chamadas IPC; Zustand gerencia estado local reativo (tema, câmera, combate).

## 7. Regras de isolamento de dados

- **Regra crítica (Zero-Data-Loss):** NENHUM dado de usuário, banco de dados, log, cache ou arquivo de imagem é gravado na pasta de instalação do executável (ex: `C:\Program Files\DungeonMaster`). Todo o armazenamento persistente reside exclusivamente em um diretório dedicado do usuário (`%LOCALAPPDATA%\DungeonMaster\Data` no Windows / `~/.local/share/DungeonMaster/Data` no Linux), gerenciado pelo `StorageManager`.
- **Instalador Windows (NSIS):** O instalador `DungeonMaster_Setup.exe` usa `installMode: "currentUser"` e sobrescreve apenas binários/resources na atualização, **nunca tocando ou limpando** a pasta isolada de dados. O desinstalador pergunta explicitamente se o usuário deseja manter ou remover os dados das campanhas (padrão seguro: manter).
- **Backup transacional:** Antes de aplicar migrations no startup, um backup automático é criado via `VACUUM INTO` (snapshot consistente a quente em modo WAL). Backups são compactados em `.zip` com Deflate, contendo `manifest.json` com hash SHA-256. Rotação mantém os últimos 7 backups automáticos.
- Cada módulo de domínio é isolado; não há importação direta de `modules/*` dentro de outro `modules/*` sem passar por camada compartilhada (`shared/`) ou caso de uso (`application/`).
- Banco de dados embarcado (SQLite) acessado apenas via `infrastructure/database/`; `domain/` expõe traits de repositório.
- Arquivos pesados (mapas 16k) manipulados no backend Rust; o frontend recebe apenas metadados/tiles via IPC ou protocolo `dm-media://`.
- Não armazenar segredos em estado global persistido (Zustand `persist` apenas preferências de UI).
- Backups pré-atualização são armazenados em `/backups/` dentro do diretório de dados do usuário, garantindo recuperação em atualizações futuras do executável `.exe`.

## 8. Qualidade estática

- TypeScript: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`.
- ESLint: regras TypeScript estritas + React Hooks; `--max-warnings 0`.
- Prettier: formatação determinística (`prettier --check`).
- Vitest + React Testing Library + jsdom.
- Rust: `cargo test` e `cargo clippy -- -D warnings` devem passar sem alertas.

## 9. Preparação poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para cálculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.

## 15. Design System — Tokens Semânticos e Dark Mode (Passo 04/50)

## 10. Persistência, Armazenamento de Mídia e Zero-Data-Loss (Passo 02/50)

### 10.1 Isolamento de diretórios (`StorageManager`)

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

### 10.2 Protocolo `dm-media://`

Registrado em `tauri::Builder` via `register_uri_scheme_protocol("dm-media", ...)`. O handler:
- Resolve URIs do formato `dm-media://<categoria>/<arquivo>`.
- Bloqueia *Path Traversal* (`..`, caminhos absolutos, segmento `:`).
- Confirma que o caminho resolvido permanece dentro da raiz da categoria (via `canonicalize` + `starts_with`).
- Retorna os bytes do arquivo com o `Content-Type` adequado.

### 10.3 Banco de dados SQLite (SQLx + PRAGMAs)

- **Driver:** `sqlx::sqlite::SqlitePool` com runtime `tokio`.
- **Pool:** `max_connections(10)`, `min_connections(2)`, `acquire_timeout(5s)`.
- **PRAGMAs aplicados a cada conexão:**
  - `journal_mode = WAL` (leituras simultâneas sem bloqueio em escritas intensas)
  - `synchronous = NORMAL` (velocidade de I/O com segurança contra falhas de app)
  - `foreign_keys = ON` (integridade referencial em cascata)
  - `temp_store = MEMORY`, `cache_size = -64000` (64 MB de cache em RAM)
  - `busy_timeout = 5000` (evita `SQLITE_BUSY` sob rajadas)

### 10.4 Schema e Migrations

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

### 10.5 Estado global (`AppState`)

Injetado via `tauri::Manager::manage`, contendo `SqlitePool` (banco) e `StorageManager` (sistema de arquivos isolado). Disponível a todos os comandos IPC e casos de uso.

### 10.6 Telemetria (`system_health_check` atualizado)

O comando IPC retorna agora, além dos dados de runtime/SO:
- `app_data_path`: caminho exato do diretório AppData isolado
- `db_path`: caminho do banco SQLite
- `sqlite_wal_mode`: booleano confirmando modo WAL ativo
- `last_migration_version`: versão da última migration aplicada
- `db_size_bytes`: tamanho atual do arquivo do banco em bytes

## 11. Release Engineering — Instalador Windows NSIS (Passo 03/50)

O instalador `DungeonMaster_Setup.exe` é gerado com **NSIS** (`targets: ["nsis"]` no `tauri.conf.json`):

- **`installMode: "currentUser"`**: evita problemas de elevação de privilégio UAC e garante acesso consistente ao perfil do usuário.
- **Atualização sobreposta (overwrite):** ao executar uma nova versão do instalador, apenas binários e recursos do programa são sobrescritos. A pasta isolada `%LOCALAPPDATA%\DungeonMaster\Data` é **nunca tocada ou limpa**.
- **Hook NSIS customizado** (`src-tauri/windows/installer.nsh`):
  - Na instalação: verifica se o diretório de dados já existe; se não, cria a árvore vazia (`/db/`, `/media/{campaigns,portraits,tokens,maps,thumbnails}/`, `/backups/`, `/logs/`).
  - Na desinstalação: pergunta explicitamente se o usuário deseja manter ou remover os dados das campanhas (padrão seguro: **manter**).

## 12. Motor de Backup Transacional Atômico (Passo 03/50)

O `BackupService` (`src-tauri/src/infrastructure/backup/service.rs`) garante Zero-Data-Loss:

- **Snapshot consistente a quente:** utiliza `VACUUM INTO '<caminho>'` do SQLite via SQLx. Nunca usa `std::fs::copy` enquanto o banco está em modo WAL (evita corrupção).
- **Compactação:** o snapshot é compactado em `.zip` com compressão Deflate, nomeado como `dm_backup_v<versão>_<timestamp>.zip`, contendo o banco `.sqlite` e um `manifest.json` com hash **SHA-256** para validação de integridade.
- **Rotação inteligente:** mantém automaticamente os últimos **7 backups automáticos**, expurgando os mais antigos de forma assíncrona.
- **Restauração segura:** `restore_backup(backup_filename)` valida o hash SHA-256, cria um backup de emergência do estado atual antes de sobrescrever, e restaura o banco validado.
- **Execução no backup:** um backup automático é executado no boot **antes** das migrations do SQLite.

## 13. Observabilidade & Logs Estruturados Rotativos (Passo 03/50)

O pipeline de logging (`src-tauri/src/infrastructure/telemetry/logger.rs`) utiliza:

- **`tracing-subscriber`** com `EnvFilter`: nível `INFO` em produção, `DEBUG` em desenvolvimento.
- **`tracing-appender`** com `RollingFileAppender`: rotação diária de arquivos em `%LOCALAPPDATA%\DungeonMaster\Data\logs\dungeonmaster.log`.
- **Hook global de panic** (`std::panic::set_hook`): registra o backtrace completo no arquivo de log antes de qualquer encerramento inesperado.
- **Logs em JSON** para facilitar ingestão em sistemas de observabilidade externa.

## 14. Preparação poliglota

- Estrutura pronta para acoplar **WASM (Rust)** para cálculos pesados no frontend (Fog of War raycasting, pathfinding).
- Estrutura pronta para engine de scripting **Python / Lua** de regras customizadas.

## 15. Design System — Tokens Semânticos e Dark Mode (Passo 04/50)
## 15. Design System � Tokens Sem�nticos e Dark Mode (Passo 04/50)

O Design System do DungeonMaster � constru�do sobre CSS Custom Properties (\src/shared/theme/tokens.css\) integrado ao TailwindCSS, projetado especificamente para ambientes de mesa de RPG com ilumina��o reduzida (Dark Mode exclusivo de alto contraste e est�tica *Dark Fantasy / Arcane UI*).

### 15.1 Hierarquia de Superf�cies (Elevation Layers)

| Token | Valor | Uso |
|-------|-------|-----|
| \--dm-bg-void\ | \#090A0F\ | Fundo profundo de canvas e �reas externas |
| \--dm-bg-obsidian\ | \#11131A\ | Background principal da aplica��o e pain�is base |
| \--dm-bg-slate\ | \#181B24\ | Cards, containers elevados e sidebars |
| \--dm-bg-elevated\ | \#212634\ | Modais, dropdowns, popovers e estados de hover |
| \--dm-bg-interactive\ | \#2B3142\ | Elementos ativos e sele��es |

### 15.2 Paleta Sem�ntica & Acentos Tem�ticos

| Token | Valor | Uso |
|-------|-------|-----|
| \--dm-accent-gold\ | \#D4AF37\ | A��o prim�ria, destaques arcanos, bordas de foco |
| \--dm-accent-crimson\ | \#DC2626\ | Combate, dano, alertas cr�ticos, PV baixo |
| \--dm-accent-emerald\ | \#10B981\ | Cura, sucesso, conex�es ativas no Modo Live |
| \--dm-accent-arcane\ | \#6366F1\ | Magia, condi��es especiais, links de narra��o |

### 15.3 Tipografia

| Token | Fonte | Uso |
|-------|-------|-----|
| \--dm-font-display\ | Cinzel | T�tulos tem�ticos com tracking refinado |
| \--dm-font-ui\ | Inter / Plus Jakarta Sans | Interface funcional |
| \--dm-font-mono\ | JetBrains Mono | Dados num�ricos, tabelas, planilhas (com \	abular-nums\) |

### 15.4 Scrollbars Nativas

Scrollbars finas e escuras (\::-webkit-scrollbar\) com track em \--dm-bg-obsidian\ e thumb em \--dm-bg-slate\, integradas � est�tica Dark Mode.

## 16. Motor de Iconografia RPG (Passo 04/50)

O motor de iconografia est� em \src/shared/components/icons/\ e � baseado em:

- **\@iconify/react\** com pacotes offline: \@iconify-json/game-icons\, \@iconify-json/tabler\, \@iconify-json/lucide\ � mais de 4.500 �cones funcionam 100% offline, sem CDN.
- **SVGs customizados locais** de RPG-Awesome (dragon, sword, shield, skull, potion, spell, map, crossed-swords, heart, dice-d20, users, target, alert-triangle, check, close) para funcionamento completo sem conex�o de rede.

### 16.1 Componente \RpgIcon\

Propriedades:
- \
ame\: suporte direto a prefixos (\game-icons:broadsword\, \a:dragon\, \	abler:map-pin\, \lucide:swords\).
- \ariant\: \'default' \| 'embossed' \| 'glow-gold' \| 'glow-crimson' \| 'glow-arcane' \| 'badge'\ � aplica filtros SVG \drop-shadow\, bordas met�licas ou fundo circular estilizado.
- \size\: presets (\xs\, \sm\, \md\, \lg\, \xl\) ou valor num�rico em pixels.
- \spin\: anima��o de rota��o para �cones de carregamento.

### 16.2 Componente \IconPickerModal\

Seletor visual de �cones RPG com:
- Busca instant�nea em mem�ria.
- Filtro por categoria (Armas, Magias, Monstros, Status/Condi��es, Mapas/Lugares, UI/Controles).
- Virtualiza��o via CSS grid para renderizar milhares de SVGs sem travar a interface.
- Usado pelo narrador ao criar miss�es, condi��es, marcadores de mapa e n�s de narra��o.

### 16.3 Atribui��o de Licen�as (Tela "Sobre / Cr�ditos")

| Conjunto | Licen�a | Fonte |
|----------|---------|-------|
| Game-icons.net | CC BY 3.0 | game-icons.net |
| RPG-Awesome | BSD-2-Clause | RPGAwesome.com |
| Tabler Icons | MIT | tabler-icons.io |
| Lucide | ISC | lucide.dev |

## 17. Biblioteca de Primitivos de UI (Passo 04/50)

Os componentes at�micos est�o em \src/shared/components/ui/\ e s�o altamente polidos, acess�veis (suporte a teclado e ARIA) e padronizados:

| Componente | Variantes/Recursos |
|------------|-------------------|
| \Button\ | \primary-gold\, \secondary-slate\, \danger-crimson\, \ghost\, \outline\; tamanhos \sm/md/lg\; estado \loading\ com spinner; �cones esquerdo/direito |
| \Input\ | Valida��o visual, prefixo/sufixo, variantes \default/error/success\ |
| \Textarea\ | Valida��o visual, linhas configur�veis |
| \Select\ | Estilo consistente com campos de formul�rio |
| \NumberStepper\ | Controles \+/-\ r�pidos para PV, XP, deslocamento; \min/max/step\ |
| \Card\ | Container elevado, cabe�alho opcional (t�tulo, subt�tulo, �cone RPG, a��es), rodap� |
| \Panel\ | Container lateral/principal com cabe�alho e conte�do scroll�vel |
| \Badge\ | Etiquetas sem�nticas: \default\, \gold\, \crimson\, \emerald\, \rcane\, \slate\ |
| \Modal\ | Overlay com backdrop blur, anima��o de entrada/sa�da, fechamento via \Esc\ |
| \Drawer\ | Painel lateral com anima��o de slide, fechamento via \Esc\ |
| \Tooltip\ | Tooltip rico com suporte a atalhos de teclado em \<kbd>\ |
| \EmptyState\ | Componente padr�o para abas vazias com �cone RPG, t�tulo, descri��o e bot�o de a��o |

Todos os componentes seguem as conven��es de nomenclatura (PascalCase para componentes, \dm-*\ para CSS variables) e s�o exportados via barrel em \src/shared/components/ui/index.ts\.

## 18. Showcase de Valida��o Visual

Acesse a partir da tela inicial (bot�o "Design System") em \src/modules/home/showcase.tsx\. Exibe:
- Paleta completa de cores Dark Mode com amostras visuais.
- Todos os primitivos de UI em funcionamento.
- Demonstra��o interativa do \IconPickerModal\ carregando �cones offline de \game-icons\ e \lucide\.
- Demonstra��o de \Modal\ e \Drawer\ com fechamento via \Esc\.

## 19. AppShell � Casca Principal da Aplicacao (Passo 05/50)

O AppShell (src/shared/components/layout/AppShell.tsx) e a casca principal que integra a Sidebar e o WorkspaceTabs, gerenciando o estado das abas abertas (abrir, fechar, fixar, reordenar) e sincronizando com a campanha ativa e dados de combate/live.

## 20. Sidebar Movel/Retra�vel/Redimensionavel (Passo 05/50)

A Sidebar (src/shared/components/layout/Sidebar.tsx) e a barra lateral de navegacao com foco em ergonomia e ganho de area util de tela:

### 20.1 Modos de Exibicao

| Modo | Largura | Descricao |
|------|---------|-----------|
| Expandido | 240-340px | Exibe seletor de campanha, grupos colapsaveis e abas com icones e badges |
| Compacto / Icon-Rail | 56px | Apenas icones dos grupos/abas com Tooltip instantaneo ao passar o mouse |
| Gaveta Movel / Floating Drawer | Variavel | Overlay deslizante por cima do conte�do (Modo Imersao) |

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
- Fixacao (Pin) de abas cr�ticas (ex: Batalha Atual)
- Alternancia rapida (Ctrl+Tab / Ctrl+Shift+Tab)
- Command Palette (Ctrl+K - reserva)

### 21.2 Preservacao de Estado (Keep-Alive Seletivo)

Para abas pesadas (Narracoes, Planilhas, Mapa Mundi, Batalha Atual), utiliza ocultacao CSS para instancias ativas recentemente, evitando recarregamentos custosos de WebGL ou perda de posicao de camera.

### 21.3 Titlebar Integrada

Barra superior compacta exibindo:
- Nome da Campanha Ativa
- Badge do Sistema de RPG (ADD_2E, Ca�adores Ca�ados, Avatar Legends)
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
- Add2eStrategy � Advanced Dungeons & Dragons 2E
- HuntersHuntedStrategy � Ca�adores Ca�ados (Vampiro: A M�scara V1�V3)
- AvatarLegendsStrategy � Avatar Legends: The Roleplaying Game

O RuleSystemRegistry (src-tauri/src/domain/rule_system/registry.rs) e um singleton que gerencia todas as estrategias e permite consulta por SystemType.

### 23.2 Sistemas Suportados

| Sistema | Identificador | Recurso de Vida | Movimento | Vis�o | Iniciativa |
|---------|--------------|-----------------|-----------|-------|------------|
| AD&D 2E | ADD_2E | NumericPool (PV, CA, THAC0) | P�s, base 12 | Normal, Infravision, Ultravision | 1d10 + Speed Factor (crescente) |
| Ca�adores Ca�ados | HUNTERS_HUNTED | WoundTrack (7 n�veis, / X *) | Metros, base 7 | Normal, Sentidos Agu�ados, Percep��o Aura | 1d10 + Dex + Racioc�nio (decrescente) |
| Avatar Legends | AVATAR_LEGENDS | FatigueAndConditions (Fadiga, 5 condi��es, Balance Track) | Metros, base 3 | Normal | Fases de Troca de Golpes |

### 23.3 Capacidades de Cada Estrat�gia

Cada estrategia expoe:
- get_default_sheet_template() � Template JSON inicial de ficha
- get_health_resource_model() � Modelo de recurso de vitalidade
- get_movement_config() � Configuracao de deslocamento
- get_vision_rules() � Regras de visao para Fog of War
- calculate_initiative_order() � Ordenacao de iniciativa
- alidate_sheet_payload() � Validacao de integridade do JSON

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

## 15. Persist��ncia, Armazenamento de M��dia e Zero-Data-Loss (Passo 07/50)

O `StorageManager` (`src-tauri/src/infrastructure/storage/manager.rs`) resolve o diret��rio de dados do usu��rio via `dirs::data_dir()` e constr��i a raiz `<app_data>/DungeonMaster/Data`. Toda a persist��ncia reside nessa ��rvore, nunca na pasta de instala����o do `.exe`.

A ��rvore �� criada idempotentemente no boot (`ensure_dirs`):

| Subpasta | Conte��do |
|----------|----------|
| `/db/` | `dungeonmaster.sqlite` (+ `-wal`, `-shm`) |
| `/media/campaigns/` | Capas de campanhas |
| `/media/portraits/` | Retratos de personagens/NPCs |
| `/media/tokens/` | Tokens de batalha (jogadores, NPCs, monstros, cen��rios, armas, efeitos) |
| `/media/maps/` | Mapas Mundi, Mapas Regionais, Grids t��ticos (alta resolu����o) |
| `/media/thumbnails/` | Miniaturas geradas para carregamento instant��neo |
| `/backups/` | Snapshots de seguran��a pr��-atualiza����o |
| `/logs/` | Logs rotativos de diagn��stico |

### 15.1 Protocolo `dm-media://`

Registrado em `tauri::Builder` via `register_uri_scheme_protocol("dm-media", ...)`. O handler:
- Resolve URIs do formato `dm-media://<categoria>/<arquivo>`.
- Bloqueia *Path Traversal* (`..`, caminhos absolutos, segmento `:`).
- Confirma que o caminho resolvido permanece dentro da raiz da categoria (via `canonicalize` + `starts_with`).
- Retorna os bytes do arquivo com o `Content-Type` adequado.

### 15.2 Banco de dados SQLite (SQLx + PRAGMAs)

- **Driver:** `sqlx::sqlite::SqlitePool` com runtime `tokio`.
- **Pool:** `max_connections(10)`, `min_connections(2)`, `acquire_timeout(5s)`.
- **PRAGMAs aplicados a cada conex��o:**
  - `journal_mode = WAL` (leituras simult��neas sem bloqueio em escritas intensas)
  - `synchronous = NORMAL` (velocidade de I/O com seguran��a contra falhas de app)
  - `foreign_keys = ON` (integridade referencial em cascata)
  - `temp_store = MEMORY`, `cache_size = -64000` (64 MB de cache de RAM)
  - `busy_timeout = 5000` (evita `SQLITE_BUSY` sob rajadas)

### 15.3 Schema e Migrations

Execu����o autom��tica via `sqlx::migrate!("./migrations")` no boot do Tauri, antes da janela principal.

- **Migration `0001_initial_schema.sql`:** schema relacional completo.
- **Chaves prim��rias:** UUIDv7 (orden��veis cronologicamente) armazenadas como `TEXT`.
- **Timestamps:** ISO-8601 em `TEXT`.
- **Colunas JSON:** dados polim��rficos dos sistemas de RPG (`settings_json`, `system_data_json`, `xp_log_json`, `fog_of_war_json`, `markers_json`, `objectives_json`, `rewards_json`, `combatants_json`, etc.).
- **CHECK constraints estritas:**
  - `campaigns.system_type`: `'ADD_2E'`, `'HUNTERS_HUNTED'`, `'AVATAR_LEGENDS'`
  - `maps.map_type`: `'WORLD'`, `'REGIONAL'`, `'TACTICAL_GRID'`
  - `quests.status`: `'BACKLOG'`, `'ACTIVE'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'FAILED'`, `'ARCHIVED'`
  - `assets_library.category`: `'TOKEN'`, `'SCENERY'`, `'WEAPON'`, `'EFFECT'`
  - `battles.status`: `'PREPARED'`, `'ACTIVE'`, `'FINISHED'`
- **Tabelas:** `campaigns`, `character_sheets`, `npcs_metadata`, `locations`, `maps`, `quests`, `narration_canvases`, `spreadsheets`, `assets_library`, `battles`, `schema_version`.
- **��ndices:** FKs frequentes (`campaign_id`, `is_npc`, `map_type`, `status`, `category`, etc.).
- **Busca global:** tabela virtual `FTS5` `global_search_fts` indexando t��tulos/nomes/descri����es/notas de campanhas, personagens, NPCs, lugares e miss��es, mantida por triggers autom��ticos (`AFTER INSERT/UPDATE/DELETE`) para busca em sub-milissegundos.

### 15.4 Estado global (`AppState`)

Injetado via `tauri::Manager::manage`, contendo `SqlitePool` (banco) e `StorageManager` (sistema de arquivos isolado). Dispon��vel a todos os comandos IPC e casos de uso.

### 15.5 Telemetria (`system_health_check` atualizado)

O comando IPC retorna agora, al��m dos dados de runtime/SO:
- `app_data_path`: caminho exato do diret��rio AppData isolado
- `db_path`: caminho do banco SQLite
- `sqlite_wal_mode`: booleano confirmando modo WAL ativo
- `last_migration_version`: vers��o da ��ltima migration aplicada
- `db_size_bytes`: tamanho atual do arquivo do banco em bytes

## 24. Caso de Uso e Repositorio de Campanha (Passo 07/50)

A camada de campanha implementa CRUD completo com Clean Architecture + DDD:

- **Domain** (src-tauri/src/domain/campaign/): entidades Campaign, CampaignSummary, CampaignDto, trait CampaignRepository com metodos de consulta e contagem (sheets, npcs, locacoes, questoes, mapas, grids, batalhas).
- **Application** (src-tauri/src/application/campaign/): DTOs de comando/resposta e casos de uso genericos sobre CampaignRepository (CreateCampaignUseCase, ListCampaignsUseCase, GetCampaignUseCase, UpdateCampaignUseCase, DeleteCampaignUseCase, TouchCampaignAccessUseCase).
- **Presentation** (src-tauri/src/presentation/campaign_commands.rs): comandos IPC create_campaign, list_campaigns, get_campaign_by_id, update_campaign, delete_campaign, 	ouch_campaign_access.
- **Frontend** (src/core/campaigns/): tipos TypeScript espelhando o backend, Zustand store useCampaignStore com persistência local, cliente IPC tipado.
- **Frontend UI** (src/modules/campaign/): CampaignHub (galeria de cartas), CampaignCard, CampaignFormModal (criacao/edicao com upload de imagem e crop).

## 25. Dashboard com Telemetria e Scratchpad Persistente (Passo 08/50)

A tela de dashboard consolida telemetria da campanha e do sistema, com scratchpad persistente e checklist de sessao:

- **Backend** (src-tauri/src/application/dashboard/): DashboardSummaryDto, CampaignDashboardDto, RecentActivityDto, ActiveQuestDto, ActiveBattleDto, CurrentMapDto, SaveScratchpadCommand, SaveSessionChecklistCommand, SaveScratchpadResponse.
- **Casos de uso**: GetDashboardUseCase consulta o repositorio para montar o resumo consolidado (contagens, atividade recente, batalha ativa, mapa atual); SaveScratchpadUseCase e SaveSessionChecklistUseCase salvam anotacoes.
- **Comandos IPC**: get_campaign_dashboard, save_campaign_scratchpad, save_session_checklist (além do existente system_health_check para telemetria de sistema).
- **Frontend** (src/core/campaigns/): tipos DashboardSummaryDto, SystemHealthDto, SystemInfoDto; IPC getCampaignDashboard, saveCampaignScratchpad, saveSessionChecklist, getSystemHealth.
- **Frontend UI** (src/modules/campaign/page.tsx): tela completa com widgets de telemetria (fichas, NPCs, questoes, locais, mapas, batalhas, status do sistema), lista de atividade recente, batalha ativa, mapa atual.
- **Componentes**: DashboardWidget (metrica reutilizavel), ScratchpadEditor (editor markdown com autosave debounce 2s), SessionChecklist (itens dinamicos com persistencia).
- Qualidade estatica: cargo clippy -- -D warnings (0 alertas), cargo test (16 passando), 
px tsc --noEmit (0 erros), 
px eslint --max-warnings 0 (0 erros), 
pm run build (sucesso), 
px vitest run (1 passando).
## 26. Motor de Busca Global (Command Palette / Ctrl+K) (Passo 09/50)

O motor de busca global conecta o frontend ao Ã­ndice SQLite FTS5, permitindo busca instantÃ¢nea por qualquer entidade da campanha com ranqueamento BM25 e snippets destacados.

### 26.1 Migracao e Indice FTS5 (0003_expand_fts5_coverage.sql)

A migration 0003 expande a tabela virtual global_search_fts para cobertura total de entidades:

| Entidade | content_type | Campos indexados |
|----------|-------------|------------------|
| Campanha | campaign | nome, narrador |
| Ficha (PC) | character | nome, notas secretas do GM |
| NPC | npc | nome (via character_sheets) |
| Lugar | location | nome, narracao de chegada, descricao |
| Misso | quest | titilo, objetivos, descricao |
| Narracao | narration | titilo, conteudo dos nos do fluxograma |
| Planilha | spreadsheet | titilo, dados da planilha |
| Mapa | map | nome |

- Tokenizer: unicode61 remove_diacritics 2 â€” busca insensivel a acentos em portugues (dragao encontra Dragao Vermelho).
- Coluna campaign_id: permite filtro direto por campanha, evitando vazamento de dados entre campanhas.
- Triggers automaticos: AFTER INSERT/UPDATE/DELETE em todas as 8 tabelas fonte mantem o indice sincronizado.
- Backfill: dados existentes sao populados no indice na aplicacao da migration.

### 26.2 Servico de Busca (GlobalSearchService)

Localizado em src-tauri/src/infrastructure/search/service.rs:

- Sanitizacao de query: remove aspas e caracteres invalidos que poderiam quebrar o parser FTS5.
- Instant search: aplica prefixo * no ultimo termo digitado (drag* casa com dragao).
- Ranqueamento: funcao nativa bm25(global_search_fts) do SQLite, ordenando por relevancia.
- Snippets: snippet(global_search_fts, 1, '<mark>', '</mark>') destaca exatamente onde o termo foi encontrado.
- Isolamento: filtro estrito por campaign_id em todas as consultas.

### 26.3 Comando IPC global_search

| Campo | Tipo | Descricao |
|-------|------|-----------|
| campaign_id | string | ID da campanha ativa (filtro obrigatorio) |
| query | string | Termo de busca do usuario |
| entity_filters | string[]? | Filtro por tipos de entidade (ex: ['npc', 'location']) |
| limit | number? | Limite de resultados (padrao: 50) |

Retorna GlobalSearchResponse com results (lista de SearchResultDto com title, snippet, bm25_score, content_type, entity_id) e total.

### 26.4 Command Palette (CommandPalette.tsx)

Modal estilo Spotlight/Raycast acessivel via Ctrl+K (ou Cmd+K) e botao na Titlebar:

- Modo Acoes Rapidas: input vazio ou comecando com > â€” navega para qualquer uma das 22 abas, cria nova Ficha/NPC/Missao, alterna sidebar, abre Visao do Espectador, dispara backup manual.
- Modo Busca Semantica: digitacao com debounce de 120ms consulta o IPC global_search, exibe resultados agrupados por categoria com icones RPG e snippets destacados.
- Filtros Rapidos: pÃ­lulas para Tudo, NPCs, Lugares, Fichas, Missoes, Narracoes, Mapas.
- Preview Split-View: painel direito exibe previsao rÃ¡pida do item selecionado (setas â†‘/â†“ para navegar).
- Teclado: â†‘/â†“ navegar, Enter abrir, Shift+Enter abrir em preview lateral, Esc fechar.

### 26.5 Deep-Linking entre Modulos (FocusTarget)

O Zustand layoutStore expÃµe focusTarget e navigateToEntity(target):

interface FocusTarget {
  tabId: string;              // ID da aba de destino (ex: 'npcs', 'sheets')
  entityType: EntityType | null; // Tipo da entidade (opcional)
  entityId: string | null;    // UUID da entidade (opcional)
  openDrawer?: boolean;       // Abrir drawer/modal de visualizacao
}

Quando o Command Palette (ou qualquer outro disparador) chama navigateToEntity, o AppShell abre/ativa a aba correspondente e o modulo de destino le focusTarget para rolar ate o item ou abrir seu drawer automaticamente.

### 26.6 Qualidade Estatica

- cargo clippy -- -D warnings: 0 alertas
- cargo test: 23 testes passando (incluindo busca sem acentos, sanitizacao FTS5, isolamento por campaign_id, novas entidades)
- npx tsc --noEmit: 0 erros
- npx eslint --max-warnings 0: 0 erros
- npx prettier --check: todos os arquivos formatados
- npm run build: build de producao concluido sem avisos
- npx vitest run: 1 teste passando

## 29. Motor de Kanban de Missões (Passo 13/50)

O motor de Kanban de missões permite ao narrador gerenciar as missões da party em um quadro multi-colunas com drag-and-drop, ordenação persistida, filtros avançados e indicadores visuais de progresso, integrado ao banco SQLite e ao Dark Mode.

### 29.1 Backend (Rust)

Localizado em `src-tauri/src/{domain,application,infrastructure,presentation}/quest/`:

- **Migration `0004_quest_metadata.sql`:** adiciona colunas `faction_or_patron`, `icon_name` e `archived_at` à tabela `quests` (existente desde a `0001`).
- **Domain** (`domain/quest/`): entidades `Quest`, `QuestSummary`, `QuestDto`; enums `QuestStatus` (BACKLOG, ACTIVE, IN_PROGRESS, COMPLETED, FAILED, ARCHIVED), `QuestPriority` (LOW, MEDIUM, HIGH, URGENT), `QuestDifficulty` (TRIVIAL, EASY, MODERATE, HARD, DEADLY); trait `QuestRepository`; `QuestError`; marcador DDD `QuestModule`.
- **Application** (`application/quest/`): DTOs `CreateQuestCommand`, `GetQuestResponse`, `ListQuestsResponse`, `UpdateQuestCommand`, `MoveReorderQuestCommand`, `QuickCreateQuestCommand`, `DeleteQuestCommand`, `ListQuestsFilters`; casos de uso `ListQuestsUseCase`, `CreateQuestUseCase`, `GetQuestUseCase`, `UpdateQuestUseCase`, `MoveReorderQuestUseCase`, `QuickCreateQuestUseCase`, `DeleteQuestUseCase`.
- **Infrastructure** (`infrastructure/database/quest_repository.rs`): implementação SQLx do `QuestRepository` com *fractional indexing* (sort_order espaçado por 10000) para reordenação atômica de drag-and-drop entre colunas, cálculo de `sort_order` ao criar, definição automática de `archived_at` ao entrar/sair de ARCHIVED.
- **Presentation** (`presentation/quest_commands.rs`): comandos IPC `list_quests`, `get_quest`, `create_quest`, `update_quest`, `move_and_reorder_quest`, `quick_create_quest`, `delete_quest`.
- **AppState**: `quest_repo: SqliteQuestRepository` injetado via `Manager::manage`.
- **main.rs**: 7 novos comandos IPC registrados no `invoke_handler`.
- Módulos registrados em `domain/mod.rs`, `application/mod.rs`, `infrastructure/database/mod.rs`, `presentation/mod.rs`.

### 29.2 Frontend (React/TypeScript)

Localizado em `src/modules/campaign/quests/`:

- **types.ts**: contratos TypeScript espelhando o backend (`Quest`, `QuestSummaryDto`, `QuestStatus`, `QuestPriority`, `QuestDifficulty`, comandos, filtros, modo de visualização) + configs estáticas `QUEST_STATUSES`, `QUEST_PRIORITIES`, `QUEST_DIFFICULTIES`, `DEFAULT_COLUMN_ORDER`.
- **ipc.ts**: cliente IPC tipado para todos os 7 comandos via Tauri `invoke`.
- **store.ts**: Zustand store `useQuestStore` com estado reativo de missões, filtros, seleção, atualização otimista para drag-and-drop (commit/rollback) e derivados (`getFilteredQuests`, `getQuestsByStatus`).
- **page.tsx**: tela completa com cabeçalho da campanha, barra de filtros, board Kanban (ou lista compacta), modal de criação rápida, toast de exclusão, indicação de salvamento.
- **components/**: `QuestKanbanBoard` (DndContext com 6 colunas), `QuestKanbanColumn` (header colapsável com contador), `QuestKanbanCard` (card com prioridade, dificuldade, barra de progresso de objetivos), `QuestFilters` (busca, filtros multi-seleção, modo kanban/lista), `QuestCreateModal` (modal de criação com validação).
- **Dark Mode**: alinhado aos tokens CSS `--dm-bg-obsidian`, `--dm-bg-slate`, `--dm-accent-gold`, fonte JetBrains Mono para dados numéricos.
- **Dependência:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.

### 29.3 Atalhos de teclado

| Atalho | Ação |
|--------|------|
| F2 | Editar célula (quando integrado à grade) |
| Enter | Confirmar edição de título |
| Esc | Cancelar edição / fechar modal |


## 29. Motor de Kanban de Missões — Detalhamento Completo (Passo 14/50)

O motor de Kanban de missões foi expandido com uma experiência completa de inspeção e edição profunda, permitindo ao narrador compreender todos os detalhes de uma missão, rastrear sub-objetivos, mapear consequências positivas e negativas, vincular entidades do mundo e registrar o desfecho histórico da campanha.

### 29.1 Backend (Rust)

Localizado em `src-tauri/src/{domain,application,infrastructure,presentation}/quest/`:

- **Migration `0005_quest_relations_and_outcomes.sql`:** adiciona colunas `outcome_notes`, `outcome_resolved_at`, `resolution_status`, `linked_entities_json` à tabela `quests`; cria a tabela `quest_outcome_history` para auditoria de desfechos.
- **Domain** (`domain/quest/`): novos tipos `QuestDetailDto`, `QuestLinkedEntity`, `QuestOutcomeHistory`, `UpdateQuestDetailsInput`, `ResolveQuestOutcomeInput`; métodos `find_detail_by_id`, `update_details`, `resolve_outcome` no trait `QuestRepository`.
- **Application** (`application/quest/`): DTOs `QuestDetailResponse`, `UpdateQuestDetailsCommand`, `ResolveQuestOutcomeCommand`, `QuestOutcomeHistoryDto`, `QuestLinkedEntityDto`; casos de uso `GetQuestDetailsUseCase`, `UpdateQuestDetailsUseCase`, `ResolveQuestOutcomeUseCase`.
- **Infrastructure** (`infrastructure/database/quest_repository.rs`): implementação SQLx dos novos métodos com transação atômica para resolução de desfecho (inserção em `quest_outcome_history` + atualização da quest).
- **Presentation** (`presentation/quest_commands.rs`): comandos IPC `get_quest_details`, `update_quest_details`, `resolve_quest_outcome` (além do existente `delete_quest`).

### 29.2 Frontend (React/TypeScript)

Localizado em `src/modules/campaign/quests/`:

- **types.ts:** novos tipos `QuestDetailDto`, `QuestLinkedEntity`, `QuestOutcomeHistory`, `UpdateQuestDetailsCommand`, `ResolveQuestOutcomeCommand`, `QuestDetailResponse`, `UpdateQuestDetailsResponse`, `ResolveQuestOutcomeResponse`.
- **ipc.ts:** funções `getQuestDetails`, `updateQuestDetails`, `resolveQuestOutcome`.
- **store.ts:** estado `selectedQuestDetail` com ações `setSelectedQuestDetail`, `setQuestDetail`, `clearSelectedQuestDetail`.
- **components/QuestDetailModal.tsx:** modal imersivo (split drawer) com cabeçalho de comando e status, barra de fórmulas (fx), barra de progresso de objetivos (1500ms) e salvamento forçado (Ctrl+S).
- **page.tsx:** integração do modal de detalhes ao clique nos cards do Kanban, com atualização reativa do cache do Kanban após edições.

### 29.3 Atalhos de teclado

| Atalho | Ação |
|--------|------|
| F2 | Editar célula (quando integrado à grade) |
| Enter | Confirmar edição de título |
| Esc | Cancelar edição / fechar modal |

## 28. Motor de Planilhas (Passo 12/50)

O motor de planilhas permite ao narrador criar, editar e gerenciar pastas de trabalho eletrônicas estilo Excel/LibreOffice Calc dentro da campanha, com persistência no SQLite, importação/exportação .xlsx/.csv e engine de células própria.

### 28.1 Backend (Rust)

Localizado em `src-tauri/src/{domain,application,infrastructure,presentation}/spreadsheet/`:

- **Domain** (`domain/spreadsheet/`): entidades `Spreadsheet`, `SpreadsheetSummary`, `TemplateType` (blank, treasury_economy, calendar_time_control, random_encounters_d100, xp_evolution), trait `SpreadsheetRepository`, `SpreadsheetError`.
- **Application** (`application/spreadsheet/`): DTOs `CreateSpreadsheetCommand`, `GetSpreadsheetResponse`, `ListSpreadsheetsResponse`, `SaveSpreadsheetDataCommand`, `RenameSpreadsheetCommand`, `DeleteSpreadsheetCommand`; casos de uso `ListSpreadsheetsUseCase`, `CreateSpreadsheetUseCase`, `GetSpreadsheetUseCase`, `SaveSpreadsheetDataUseCase`, `RenameSpreadsheetUseCase`, `DeleteSpreadsheetUseCase`.
- **Infrastructure** (`infrastructure/database/spreadsheet_repository.rs`): implementação SQLx do `SpreadsheetRepository` + funções de importação (`calamine` para .xlsx/.xls/.ods/.csv) e exportação (`rust_xlsxwriter` para .xlsx preservando fórmulas, larguras, cores, bordas).
- **Presentation** (`presentation/spreadsheet_commands.rs`): comandos IPC `list_spreadsheets`, `create_spreadsheet`, `get_spreadsheet`, `save_spreadsheet_data`, `rename_spreadsheet`, `delete_spreadsheet`, `list_spreadsheet_templates`, `import_spreadsheet`, `export_spreadsheet`.
- **AppState**: `spreadsheet_repo: SqliteSpreadsheetRepository` injetado via `Manager::manage`.
- **main.rs**: plugin `tauri-plugin-dialog` registrado + 9 novos comandos no `invoke_handler`.

A tabela `spreadsheets` já existia na migration `0001` (id, campaign_id, title, workbook_data_json, updated_at) e é indexada no FTS5 pela migration `0003` (content_type = 'spreadsheet').

### 28.2 Frontend (React/TypeScript)

Localizado em `src/modules/campaign/spreadsheets/`:

- **types.ts**: contratos TypeScript espelhando o backend + modelo de dados da workbook (`WorkbookData`, `Sheet`, `Cell`, `CellFormat`, `SelectionState`, `ViewportState`).
- **ipc.ts**: cliente IPC tipado para todos os 9 comandos + `openFileDialog`/`saveFileDialog` via `tauri-plugin-dialog` (invoke).
- **store.ts**: Zustand store `useSpreadsheetStore` com estado reativo de pastas de trabalho, workbook, células, seleção, viewport, modo de edição e autosave.
- **page.tsx**: tela completa com file manager lateral (lista de planilhas, criar, importar, excluir), toolbar de formatação (negrito, itálico, sublinhado, tachado, cores, alinhamento, formato numérico), barra de fórmulas (fx), grade de células renderizada em CSS Grid com seleção, navegação por teclado (setas, F2), abas de planilha inferior, autosave debounce (1500ms) e salvamento forçado (Ctrl+S).
- **components/**: `SpreadsheetFileManager`, `FormulaBar`, `Toolbar`, `SheetTabs`, `SpreadsheetGrid`.
- **Dark Mode**: alinhado aos tokens CSS `--dm-bg-obsidian`, `--dm-bg-slate`, `--dm-accent-gold`, fonte JetBrains Mono para dados numéricos.

### 28.3 Atalhos de teclado

| Atalho | Ação |
|--------|------|
| Ctrl+S | Salvar planilha |
| F2 | Editar célula ativa |
| Setas | Navegar entre células |
| Enter | Confirmar edição |
| Esc | Cancelar edição |

## 30. Aba Fichas de Personagens (Passo 15/50)

A aba "Fichas" permite ao narrador gerenciar fichas de personagens (PCs e NPCs) da campanha, com CRUD completo, estúdio de retratos e tokens de batalha (TokenForgeModal), controle de XP/evolução, anotações secretas do GM e integração com o motor de sistemas de RPG (RuleSystem) para templates de ficha do sistema ativo.

### 30.1 Backend (Rust)

Localizado em `src-tauri/src/{domain,application,infrastructure,presentation}/character_sheet/` e `src-tauri/src/presentation/commands.rs`:

- **Domain** (`domain/character_sheet/`): entidades `CharacterSheet`, `CharacterSheetSummary`, comandos de entrada `CreateCharacterSheetInput`, `UpdateCharacterSheetInput`, `AppendEvolutionLogInput`, `UploadSheetPortraitInput`, `UploadSheetTokenInput`, `CropRect`, respostas tipadas, `CharacterSheetError` e trait `CharacterSheetRepository` (`create`, `find_by_id`, `list_by_campaign`, `list_player_sheets`, `list_all_by_campaign`, `update`, `delete`, `append_evolution_log`, `upload_portrait`, `upload_token`).
- **Application** (`application/character_sheet/`): DTOs serializados via serde para IPC e casos de uso `ListCharacterSheetsUseCase`, `CreateCharacterSheetUseCase`, `GetCharacterSheetUseCase`, `UpdateCharacterSheetUseCase`, `AppendEvolutionLogUseCase`, `UploadSheetPortraitUseCase`, `UploadSheetTokenUseCase`, `DeleteCharacterSheetUseCase`.
- **Infrastructure** (`infrastructure/database/character_sheet_repository.rs`): implementação SQLx da tabela `character_sheets` (já existente na migration `0001`), com anexação atômica de XP (soma de deltas do `xp_log_json`) e upload de retrato/token via `ImageProcessorService` (perfis `Portrait`/`Token`, categorias `Portraits`/`Tokens`).
- **Presentation** (`presentation/commands.rs`): comandos IPC `list_character_sheets`, `get_character_sheet`, `create_character_sheet`, `update_character_sheet`, `append_evolution_log`, `upload_sheet_portrait`, `upload_sheet_token`, `delete_character_sheet`.
- **AppState**: `character_sheet_repo: SqliteCharacterSheetRepository` injetado via `Manager::manage` (recebe `ImageProcessorService`).
- **main.rs**: 8 novos comandos de ficha registrados no `invoke_handler`.

### 30.2 Frontend (React/TypeScript)

Localizado em `src/modules/campaign/spreadsheets/` e `src/modules/campaign/pages/sheets.tsx`:

- **types.ts:** contratos TypeScript espelhando o backend (`CharacterSheet`, `CharacterSheetSummary`, `SheetKind`, `CropRect` e comandos/respostas de CRUD, XP, upload e exclusão).
- **ipc.ts:** cliente IPC tipado para os 8 comandos de ficha.
- **store.ts:** Zustand store `useCharacterSheetStore` com `sheets`, `activeSheet`, `isLoading`, `error` e ações `fetchSheets`, `createSheet`, `updateSheet`, `deleteSheet`, `selectSheet`, `appendEvolutionLog`, `uploadPortrait`, `uploadToken`, `clear`.
- **components/:** `CharacterSheetPage` (galeria + detalhamento com sub-abas Ficha do Sistema / Evolução & XP / Anotações do Mestre), `CharacterSheetGallery`, `CharacterSheetCard`, `CharacterSheetFormModal`, `TokenForgeModal` (estúdio de retrato/token), `XpTracker`, `MasterNotesEditor`.
- **pages/sheets.tsx:** bridge para o Navigation Registry (`@modules/campaign/pages/sheets`).
- **WorkspaceTabs.tsx:** a aba `sheets` agora renderiza `CharacterSheetPage` (substituindo o placeholder `EmptyState`).
- **Integração RuleSystem:** `useActiveRuleSystem` fornece o label do sistema de regras, validação de payload (`validateSheetPayload`) e aplicação de template default (`getDefaultSheetTemplate`) na aba "Ficha do Sistema".

### 30.3 Contratos de API / IPC

| Comando | Payload de entrada | Payload de saída |
|---------|-------------------|------------------|
| `list_character_sheets` | `{ campaign_id, is_npc? }` | `{ sheets: CharacterSheetSummary[] }` |
| `get_character_sheet` | `{ id }` | `{ sheet: CharacterSheet }` |
| `create_character_sheet` | `CreateCharacterSheetCommand` | `{ sheet: CharacterSheet }` |
| `update_character_sheet` | `UpdateCharacterSheetCommand` | `{ sheet: CharacterSheet }` |
| `append_evolution_log` | `AppendEvolutionLogCommand` | `{ sheet_id, xp_total, new_level }` |
| `upload_sheet_portrait` | `UploadSheetPortraitCommand` | `{ sheet_id, portrait_path, thumbnail_path }` |
| `upload_sheet_token` | `UploadSheetTokenCommand` | `{ sheet_id, token_path, thumbnail_path }` |
| `delete_character_sheet` | `DeleteCharacterSheetCommand` | `void` |

### 30.4 Qualidade estática (Passo 15/50)

- `cargo clippy -- -D warnings`: 0 alertas
- `cargo test`: 23 testes passando
- `npx tsc --noEmit`: 0 erros
- `npx eslint --max-warnings 0`: 0 erros
- `npx prettier --check`: todos os arquivos formatados
- `npm run build`: build de produção concluído sem avisos
- `npx vitest run`: 1 teste passando

## 31. Template de Ficha AD&D 2E e Motor de Regras Clássicas (Passo 16/50)

O template de ficha AD&D 2E implementa um motor de regras puro e deterministico baseado nas tabelas oficiais do Player's Handbook (2nd Edition), acoplado ao container polimórfico da aba Fichas.

### 31.1 Motor de Regras (`add2eRulesEngine.ts`)

Modulo puro, 100% testado (37 testes unitarios) contendo todas as tabelas classicas do PHB 2e:

- **Força (3-25 + Excepcional 18/01-18/00):** Ajuste de acerto, dano, peso permitido, carga máxima, abrir portas, dobrar barras
- **Destreza (3-25):** Ajuste de reação, ataque à distância, CA defensiva
- **Constituição (3-25):** PV por dado de vida (diferenciando Guerreiro vs Nao-Guerreiro), choque de sistema, ressurreição, veneno, regeneração
- **Inteligência (3-25):** Idiomas adicionais, nível máximo de magia, chance de aprender, magias por nível, imunidade a ilusões
- **Sabedoria (3-25):** Defesa mágica, magias divinas bônus, falha de magia, imunidade a magias mentais
- **Carisma (3-25):** Máximo de seguidores, base de lealdade, ajuste de reação

Também inclui cálculo de CA descendente (-10 a 10) com breakdown completo, THAC0 efetivo, encumbrance baseado no peso permitido da Força, e peso do inventário (10 moedas = 1 lb).

### 31.2 Componente React (`Add2eCharacterSheet.tsx`)

Interface organizada em seções táticas com tipografia `JetBrains Mono` (`tabular-nums`) para números:

- **Cabeçalho Identitário:** Raça, classe(s), kit, nível, alinhamento, divindade, idade, altura, peso, idiomas
- **Painel de Atributos:** Valores base + ajustes calculados em tempo real para todos os 6 atributos
- **Combate & Defesa:** PV com controles rápidos (-1/-5/+1/+5), CA descendente com breakdown (base, armadura, escudo, destreza, mágico), CA sem escudo, CA surpresa, CA toque, THAC0 efetivo, tabela de armas equipadas com Speed Factor integrado à iniciativa
- **Jogadas de Proteção:** 5 jogadas clássicas com base, modificador, valor final e botão de rolagem rápida (1d20)
- **Perícias:** Perícias com armas (slots, nível) e não-armadas (atributo vinculado, modificador, valor alvo)
- **Habilidades de Ladino:** 8 habilidades percentuais com rolagem d100 (condicional para classe Ladino)
- **Expulsão de Mortos-Vivos:** Campo para resultado (condicional para Clérigo/Paladino)
- **Grimório de Magias:** Slots por círculo (1º-9º), magias conhecidas com toggle memorizada/lançada, botão "Descanso Completo"
- **Inventário & Carga:** Carteira de moedas (PP/PO/PE/PS/PC), equipamento com peso, estado de carga visual (Sem Carga/Leve/Moderada/Pesada/Severa)
- **Anotações Secretas do GM:** Campo de texto privado

### 31.3 Autosave & Persistência

Todos os campos estão conectados ao estado local com debounce de 800ms, sincronizado via comando IPC `update_character_sheet` que persiste o `system_data_json` no backend SQLite.

### 31.4 Qualidade estática (Passo 16/50)

- `npx tsc --noEmit`: 0 erros
- `npx eslint --max-warnings 0`: 0 erros
- `npx prettier --check`: todos os arquivos formatados
- `npm run build`: build de produção concluído sem avisos
- `npx vitest run`: 38 testes passando (1 existente + 37 novos do motor de regras)
