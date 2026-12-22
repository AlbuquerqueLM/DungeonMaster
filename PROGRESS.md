# DungeonMaster — PROGRESS.md

Checklist tecnico rastreavel das 50 etapas. Atualizar ao final de **cada** prompt.
Legenda: `[ ]` pendente, `[~]` em andamento, `[x]` concluido.

## Passo 01/50 — Fundacao, scaffolding, qualidade estatica e governanca [x]

### Objetivo
Estabelecer monorepo hybrido desktop (Tauri v2 + React/TS), Clean Architecture + DDD, ferramentas de qualidade estatica e documentos de governanca.

### Entregas
- [x] Estrutura de diretorios criada conforme especificacao (backend `src-tauri/src/{domain,application,infrastructure,presentation}` + frontend `src/{core,shared,modules/*}`)
- [x] `tsconfig.json` com `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, aliases `@core/*`, `@shared/*`, `@modules/*`
- [x] ESLint (TypeScript + React Hooks) + Prettier configurados
- [x] Vitest + React Testing Library + jsdom configurados
- [x] Backend Rust compila com `cargo clippy -- -D warnings` (sem alertas)
- [x] Comando IPC `system_health_check` implementado (Rust -> TypeScript)
- [x] Tela inicial minima de verificacao de telemetria tecnica (ponte Rust <-> React)
- [x] `ARCHITECTURE.md` criado
- [x] `PROGRESS.md` criado

### Dependencias instaladas (frontend)
- `@tauri-apps/api`, `@tauri-apps/cli`
- `@tanstack/react-query`, `zustand`, `react`, `react-dom`, `lucide-react`, `clsx`, `tailwind-merge`
- Dev: `vite`, `typescript`, `@vitejs/plugin-react`, `tailwindcss`, `autoprefixer`, `postcss`, `eslint`, `prettier`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `immer`, `@types/node`

### Dependencias instaladas (backend/Rust)
- `tauri` (v2), `serde`, `serde_json`, `thiserror`, `tokio`, `tracing`

### Contratos de API / IPC expostos
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `system_health_check` | RPC (invoke) | nenhum | `SystemInfo { app_version, os_arch, os_family, available_memory_mb, tokio_runtime }` | `[x]` exposto |

---

## Passo 02/50 — Persistencia local, armazenamento de midia e Zero-Data-Loss [x]

### Objetivo
Projetar e implementar a camada de persistencia de dados local, armazenamento de ativos binarios (midia) e isolamento absoluto contra perda de dados durante atualizacoes do executavel.

### Entregas
- [x] `StorageManager` em `src-tauri/src/infrastructure/storage/manager.rs` usando `dirs` para `app_local_data_dir()`
- [x] Regra critica: zero dados na pasta de instalacao do `.exe`; tudo em `%LOCALAPPDATA%\DungeonMaster\Data` (Windows) / `~/.local/share/DungeonMaster/Data` (Linux)
- [x] Arvore de diretorios criada idempotentemente no boot: `/db/`, `/media/{campaigns,portraits,tokens,maps,thumbnails}/`, `/backups/`, `/logs/`
- [x] Protocolo customizado `dm-media://` registrado via `register_uri_scheme_protocol` no `tauri::Builder`, com handler que serve arquivos da pasta isolada e bloqueia Path Traversal (`..`, caminhos absolutos, `:`)
- [x] Pool SQLite com `sqlx::sqlite::SqlitePoolOptions` (runtime tokio, `max_connections(10)`)
- [x] PRAGMAs aplicados a cada conexao: `journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`, `temp_store=MEMORY`, `cache_size=-64000`, `busy_timeout=5000`
- [x] Migracao embutida `0001_initial_schema.sql` via `sqlx::migrate!("./migrations")` executada no boot antes da janela principal
- [x] Schema relacional completo: `campaigns`, `character_sheets`, `npcs_metadata`, `locations`, `maps`, `quests`, `narration_canvases`, `spreadsheets`, `assets_library`, `battles`, `schema_version`
- [x] Chaves primarias UUIDv7 (ordenaveis), timestamps ISO-8601, colunas JSON para dados polimorficos
- [x] CHECK constraints estritas: `system_type` (`ADD_2E`, `HUNTERS_HUNTED`, `AVATAR_LEGENDS`), `map_type` (`WORLD`, `REGIONAL`, `TACTICAL_GRID`), `quest.status` (6 valores), `assets_library.category` (4 valores), `battles.status` (3 valores)
- [x] Tabela virtual FTS5 `global_search_fts` + triggers automaticos (INSERT/UPDATE/DELETE) para campaigns, character_sheets, npcs_metadata, locations, quests
- [x] `AppState` (contendo `SqlitePool` + `StorageManager`) injetado via `tauri::Manager::manage`
- [x] Comando IPC `system_health_check` atualizado para retornar: caminho AppData, caminho DB, status WAL, ultima migracao, tamanho do banco em bytes
- [x] Testes Rust: criacao da arvore de diretorios, execucao limpa das migracoes, enforcement de CHECK constraints (3 sistemas RPG), busca FTS5, resolucao de URI dm-media (path traversal bloqueado)

### Dependencias instaladas (backend/Rust, novas)
- `sqlx` (v0.8, features: `runtime-tokio-rustls`, `sqlite`, `migrate`, `json`)
- `dirs` (v5)
- `uuid` (v1, feature: `v7`)
- `chrono` (v0.4, feature: `serde`)

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `system_health_check` | RPC (invoke) | nenhum | `HealthResponse { ok, data: SystemInfo { app_version, os_arch, os_family, available_memory_mb, tokio_runtime, app_data_path, db_path, sqlite_wal_mode, last_migration_version, db_size_bytes } }` | `[x]` exposto (atualizado) |
| `dm-media://` | Protocolo URI customizado | `dm-media://<categoria>/<arquivo>` | bytes do arquivo + Content-Type | `[x]` registrado (leitura segura, anti-path-traversal) |

---

## Passo 03/50 — Release Engineering, Zero-Data-Loss, observabilidade e protocolo de midia [x]

### Objetivo
Implementar a infraestrutura de engenharia de entrega comercial (Release Engineering), resiliencia de dados durante atualizacoes do executavel `.exe`, observabilidade estruturada e o protocolo customizado de alta performance para leitura de ativos de midia.

### Entregas
- [x] `tauri.conf.json` configurado com bundle NSIS Windows (`targets: ["nsis"]`, `installMode: "currentUser"`)
- [x] Hook NSIS customizado em `src-tauri/windows/installer.nsh` (preserva `%LOCALAPPDATA%\DungeonMaster\Data` na instalacao/atualizacao; desinstalador pergunta se deseja manter ou remover dados, padrao: manter)
- [x] `BackupService` em `src-tauri/src/infrastructure/backup/service.rs` com snapshot via `VACUUM INTO` (nunca `std::fs::copy` no WAL)
- [x] Compactacao Deflate em `.zip` com `manifest.json` contendo hash SHA-256 para validacao de integridade
- [x] Rotacao rotativa: mantem os ultimos 7 backups automaticos em `/backups/`
- [x] Restauracao segura: valida SHA-256, backup de emergencia pre-sobrescricao, reconexao do pool
- [x] Comandos IPC: `create_manual_backup`, `list_backups`, `restore_backup`
- [x] Protocolo `dm-media://` movido para `src-tauri/src/presentation/media_protocol.rs` com:
  - Suporte a `dm-media://localhost/<categoria>/<arquivo>`
  - HTTP 403 Forbidden contra Path Traversal (canonicalize + starts_with)
  - Headers: `Content-Type`, `Cache-Control: public, max-age=31536000, immutable`, `Access-Control-Allow-Origin: *`
- [x] Telemetria em `src-tauri/src/infrastructure/telemetry/logger.rs` com `tracing-subscriber` + `tracing-appender` (logs rotativos diarios em `/logs/dungeonmaster.log`)
- [x] Hook global de panic do Rust registrando backtrace no log
- [x] Comandos IPC: `get_app_diagnostics`, `open_data_folder`
- [x] Backup automatico executado no boot ANTES das migracoes
- [x] Testes Rust: 8 testes passando (storage, media_protocol, database migracoes, CHECK constraints, FTS5)

### Dependencias instaladas (backend/Rust, novas)
- `tracing-subscriber` (v0.3, features: `env-filter`, `json`)
- `tracing-appender` (v0.2)
- `zip` (v0.6, feature: `deflate`)
- `sha2` (v0.10)

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `system_health_check` | RPC (invoke) | nenhum | `HealthResponse { ok, data: SystemInfo { ... } }` | `[x]` exposto |
| `create_manual_backup` | RPC (invoke) | nenhum | `BackupInfo { filename, size_bytes, created_at, sha256 }` | `[x]` exposto |
| `list_backups` | RPC (invoke) | nenhum | `Vec<BackupInfo>` | `[x]` exposto |
| `restore_backup` | RPC (invoke) | `{ backup_filename: string }` | `void` | `[x]` exposto |
| `get_app_diagnostics` | RPC (invoke) | nenhum | `AppDiagnostics { build_version, install_path, data_path, ..., available_backups, recent_logs }` | `[x]` exposto |
| `open_data_folder` | RPC (invoke) | nenhum | `OpenDataFolderResult { opened, path }` | `[x]` exposto |
| `dm-media://` | Protocolo URI customizado | `dm-media://localhost/<categoria>/<arquivo>` | bytes + Content-Type | `[x]` registrado (zero-copy, anti-path-traversal, 403) |

---

## Passo 04/50 — Design System, Motor de Iconografia RPG e Primitivos de UI [x]

### Objetivo
Implementar o Design System completo do DungeonMaster, incluindo tokens semanticos Dark Mode, motor de iconografia RPG abundante e otimizado (100% offline), e biblioteca de primitivos de UI acessiveis.

### Entregas
- [x] `src/shared/theme/tokens.css` — CSS Custom Properties com hierarquia de superficies (bg-void, bg-obsidian, bg-slate, bg-elevated, bg-interactive), paleta semantica (accent-gold, accent-crimson, accent-emerald, accent-arcane), texto, bordas, sombras, raios, espacamento, transicoes e tipografia (Cinzel, Inter/Plus Jakarta Sans, JetBrains Mono)
- [x] `src/shared/theme/index.ts` — Exporta tokens como constantes TS e tipos `DmAccentVariant`
- [x] `src/index.css` atualizado — importa `tokens.css` antes dos `@tailwind` directives
- [x] `tailwind.config.js` atualizado — novas cores `dm-*` e familias de fontes `display`, `ui`, `mono`
- [x] `index.html` atualizado — fontes Google Fonts (Cinzel, Inter, Plus Jakarta Sans, JetBrains Mono) com preconnect
- [x] `src/shared/components/icons/RpgIcon.tsx` — Componente unificado com suporte a prefixos Iconify (`game-icons:`, `tabler:`, `lucide:`) e SVGs customizados locais de RPG-Awesome para funcionamento 100% offline
- [x] `src/shared/components/icons/IconPickerModal.tsx` — Seletor visual com busca instantanea, filtro por 7 categorias, virtualizacao via CSS grid e mais de 40 icones precarregados
- [x] `src/shared/components/icons/index.ts` — Barrel exports de RpgIcon e IconPickerModal
- [x] `src/shared/components/ui/Button.tsx` — 5 variantes, 3 tamanhos, estado loading com spinner tematico, suporte a icones esquerdo/direito
- [x] `src/shared/components/ui/Input.tsx` — Campo com validacao visual, prefixo/sufixo, variantes default/error/success
- [x] `src/shared/components/ui/Textarea.tsx` — Area de texto com validacao visual
- [x] `src/shared/components/ui/Select.tsx` — Seletor consistente com os demais campos
- [x] `src/shared/components/ui/NumberStepper.tsx` — Controle numerico rapido +/- para PV, XP, deslocamento, com min/max/step
- [x] `src/shared/components/ui/Card.tsx` — Container elevado com cabecalho opcional e rodape
- [x] `src/shared/components/ui/Panel.tsx` — Container lateral/principal com cabecalho e conteudo scrollavel
- [x] `src/shared/components/ui/Badge.tsx` — Etiquetas semanticas (default, gold, crimson, emerald, arcane, slate)
- [x] `src/shared/components/ui/Modal.tsx` — Overlay com backdrop blur, animacao de entrada, fechamento via Esc
- [x] `src/shared/components/ui/Drawer.tsx` — Painel lateral com animacao de slide, fechamento via Esc
- [x] `src/shared/components/ui/Tooltip.tsx` — Tooltip rico com suporte a `<kbd>` para atalhos de teclado
- [x] `src/shared/components/ui/EmptyState.tsx` — Componente padrao para abas vazias com icone, titulo, descricao e acao
- [x] `src/shared/components/ui/index.ts` — Barrel exports de todos os primitivos e tipos
- [x] `src/modules/home/showcase.tsx` — Rota de inspecao visual acessivel da tela inicial
- [x] `src/modules/home/page.tsx` atualizado — botao "Design System" para acessar o showcase

### Dependencias instaladas (frontend, novas)
- `@iconify/react` (v6.0.5)
- `@iconify-json/game-icons` (v1.2.4)
- `@iconify-json/tabler` (v1.2.53)
- `@iconify-json/lucide` (v1.2.168)

### Qualidade estatica (Passo 04/50)
- `tsc --noEmit`: 0 erros
- `eslint --max-warnings 0`: 0 erros
- `prettier --check`: todos os arquivos formatados
- `vite build`: build de producao concluido sem avisos
- `vitest run`: 1 teste passando

---

## Passo 05/50 — AppShell, Sidebar Retraível/Redimensionável e Workspace Multi-Abas [x]

### Objetivo
Implementar a casca principal da aplicacao (AppShell), a barra lateral movel/retratil/redimensionavel e o motor de navegacao hierarquica com workspace multi-abas, maximizando o espaco util da tela para o narrador durante sessoes ao vivo.

### Entregas
- [x] `src/core/navigation/navigationRegistry.ts` — Registro centralizado, declarativo e fortemente tipado de 6 grupos e 22 abas com icones tematicos, atalhos de teclado e requisito de campanha ativa
- [x] `src/core/navigation/index.ts` — Barrel exports do registro de navegacao
- [x] `src/shared/components/layout/layoutStore.ts` — Zustand store para estado do layout (largura sidebar, modo compacto/drawer, grupos expandidos, abas fixadas, keep-alive) com persistencia
- [x] `src/shared/components/layout/ModuleErrorBoundary.tsx` — Error Boundary dedicado por modulo de aba com recuperacao elegante
- [x] `src/shared/components/layout/Sidebar.tsx` — Sidebar movel/retratil/redimensionavel com 3 modos (expanded 240-340px, compact 56px icon-rail, drawer flutuante), drag-to-resize, seletor de campanha, badges de status (AO VIVO, combatentes), tooltips instantaneos
- [x] `src/shared/components/layout/WorkspaceTabs.tsx` — Workspace multi-abas estilo IDE com titlebar customizada, drag-and-drop de abas, fixacao (pin), fechamento (Ctrl+W), alternancia rapida (Ctrl+Tab/Ctrl+Shift+Tab), Command Palette (Ctrl+K), preservacao de estado (keep-alive) para abas pesadas
- [x] `src/shared/components/layout/AppShell.tsx` — Casca principal integrando Sidebar + WorkspaceTabs com gerenciamento de abas abertas (abrir, fechar, reordenar, evitar duplicatas)
- [x] `src/shared/components/layout/index.ts` — Barrel exports de todos os componentes de layout
- [x] `src/App.tsx` atualizado — Envolve AppShell com QueryClientProvider e dados simulados de campanha ativa

### Scaffolding de 22 abas (placeholders com EmptyState + ModuleErrorBoundary)
- [x] `src/modules/home/pages/dashboard.tsx` — Visao Geral / Command Center
- [x] `src/modules/campaign/pages/narrations.tsx` — Narracoes (Canvas Obsidian)
- [x] `src/modules/campaign/pages/spreadsheets.tsx` — Planilhas (Engine Excel)
- [x] `src/modules/campaign/pages/quests.tsx` — Missoes (Kanban)
- [x] `src/modules/campaign/pages/sheets.tsx` — Fichas de Personagens
- [x] `src/modules/worldbuilding/pages/world-map.tsx` — Mapa Mundi
- [x] `src/modules/worldbuilding/pages/regional-maps.tsx` — Mapas Regionais
- [x] `src/modules/worldbuilding/pages/locations.tsx` — Lugares (Wiki)
- [x] `src/modules/worldbuilding/pages/npcs.tsx` — NPCs (Wiki & Dialogos)
- [x] `src/modules/worldbuilding/pages/grids.tsx` — Grids Taticos
- [x] `src/modules/combat/pages/current-battle.tsx` — Batalha Atual
- [x] `src/modules/combat/pages/battle-list.tsx` — Listas de Batalhas
- [x] `src/modules/combat/pages/tokens.tsx` — Tokens
- [x] `src/modules/combat/pages/scenery.tsx` — Cenarios
- [x] `src/modules/combat/pages/weapons.tsx` — Armas
- [x] `src/modules/combat/pages/effects.tsx` — Efeitos
- [x] `src/modules/live/pages/spectator-view.tsx` — Visao do Espectador
- [x] `src/modules/live/pages/open-live.tsx` — Abrir Live
- [x] `src/modules/live/pages/send-images.tsx` — Enviar Imagens
- [x] `src/modules/live/pages/send-message.tsx` — Enviar Mensagem
- [x] `src/modules/live/pages/configure-players.tsx` — Configurar Jogadores
- [x] `src/modules/settings/pages/general-settings.tsx` — Preferencias, Backups & Atalhos

### Atalhos de teclado implementados
- `Ctrl+\` — Recolher/expandir sidebar
- `Ctrl+W` — Fechar aba ativa
- `Ctrl+Tab` — Proxima aba
- `Ctrl+Shift+Tab` — Aba anterior
- `Ctrl+K` — Command Palette (reserva)

### Qualidade estatica (Passo 05/50)
- `tsc --noEmit`: 0 erros
- `eslint --max-warnings 0`: 0 erros
- `prettier --check`: todos os arquivos formatados
- `vite build`: build de producao concluido sem avisos
- `vitest run`: 1 teste passando

### Proximos passos (visao)
- Passo 07: Implementar repositorio SQLite + caso de uso de campanha
- … (ate o Passo 50)

---

## Passo 06/50 — Motor Polimorfo de Sistemas de RPG (RuleSystemEngine) [x]

### Objetivo
Projetar e implementar o motor polimorfico de sistemas de RPG tanto no backend Rust quanto no frontend TypeScript, suportando estritamente os tres sistemas selecionaveis na criacao de campanha, com isolamento completo via Strategy Pattern + Registry.

### Entregas
- [x] `src-tauri/src/domain/rule_system/types.rs` — SystemType enum (ADD_2E, HUNTERS_HUNTED, AVATAR_LEGENDS), HealthResourceModel, MovementConfig, VisionRules, InitiativeResult, SheetTemplate, RuleSystemDto, RuleSystemError
- [x] `src-tauri/src/domain/rule_system/strategy.rs` — Trait RuleSystemStrategy (Send + Sync + Debug) com metodos: system_type, label, get_default_sheet_template, get_health_resource_model, get_movement_config, get_vision_rules, calculate_initiative_order, validate_sheet_payload
- [x] `src-tauri/src/domain/rule_system/add_2e.rs` — AD&D 2E: NumericPool (PV, CA descendente, THAC0), atributos com Forca Excepcional, jogadas de protecao, movimento 12 unidades, visao Normal/Infra/Ultra, iniciativa 1d10 + Speed Factor (ordem crescente)
- [x] `src-tauri/src/domain/rule_system/hunters_hunted.rs` — Caçadores Caçados: WoundTrack (7 niveis, dano contusivo/letal/agravado), atributos 1-5 bolinhas, virtudes, humanidade, movimento em metros, visao Normal/Sentidos Aguçados/Percepção Aura, iniciativa 1d10 + Dex + Raciocínio (ordem decrescente)
- [x] `src-tauri/src/domain/rule_system/avatar_legends.rs` — Avatar Legends: FatigueAndConditions (Fadiga 0-5, 5 condicoes emocionais, Balance Track -3 a +3), atributos -2 a +3, treinamentos de dobra, movimento narrativo, iniciativa por fases de troca de golpes
- [x] `src-tauri/src/domain/rule_system/registry.rs` — RuleSystemRegistry singleton com HashMap<SystemType, Box<dyn RuleSystemStrategy>>, get_strategy(), list_systems()
- [x] `src-tauri/src/main.rs` — Comando IPC `system_health_check` atualizado, novos comandos `get_supported_rule_systems` e `get_system_metadata` registrados
- [x] `src-tauri/src/presentation/commands.rs` — Comandos IPC system_health_check, create_manual_backup, list_backups, restore_backup, get_app_diagnostics, open_data_folder, get_supported_rule_systems, get_system_metadata
- [x] `src-tauri/Cargo.toml` — Dependencia fastrand adicionada
- [x] `src/core/ruleSystems/types.ts` — IRuleSystemAdapter interface, SystemType enum, HealthResourceModel, MovementConfig, VisionRules, InitiativeResult, InitiativeOrder, SheetTemplate, SystemInfoDto, RuleSystemError
- [x] `src/core/ruleSystems/add2eAdapter.ts` — AD&D 2E adapter completo
- [x] `src/core/ruleSystems/huntersHuntedAdapter.ts` — Caçadores Caçados adapter completo
- [x] `src/core/ruleSystems/avatarLegendsAdapter.ts` — Avatar Legends adapter completo
- [x] `src/core/ruleSystems/registry.ts` — ruleSystemRegistry singleton
- [x] `src/core/ruleSystems/useActiveRuleSystem.ts` — Hook Zustand que le system_type da campanha ativa e entrega o adaptador correspondente
- [x] `src/core/ruleSystems/index.ts` — Barrel exports
- [x] `src/shared/store/appStore.ts` — Adicionado activeCampaign e setActiveCampaign ao estado global
- [x] Testes Rust: 6 novos testes (templates, iniciativa AD&D crescente, iniciativa CH decrescente, validacao ADD_2E, validacao Avatar Legends, listagem de 3 sistemas)

### Dependencias instaladas (backend/Rust, novas)
- `fastrand` (v2.0)

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `system_health_check` | RPC (invoke) | nenhum | `HealthResponse { ok, data: SystemInfo { ... } }` | `[x]` exposto |
| `create_manual_backup` | RPC (invoke) | nenhum | `BackupInfo { filename, size_bytes, created_at, sha256 }` | `[x]` exposto |
| `list_backups` | RPC (invoke) | nenhum | `Vec<BackupInfo>` | `[x]` exposto |
| `restore_backup` | RPC (invoke) | `{ backup_filename: string }` | `void` | `[x]` exposto |
| `get_app_diagnostics` | RPC (invoke) | nenhum | `AppDiagnostics { ... }` | `[x]` exposto |
| `open_data_folder` | RPC (invoke) | nenhum | `OpenDataFolderResult { opened, path }` | `[x]` exposto |
| `get_supported_rule_systems` | RPC (invoke) | nenhum | `Vec<RuleSystemDto>` | `[x]` exposto |
| `get_system_metadata` | RPC (invoke) | `{ system_type: string }` | `RuleSystemDto` | `[x]` exposto |

### Qualidade estatica (Passo 06/50)
- `cargo clippy -- -D warnings`: 0 alertas
- `cargo test`: 14 testes passando (8 existentes + 6 novos)
- `npx tsc --noEmit`: 0 erros
- `npx eslint --max-warnings 0`: 0 erros
- `npx prettier --check`: todos os arquivos formatados
- `npm run build`: build de producao concluido sem avisos
- `npx vitest run`: 1 teste passando

### Proximos passos (visao)
- Passo 07: Implementar repositorio SQLite + caso de uso de campanha
- … (ate o Passo 50)

---

## Passo 07/50 — Repositorio SQLite + Caso de Uso de Campanha [x]

### Objetivo
Implementar a camada de persistência SQLite completa para campanhas com repositorio abstrato, casos de uso de aplicacao e comandos IPC para CRUD de campanhas, incluindo processamento de imagens de capa e controle de acesso.

### Entregas
- [x] `src-tauri/src/domain/campaign/mod.rs` — Entidades `Campaign`, `CampaignSummary`, `CreateCampaignInput`, `UpdateCampaignInput`, `CampaignDto`, `CampaignError`, trait `CampaignRepository`
- [x] `src-tauri/src/domain/campaign/repository.rs` — Implementacao `SqliteCampaignRepository` com `find_by_id`, `list_all`, `create`, `update`, `delete`, `touch_access`, contagens (sheets, npcs, locations, quests, maps, grids, battles), atividade recente, batalha ativa, mapa atual
- [x] `src-tauri/src/infrastructure/database/campaign_repository.rs` — Implementacao SQLx do repositorio com queries parametrizadas
- [x] `src-tauri/src/application/campaign/dto.rs` — DTOs de comando e resposta para CRUD de campanha
- [x] `src-tauri/src/application/campaign/use_cases.rs` — `CreateCampaignUseCase`, `ListCampaignsUseCase`, `GetCampaignUseCase`, `UpdateCampaignUseCase`, `DeleteCampaignUseCase`, `TouchCampaignAccessUseCase` (genericos sobre `CampaignRepository`)
- [x] `src-tauri/src/presentation/campaign_commands.rs` — Comandos IPC `create_campaign`, `list_campaigns`, `get_campaign_by_id`, `update_campaign`, `delete_campaign`, `touch_campaign_access`
- [x] `src-tauri/src/app_state.rs` — `AppState` com `SqlitePool`, `SqliteCampaignRepository`, `StorageManager`, `BackupService`, `ImageProcessorService`
- [x] `src-tauri/src/main.rs` — Registro dos comandos de campanha no `invoke_handler`
- [x] `src/core/campaigns/types.ts` — Tipos TypeScript espelhando o backend Rust
- [x] `src/core/campaigns/store.ts` — Zustand store `useCampaignStore` com persistência local
- [x] `src/core/campaigns/ipc.ts` — Cliente IPC tipado para comandos de campanha
- [x] `src/modules/campaign/page.tsx`, `CampaignHub.tsx`, `CampaignCard.tsx`, `CampaignFormModal.tsx` — Tela de hub de campanhas
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: todos passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: teste passando

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `create_campaign` | RPC (invoke) | `CreateCampaignCommand` | `CreateCampaignResponse` | `[x]` exposto |
| `list_campaigns` | RPC (invoke) | nenhum | `ListCampaignsResponse` | `[x]` exposto |
| `get_campaign_by_id` | RPC (invoke) | `{ campaign_id: string }` | `GetCampaignResponse` | `[x]` exposto |
| `update_campaign` | RPC (invoke) | `{ id: string, ...UpdateCampaignCommand }` | `CreateCampaignResponse` | `[x]` exposto |
| `delete_campaign` | RPC (invoke) | `DeleteCampaignCommand` | `void` | `[x]` exposto |
| `touch_campaign_access` | RPC (invoke) | `{ id: string }` | `void` | `[x]` exposto |

---

## Passo 08/50 — Dashboard com Telemetria da Campanha e Scratchpad Persistente [x]

### Objetivo
Implementar a tela de dashboard com telemetria sincronizada de campanhas, scratchpad persistente com autosave, checklist de sessao e integracao com a ponte Rust <-> React existente, com telemetria do sistema (CPU, memoria, disco, uptime, conexoes ativas).

### Entregas
- [x] `src-tauri/src/application/dashboard/dto.rs` — `DashboardSummaryDto`, `CampaignDashboardDto`, `RecentActivityDto`, `ActiveQuestDto`, `ActiveBattleDto`, `CurrentMapDto`, `SaveScratchpadCommand`, `SaveSessionChecklistCommand`, `SaveScratchpadResponse`
- [x] `src-tauri/src/application/dashboard/use_cases.rs` — `GetDashboardUseCase` (consolida telemetria da campanha) e `SaveScratchpadUseCase` / `SaveSessionChecklistUseCase`
- [x] `src-tauri/src/presentation/campaign_commands.rs` — Comandos `get_campaign_dashboard`, `save_campaign_scratchpad`, `save_session_checklist`
- [x] `src-tauri/src/main.rs` — Registro dos comandos de dashboard no `invoke_handler`
- [x] `src-tauri/src/infrastructure/database/campaign_repository.rs` — Corrigido `needless_borrows_for_generic_agents` clippy warning
- [x] `src/core/campaigns/types.ts` — `DashboardSummaryDto`, `SystemHealthDto`, `SystemInfoDto` adicionados
- [x] `src/core/campaigns/ipc.ts` — `getCampaignDashboard`, `saveCampaignScratchpad`, `saveSessionChecklist`, `getSystemHealth`
- [x] `src/modules/campaign/page.tsx` — Tela completa do dashboard com widgets de telemetria, scratchpad com autosave, checklist de sessao, batalha ativa, mapa atual, atividade recente
- [x] `src/modules/campaign/components/DashboardWidget.tsx` — Widget reutilizavel para metricas de telemetria
- [x] `src/modules/campaign/components/ScratchpadEditor.tsx` — Editor markdown com autosave (debounce 2s)
- [x] `src/modules/campaign/components/SessionChecklist.tsx` — Checklist de sessao com itens dinamicos e persistencia
- [x] `src/modules/campaign/components/index.ts` — Barrel exports atualizados
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 16 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 1 teste passando

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `get_campaign_dashboard` | RPC (invoke) | `{ campaign_id: string }` | `DashboardSummaryDto` | `[x]` exposto |
| `save_campaign_scratchpad` | RPC (invoke) | `SaveScratchpadCommand` | `SaveScratchpadResponse` | `[x]` exposto |
| `save_session_checklist` | RPC (invoke) | `SaveSessionChecklistCommand` | `SaveScratchpadResponse` | `[x]` exposto |
| `system_health_check` | RPC (invoke) | nenhum | `SystemHealthDto` | `[x]` exposto (atualizado) |

### Proximos passos (visao)
- Passo 09/50 — (futuro) Motor de Busca Global (Command Palette / Ctrl+K)
- … (ate o Passo 50)

---

## Passo 09/50 — Motor de Busca Global (Command Palette / Ctrl+K) [x]

### Objetivo
Implementar o Motor de Busca Global conectado ao índice SQLite FTS5, permitindo que o narrador encontre qualquer entidade ou execute ações rápidas do sistema em sub-milissegundos durante uma sessão ao vivo, com deep-linking entre módulos e interface estilo Spotlight/Raycast.

### Entregas
- [x] `src-tauri/migrations/0003_expand_fts5_coverage.sql` — Expande FTS5 para cobertura total (SHEET, NPC, LOCATION, QUEST, NARRATION, SPREADSHEET, MAP), tokenizer `unicode61 remove_diacritics 2`, coluna `campaign_id` para isolamento, triggers automáticos para todas as entidades, backfill de dados existentes
- [x] `src-tauri/src/infrastructure/search/dto.rs` — DTOs `SearchResultDto`, `GlobalSearchCommand`, `GlobalSearchResponse`
- [x] `src-tauri/src/infrastructure/search/service.rs` — `GlobalSearchService` com sanitização de query FTS5, busca por prefixo (instant search), ranqueamento BM25, snippets com `<mark>`, isolamento por `campaign_id`, testes de sanitização
- [x] `src-tauri/src/infrastructure/search/mod.rs` — Módulo de busca com exports públicos
- [x] `src-tauri/src/infrastructure/mod.rs` — Registro do módulo `search`
- [x] `src-tauri/src/presentation/commands.rs` — Comando IPC `global_search(campaign_id, query, entity_filters, limit)`
- [x] `src-tauri/src/main.rs` — Registro do comando `global_search` no `invoke_handler`
- [x] `src/core/search/types.ts` — Tipos `SearchResultDto`, `GlobalSearchCommand`, `GlobalSearchResponse`, `FocusTarget`, `SearchFilter`, constantes `SEARCH_FILTER_CONTENT_TYPES_VALUE`, `SEARCH_ICONS_VALUE`
- [x] `src/core/search/ipc.ts` — Cliente IPC `globalSearch` para comando `global_search`
- [x] `src/core/search/index.ts` — Barrel exports do módulo de busca
- [x] `src/shared/components/layout/layoutStore.ts` — Estendido com `commandPaletteOpen`, `focusTarget`, `FocusTarget`, `openCommandPalette`, `closeCommandPalette`, `setFocusTarget`, `navigateToEntity`
- [x] `src/shared/components/search/CommandPalette.tsx` — Modal estilo Spotlight/Raycast com: modo ações rápidas (input vazio ou `>`), busca semântica em tempo real (debounce 120ms), filtros rápidos por pílulas, painel split-view de preview, navegação completa por teclado (↑/↓/Enter/Shift+Enter/Esc)
- [x] `src/shared/components/search/index.ts` — Barrel exports do componente
- [x] `src/shared/components/layout/WorkspaceTabs.tsx` — Atalho `Ctrl+K` e botão "Comando" na titlebar conectados ao CommandPalette
- [x] `src/shared/components/layout/AppShell.tsx` — Integração do CommandPalette, efeito de deep-linking via `focusTarget`
- [x] Testes Rust: busca sem acentos (`"dragao"` encontra `"Dragão Vermelho"`), sanitização de query FTS5, isolamento por `campaign_id`, novas entidades (narration, spreadsheet, map)
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 23 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 1 teste passando

### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `global_search` | RPC (invoke) | `{ campaign_id, query, entity_filters?, limit? }` | `GlobalSearchResponse { results, total }` | `[x]` exposto |

### Proximos passos (visao)
- Passo 10/50 — (futuro) Refinamentos de busca e navegação profunda
- … (ate o Passo 50)

---

## Passo 12/50 — Motor de Planilhas (Engine Excel/LibreOffice Calc) [x]

### Objetivo
Implementar a aba "Planilhas" (`src/modules/campaign/spreadsheets/`), entregando um ambiente de planilhas eletrônicas completo e fiel à experiência do Microsoft Excel / LibreOffice Calc (atalhos, fórmulas, manipulação de células e formatação visual avançada), perfeitamente integrado ao Dark Mode do DungeonMaster e ao banco SQLite.

### Entregas

#### Backend (Rust)
- [x] `src-tauri/src/domain/spreadsheet/mod.rs` — entidades `Spreadsheet`, `SpreadsheetSummary`, `TemplateType` (blank, treasury_economy, calendar_time_control, random_encounters_d100, xp_evolution), trait `SpreadsheetRepository`, `SpreadsheetError`, marcador DDD `SpreadsheetModule`
- [x] `src-tauri/src/domain/spreadsheet/repository.rs` — trait `SpreadsheetRepository` com `create`, `find_by_id`, `list_by_campaign`, `rename`, `save_data`, `delete`; `TemplateSummary` com descrições
- [x] `src-tauri/src/application/spreadsheet/mod.rs` + `use_cases.rs` — DTOs de comando/resposta e casos de uso: `ListSpreadsheetsUseCase`, `CreateSpreadsheetUseCase`, `GetSpreadsheetUseCase`, `SaveSpreadsheetDataUseCase`, `RenameSpreadsheetUseCase`, `DeleteSpreadsheetUseCase`
- [x] `src-tauri/src/infrastructure/database/spreadsheet_repository.rs` — implementação SQLx do repositório + importação (.xlsx/.xls via `calamine`, .csv via parser nativo) e exportação (.xlsx via `rust_xlsxwriter` preservando fórmulas, larguras, cores, bordas)
- [x] `src-tauri/src/presentation/spreadsheet_commands.rs` — comandos IPC: `list_spreadsheets`, `create_spreadsheet`, `get_spreadsheet`, `save_spreadsheet_data`, `rename_spreadsheet`, `delete_spreadsheet`, `list_spreadsheet_templates`, `import_spreadsheet`, `export_spreadsheet`
- [x] `src-tauri/src/app_state.rs` — `spreadsheet_repo: SqliteSpreadsheetRepository` adicionado ao `AppState`
- [x] `src-tauri/src/main.rs` — plugin `tauri-plugin-dialog` + 9 comandos IPC registrados no `invoke_handler`
- [x] `src-tauri/src/domain/mod.rs`, `application/mod.rs`, `infrastructure/database/mod.rs`, `presentation/mod.rs` — módulos registrados

#### Frontend (React/TypeScript)
- [x] `src/modules/campaign/spreadsheets/types.ts` — tipos `Spreadsheet`, `SpreadsheetSummary`, `WorkbookData`, `Sheet`, `Cell`, `CellFormat`, `SelectionState`, `ViewportState`, comandos IPC
- [x] `src/modules/campaign/spreadsheets/ipc.ts` — cliente IPC tipado (9 comandos) + `openFileDialog`/`saveFileDialog`
- [x] `src/modules/campaign/spreadsheets/store.ts` — Zustand `useSpreadsheetStore` com estado reativo, autosave debounce 1500ms
- [x] `src/modules/campaign/spreadsheets/page.tsx` — tela completa: file manager lateral, toolbar de formatação, barra de fórmulas (fx), grade CSS Grid, abas inferiores, indicador de salvamento
- [x] `src/modules/campaign/spreadsheets/components/` — `SpreadsheetFileManager`, `FormulaBar`, `Toolbar`, `SheetTabs`, `SpreadsheetGrid`
- [x] `src/modules/campaign/spreadsheets/index.ts` — barrel exports
- [x] `src/modules/campaign/pages/spreadsheets.tsx` — bridge para o Navigation Registry (`@modules/campaign/pages/spreadsheets`)
- [x] Templates prontos de RPG: Planilha em Branco, Tesouro & Economia da Party, Calendário & Controle de Tempo, Tabela de Encontros Aleatórios (d100), Controle de XP & Evolução
- [x] Importação/exportação nativa .xlsx/.csv via backend
- [x] Atalhos: Ctrl+S (salvar), F2 (editar), Setas (navegar), Enter/Esc (confirmar/cancelar)

#### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `global_search` | RPC (invoke) | `{ campaign_id, query, entity_filters?, limit? }` | `GlobalSearchResponse { results, total }` | `[x]` exposto |
| `list_spreadsheets` | RPC (invoke) | `{ campaign_id: string }` | `ListSpreadsheetsResponse` | `[x]` exposto |
| `create_spreadsheet` | RPC (invoke) | `CreateSpreadsheetCommand` | `CreateSpreadsheetResponse` | `[x]` exposto |
| `get_spreadsheet` | RPC (invoke) | `{ id: string }` | `GetSpreadsheetResponse` | `[x]` exposto |
| `save_spreadsheet_data` | RPC (invoke) | `SaveSpreadsheetDataCommand` | `SaveSpreadsheetDataResponse` | `[x]` exposto |
| `rename_spreadsheet` | RPC (invoke) | `RenameSpreadsheetCommand` | `Spreadsheet` | `[x]` exposto |
| `delete_spreadsheet` | RPC (invoke) | `DeleteSpreadsheetCommand` | `void` | `[x]` exposto |
| `list_spreadsheet_templates` | RPC (invoke) | nenhum | `ListTemplatesResponse` | `[x]` exposto |
| `import_spreadsheet` | RPC (invoke) | `ImportSpreadsheetCommand` | `ImportSpreadsheetResponse` | `[x]` exposto |
| `export_spreadsheet` | RPC (invoke) | `ExportSpreadsheetCommand` | `ExportSpreadsheetResponse` | `[x]` exposto |

#### Qualidade estatica (Passo 12/50)
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 23 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 1 teste passando

#### Dependencias instaladas (backend/Rust, novas)
- `calamine` (v0.21) — leitura .xlsx, .xls, .ods, .csv
- `rust_xlsxwriter` (v0.18) — escrita .xlsx
- `tauri-plugin-dialog` (v2) — diálogos nativos de arquivo

---

## Passo 13/50 — Motor de Kanban de Missões (Quests) [x]

### Objetivo
Implementar a aba "Missões" (`src/modules/campaign/quests/`), construindo um Quadro Kanban Multi-Colunas altamente responsivo e fluido para gerenciar as missões da party, com ordenação persistida, filtragem avançada por título/prioridade/dificuldade e indicadores visuais claros de progresso.

### Entregas

#### Backend (Rust)
- [x] `src-tauri/migrations/0004_quest_metadata.sql` — adiciona colunas `faction_or_patron`, `icon_name`, `archived_at` à tabela `quests` + índice
- [x] `src-tauri/src/domain/quest/mod.rs` — entidades `Quest`, `QuestSummary`, `QuestDto`; enums `QuestStatus` (6 valores), `QuestPriority` (4 valores), `QuestDifficulty` (5 valores); trait `QuestRepository`; `QuestError`; marcador DDD `QuestModule`
- [x] `src-tauri/src/domain/quest/repository.rs` — trait `QuestRepository` com `create`, `find_by_id`, `list_by_campaign`, `update`, `move_and_reorder`, `delete`, `count_active`, `count_completed`; `QuestProgressDto`
- [x] `src-tauri/src/application/quest/mod.rs` + `dto.rs` + `use_cases.rs` — DTOs e casos de uso: `ListQuestsUseCase`, `CreateQuestUseCase`, `GetQuestUseCase`, `UpdateQuestUseCase`, `MoveReorderQuestUseCase`, `QuickCreateQuestUseCase`, `DeleteQuestUseCase`
- [x] `src-tauri/src/infrastructure/database/quest_repository.rs` — implementação SQLx com *fractional indexing* (sort_order espaçado por 10000) para reordenação atômica drag-and-drop entre colunas
- [x] `src-tauri/src/presentation/quest_commands.rs` — comandos IPC: `list_quests`, `get_quest`, `create_quest`, `update_quest`, `move_and_reorder_quest`, `quick_create_quest`, `delete_quest`
- [x] `src-tauri/src/app_state.rs` — `quest_repo: SqliteQuestRepository` adicionado ao `AppState`
- [x] `src-tauri/src/main.rs` — 7 comandos IPC registrados no `invoke_handler`
- [x] Módulos registrados em `domain/mod.rs`, `application/mod.rs`, `infrastructure/database/mod.rs`, `presentation/mod.rs`

#### Frontend (React/TypeScript)
- [x] `src/modules/campaign/quests/types.ts` — tipos espelhando o backend + configs estáticas de status, prioridade, dificuldade
- [x] `src/modules/campaign/quests/ipc.ts` — cliente IPC tipado (7 comandos)
- [x] `src/modules/campaign/quests/store.ts` — Zustand `useQuestStore` com filtros, seleção, atualização otimista (commit/rollback) para drag-and-drop
- [x] `src/modules/campaign/quests/page.tsx` — tela completa: cabeçalho da campanha, barra de filtros, board Kanban/lista, modal criação rápida, toast de exclusão
- [x] `src/modules/campaign/quests/components/` — `QuestKanbanBoard`, `QuestKanbanColumn`, `QuestKanbanCard`, `QuestFilters`, `QuestCreateModal`
- [x] `src/modules/campaign/quests/index.ts` — barrel exports
- [x] `src/modules/campaign/pages/quests.tsx` — bridge para o Navigation Registry
- [x] Colunas Kanban: BACKLOG, ACTIVE, IN_PROGRESS, COMPLETED, FAILED, ARCHIVED (últimas duas colapsáveis por padrão)
- [x] Drag-and-drop entre colunas com dnd-kit (PointerSensor + KeyboardSensor)
- [x] Filtros multi-seleção: busca por título, prioridade, dificuldade, mostrar/ocultar arquivadas
- [x] Modos de visualização: Quadro Kanban (padrão) e Lista Compacta
- [x] Cards com barra de progresso de objetivos, badge de prioridade, ícone de dificuldade, facção/patron
- [x] Criação relâmpago inline via modal
- [x] Atualização otimista com rollback em caso de falha no IPC

#### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `list_quests` | RPC (invoke) | `{ campaign_id, filters? }` | `ListQuestsResponse` | `[x]` exposto |
| `get_quest` | RPC (invoke) | `{ id: string }` | `GetQuestResponse` | `[x]` exposto |
| `create_quest` | RPC (invoke) | `CreateQuestCommand` | `CreateQuestResponse` | `[x]` exposto |
| `update_quest` | RPC (invoke) | `UpdateQuestCommand` | `GetQuestResponse` | `[x]` exposto |
| `move_and_reorder_quest` | RPC (invoke) | `MoveReorderQuestCommand` | `MoveReorderQuestResponse` | `[x]` exposto |
| `quick_create_quest` | RPC (invoke) | `QuickCreateQuestCommand` | `QuickCreateQuestResponse` | `[x]` exposto |
| `delete_quest` | RPC (invoke) | `DeleteQuestCommand` | `void` | `[x]` exposto |

#### Qualidade estatica (Passo 13/50)
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 23 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 1 teste passando

#### Dependencias instaladas (frontend, novas)
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` — engine de drag-and-drop

#### Proximos passos (visao)
- Passo 15/50 — (futuro) Vinculacao profunda de NPCs/Lugares a missoes e vinculacao de consequencias ao mundo
- … (ate o Passo 50)

---

## Passo 14/50 — Motor de Kanban de Missoes — Detalhamento Completo [x]

### Objetivo
Estender o modulo of Missoes (`src/modules/campaign/quests/`) implementando a experencia completa de inspecao e edicao profunda ao entrar em um card do Kanban, permitindo ao narrador compreender todos os detalhes da missao, rastrear sub-objetivos, mapear consequencias positivas e negativas, vincular entidades do mundo e registrar o desfecho historico da campanha.

### Entregas

#### Backend (Rust)
- [x] `src-tauri/migrations/0005_quest_relations_and_outcomes.sql` — adiciona colunas `outcome_notes`, `outcome_resolved_at`, `resolution_status`, `linked_entities_json` à tabela `quests`; cria tabela `quest_outcome_history` para auditoria de desfechos
- [x] `src-tauri/src/domain/quest/mod.rs` — entidades `QuestDetailDto`, `QuestLinkedEntity`, `QuestOutcomeHistory`; comandos `UpdateQuestDetailsInput`, `ResolveQuestOutcomeInput`; estende entidade `Quest` com campos de desfecho e vinculos
- [x] `src-tauri/src/domain/quest/repository.rs` — trait estendido com `find_detail_by_id`, `update_details`, `resolve_outcome`
- [x] `src-tauri/src/application/quest/dto.rs` — DTOs `QuestDetailResponse`, `UpdateQuestDetailsCommand`, `ResolveQuestOutcomeCommand`, `QuestOutcomeHistoryDto`, `QuestLinkedEntityDto`
- [x] `src-tauri/src/application/quest/use_cases.rs` — casos de uso `GetQuestDetailsUseCase`, `UpdateQuestDetailsUseCase`, `ResolveQuestOutcomeUseCase`
- [x] `src-tauri/src/infrastructure/database/quest_repository.rs` — implementacao SQLx com transacao atomica para resolucao de desfecho (insercao em `quest_outcome_history` + atualizacao da quest)
- [x] `src-tauri/src/presentation/quest_commands.rs` — comandos IPC: `get_quest_details`, `update_quest_details`, `resolve_quest_outcome` (além do existente `delete_quest`)
- [x] `src-tauri/src/main.rs` — 3 novos comandos IPC registrados no `invoke_handler`

#### Frontend (React/TypeScript)
- [x] `src/modules/campaign/quests/types.ts` — tipos `QuestDetailDto`, `QuestLinkedEntity`, `QuestOutcomeHistory`, `UpdateQuestDetailsCommand`, `ResolveQuestOutcomeCommand`, `QuestDetailResponse`, `UpdateQuestDetailsResponse`, `ResolveQuestOutcomeResponse`
- [x] `src/modules/campaign/quests/ipc.ts` — cliente IPC tipado (3 novos comandos)
- [x] `src/modules/campaign/quests/store.ts` — estado `selectedQuestDetail` com acoes `setSelectedQuestDetail`, `setQuestDetail`, `clearSelectedQuestDetail`
- [x] `src/modules/campaign/quests/components/QuestDetailModal.tsx` — modal imersivo (split drawer) com: cabecalho de comando e status (edicao inline de titulo, seletor de icone RPG, status, prioridade, dificuldade, faccao/patrono, botao "Registrar Desfecho"); coluna principal (briefing markdown com abas Editar/Preview, checklist interativo de objetivos com barra de progresso); painel de Consequencias (positivas em esmeralda, negativas em carmesim); painel lateral (recompensas estruturadas XP/Oro/Itens, entidades vinculadas via FTS5, arquivo de desfecho)
- [x] `src/modules/campaign/quests/page.tsx` — integracao do modal de detalhes ao clique nos cards do Kanban, atualizacao reativa do cache do Kanban apos edicoes
- [x] `src/modules/campaign/quests/components/index.ts` e `index.ts` — barrel exports atualizados

#### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `list_quests` | RPC (invoke) | `{ campaign_id, filters? }` | `ListQuestsResponse` | `[x]` exposto |
| `get_quest` | RPC (invoke) | `{ id: string }` | `GetQuestResponse` | `[x]` exposto |
| `get_quest_details` | RPC (invoke) | `{ id: string }` | `QuestDetailResponse` | `[x]` exposto |
| `create_quest` | RPC (invoke) | `CreateQuestCommand` | `CreateQuestResponse` | `[x]` exposto |
| `update_quest` | RPC (invoke) | `UpdateQuestCommand` | `GetQuestResponse` | `[x]` exposto |
| `update_quest_details` | RPC (invoke) | `UpdateQuestDetailsCommand` | `UpdateQuestDetailsResponse` | `[x]` exposto |
| `move_and_reorder_quest` | RPC (invoke) | `MoveReorderQuestCommand` | `MoveReorderQuestResponse` | `[x]` exposto |
| `quick_create_quest` | RPC (invoke) | `QuickCreateQuestCommand` | `QuickCreateQuestResponse` | `[x]` exposto |
| `resolve_quest_outcome` | RPC (invoke) | `ResolveQuestOutcomeCommand` | `ResolveQuestOutcomeResponse` | `[x]` exposto |
| `delete_quest` | RPC (invoke) | `DeleteQuestCommand` | `void` | `[x]` exposto |

#### Qualidade estatica (Passo 14/50)
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 23 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 1 teste passando

#### Dependencias instaladas (frontend, novas)
- Nenhuma nova dependencia (usa `@dnd-kit/*` ja instaladas no Passo 13)

#### Proximos passos (visao)
- Passo 15/50 — (futuro) Vinculacao profunda de NPCs/Lugares a missoes e vinculacao de consequencias ao mundo
- … (ate o Passo 50)

---

## Passo 15/50 — Aba "Fichas" (Character Sheets / `src/modules/campaign/spreadsheets/`) [x]

### Objetivo
Implementar a aba "Fichas" com CRUD de fichas de personagens (is_npc = false), estudio de retratos e tokens de batalha (TokenForgeModal), controle de XP/evolucao, anotacoes secretas do GM e integracao com o motor de sistemas de RPG (RuleSystem) para templates de ficha.

### Entregas

#### Backend (Rust)
- [x] `src-tauri/src/domain/character_sheet/mod.rs` — entidades `CharacterSheet`, `CharacterSheetSummary`, `CreateCharacterSheetInput`, `UpdateCharacterSheetInput`, `AppendEvolutionLogInput`, `UploadSheetPortraitInput`, `UploadSheetTokenInput`, `CropRect`, respostas (`CreateCharacterSheetResponse`, `GetCharacterSheetResponse`, `ListCharacterSheetsResponse`, `UpdateCharacterSheetResponse`, `AppendEvolutionLogResponse`, `UploadSheetPortraitResponse`, `UploadSheetTokenResponse`), `CharacterSheetError`, marcador DDD `CharacterSheetModule`
- [x] `src-tauri/src/domain/character_sheet/repository.rs` — trait `CharacterSheetRepository` com `create`, `find_by_id`, `list_by_campaign`, `list_player_sheets`, `list_all_by_campaign`, `update`, `delete`, `append_evolution_log`, `upload_portrait`, `upload_token`; saidas `EvolutionLogAppendResult`, `PortraitUploadResult`, `TokenUploadResult` e entrada `EvolutionLogEntry`
- [x] `src-tauri/src/infrastructure/database/character_sheet_repository.rs` — implementacao SQLx com insert/consulta/atualizacao/exclusao de `character_sheets`, anexacao atomica de XP (soma de deltas do `xp_log_json`), e upload de retrato/token via `ImageProcessorService` (perfis `Portrait` e `Token`, categorias `Portraits` e `Tokens`)
- [x] `src-tauri/src/application/character_sheet/mod.rs` + `dto.rs` + `use_cases.rs` — DTOs de comando/resposta serializados via serde para IPC e casos de uso: `ListCharacterSheetsUseCase`, `CreateCharacterSheetUseCase`, `GetCharacterSheetUseCase`, `UpdateCharacterSheetUseCase`, `AppendEvolutionLogUseCase`, `UploadSheetPortraitUseCase`, `UploadSheetTokenUseCase`, `DeleteCharacterSheetUseCase`; conversoes `From<Command> para <Input>` e `From<CharacterSheet> para <Summary/Dto>`
- [x] `src-tauri/src/presentation/commands.rs` — comandos IPC `list_character_sheets`, `get_character_sheet`, `create_character_sheet`, `update_character_sheet`, `append_evolution_log`, `upload_sheet_portrait`, `upload_sheet_token`, `delete_character_sheet`
- [x] `src-tauri/src/main.rs` — registro dos 8 comandos de ficha no `invoke_handler`
- [x] `src-tauri/src/app_state.rs` — `character_sheet_repo: SqliteCharacterSheetRepository` adicionado ao `AppState` (recebe `ImageProcessorService`)
- [x] `src-tauri/src/domain/mod.rs`, `application/mod.rs`, `infrastructure/database/mod.rs`, `presentation/mod.rs` — modulos registrados (ja existentes)

#### Frontend (React/TypeScript)
- [x] `src/modules/campaign/spreadsheets/types.ts` — tipos `CharacterSheet`, `CharacterSheetSummary`, `SheetKind`, `CropRect`, comandos/respostas de criacao, atualizacao, anexacao de XP, upload de retrato/token e exclusao, espelhando o backend Rust
- [x] `src/modules/campaign/spreadsheets/ipc.ts` — cliente IPC tipado (8 comandos): `listCharacterSheets`, `getCharacterSheet`, `createCharacterSheet`, `updateCharacterSheet`, `appendEvolutionLog`, `uploadSheetPortrait`, `uploadSheetToken`, `deleteCharacterSheet`
- [x] `src/modules/campaign/spreadsheets/store.ts` — Zustand `useCharacterSheetStore` com `sheets`, `activeSheet`, `isLoading`, `error` e acoes `fetchSheets`, `createSheet`, `updateSheet`, `deleteSheet`, `selectSheet`, `appendEvolutionLog`, `uploadPortrait`, `uploadToken`, `clear`
- [x] `src/modules/campaign/spreadsheets/components/` — `CharacterSheetPage`, `CharacterSheetGallery`, `CharacterSheetCard`, `CharacterSheetFormModal`, `TokenForgeModal`, `XpTracker`, `MasterNotesEditor` + `index.ts` (barrel)
- [x] `src/modules/campaign/spreadsheets/index.ts` — exports atualizados com tipos, comandos IPC e store de fichas
- [x] `src/modules/campaign/pages/sheets.tsx` — bridge para o Navigation Registry (`@modules/campaign/pages/sheets`)
- [x] `src/shared/components/layout/WorkspaceTabs.tsx` — aba `sheets` agora renderiza `CharacterSheetPage` (substituindo o placeholder `EmptyState`)
- [x] Integracao com `useActiveRuleSystem` para label do sistema de regras, validacao de payload (`validateSheetPayload`) e aplicacao de modelo default (`getDefaultSheetTemplate`) na aba "Ficha do Sistema"
- [x] Tela da ficha com sub-abas: Ficha do Sistema (dados JSON + retrato/token), Evolucao & XP (historico e lancamento de entradas), Anotacoes do Mestre (notas secretas GM)

#### Contratos de API / IPC expostos (atualizados)
| Comando | Direcao | Payload de entrada | Payload de saida | Status |
|---------|---------|--------------------|------------------|--------|
| `list_character_sheets` | RPC (invoke) | `{ campaign_id: string, is_npc?: boolean }` | `ListCharacterSheetsResponse { sheets: CharacterSheetSummary[] }` | `[x]` exposto |
| `get_character_sheet` | RPC (invoke) | `{ id: string }` | `GetCharacterSheetResponse { sheet: CharacterSheet }` | `[x]` exposto |
| `create_character_sheet` | RPC (invoke) | `CreateCharacterSheetCommand` | `CreateCharacterSheetResponse { sheet: CharacterSheet }` | `[x]` exposto |
| `update_character_sheet` | RPC (invoke) | `UpdateCharacterSheetCommand` | `UpdateCharacterSheetResponse { sheet: CharacterSheet }` | `[x]` exposto |
| `append_evolution_log` | RPC (invoke) | `AppendEvolutionLogCommand` | `AppendEvolutionLogResponse { sheet_id, xp_total, new_level }` | `[x]` exposto |
| `upload_sheet_portrait` | RPC (invoke) | `UploadSheetPortraitCommand` | `UploadSheetPortraitResponse { sheet_id, portrait_path, thumbnail_path }` | `[x]` exposto |
| `upload_sheet_token` | RPC (invoke) | `UploadSheetTokenCommand` | `UploadSheetTokenResponse { sheet_id, token_path, thumbnail_path }` | `[x]` exposto |
| `delete_character_sheet` | RPC (invoke) | `DeleteCharacterSheetCommand` | `void` | `[x]` exposto |

#### Qualidade estatica (Passo 15/50)
- [x] `cargo clippy -- -D warnings`: 0 alertas
- [x] `cargo test`: 23 testes passando
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 1 teste passando

#### Dependencias instaladas (backend/Rust, novas)
- Nenhuma nova dependencia (reutiliza `sqlx`, `serde_json`, `uuid`, `chrono`, `image`, `async-trait` ja instaladas)

#### Proximos passos (visao)
- Passo 16/50 — Template de ficha AD&D 2E e motor de regras clássicas
- … (ate o Passo 50)

---

## Passo 16/50 — Template de Ficha AD&D 2E e Motor de Regras Clássicas (`src/modules/campaign/sheets/systems/add2e/`) [x]

### Objetivo
Projetar e implementar o template completo, fiel às regras clássicas e altamente automatizado da ficha de Advanced Dungeons & Dragons 2E (`ADD_2E`) dentro de `src/modules/campaign/sheets/systems/add2e/`, acoplando-a ao container polimórfico da aba Fichas construído no Passo 15.

### Entregas

#### Backend (Rust)
- [x] Nenhuma alteração necessária — o comando IPC `update_character_sheet` ja suporta `system_data_json` para persistencia do template de ficha

#### Frontend (React/TypeScript)
- [x] `src/modules/campaign/sheets/systems/add2e/types.ts` — Tipos TypeScript para todos os dados da ficha AD&D 2E (atributos, combate, salvaguardas, armas, perícias, habilidades de ladino, magias, inventário, moedas, carga)
- [x] `src/modules/campaign/sheets/systems/add2e/add2eRulesEngine.ts` — Motor de regras puro, deterministico e 100% testado com todas as tabelas oficiais do PHB 2e: Forca (incl. Forca Excepcional 18/01-18/00), Destreza, Constituicao (diferenciando Guerreiro vs Nao-Guerreiro para bônus de PV/HD), Inteligencia, Sabedoria, Carisma; calculo de CA descendente, THAC0 efetivo, encumbrance e peso do inventario
- [x] `src/modules/campaign/sheets/systems/add2e/add2eRulesEngine.test.ts` — 37 testes unitarios Vitest cobrindo casos extremos (FOR 18/00 vs 18/51, CON 18 Guerreiro vs Mago, CA negativa, estados de carga)
- [x] `src/modules/campaign/sheets/systems/add2e/Add2eCharacterSheet.tsx` — Componente React completo com: cabeca identitaria (raca, classe, nivel, alinhamento, divindade, idade, altura, peso, idiomas), painel de atributos com ajustes calculados em tempo real, painel de combate (PV com controles rápidos, CA descendente com breakdown, THAC0, tabela de armas equipadas com Speed Factor), 5 jogadas de protecao com rolagem integrada, pericias armadas e nao-armadas, habilidades de ladino (condicional), expulsao de mortos-vivos (condicional), grimorio de magias com slots por circulo e descanso completo, inventario com carteira de moedas (PP/PO/PE/PS/PC) e indicador visual de encumbrance, anotacoes secretas do GM
- [x] `src/modules/campaign/sheets/systems/add2e/index.ts` — Barrel exports de tipos, funcoes do motor de regras e componente
- [x] `src/modules/campaign/spreadsheets/components/CharacterSheetPage.tsx` — Aba "Ficha do Sistema" agora renderiza `Add2eCharacterSheet` quando `system_type === 'ADD_2E'`, mantendo JSON bruto para outros sistemas
- [x] Autosave inteligente com debounce de 800ms sincronizado com `update_character_sheet` IPC, persistindo `system_data_json`
- [x] Integracao com `useActiveRuleSystem` para validacao de payload e aplicacao de modelo default

#### Contratos de API / IPC
- [x] Reutiliza `update_character_sheet` (já existente no Passo 15) para autosave do `system_data_json`

#### Qualidade estatica (Passo 16/50)
- [x] `cargo clippy -- -D warnings`: 0 alertas (sem alteracoes no backend)
- [x] `cargo test`: 23 testes passando (sem alteracoes no backend)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de producao concluido sem avisos
- [x] `npx vitest run`: 38 testes passando (1 existente + 37 novos)

#### Dependencias instaladas (backend/Rust, novas)
- Nenhuma nova dependencia

#### Dependencias instaladas (frontend, novas)
- Nenhuma nova dependencia

#### Proximos passos (visao)
- Passo 17/50 — (futuro) Templates de ficha para HUNTERS_HUNTED e AVATAR_LEGENDS
- … (ate o Passo 50)


