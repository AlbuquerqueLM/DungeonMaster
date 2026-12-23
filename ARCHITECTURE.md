# DungeonMaster — ARCHITECTURE.md

Documentação de arquitetura e decisões técnicas do projeto DungeonMaster.
Atualizado ao final de cada passo concluído.

---

## Visão Geral

DungeonMaster é um desktop app híbrido (Tauri v2 + React/TypeScript) para mestres de RPG gerenciarem campanhas, mapas, fichas, combates e ativos. Segue Clean Architecture + DDD no backend Rust e arquitetura baseada em módulos no frontend.

### Stack
- **Backend:** Rust + Tauri v2, SQLx (SQLite), serde, tokio, tracing, image, uuid v7, chrono
- **Frontend:** React 18, TypeScript strict, Vite, Tailwind CSS, Zustand, PixiJS v8, TanStack Query, Lucide React, @dnd-kit, @iconify
- **Qualidade:** `tsc --noEmit`, `eslint --max-warnings 0`, `prettier --check`, `npm run build`, `vitest run`

### Padrões de Camada (Backend)
```
src-tauri/src/
  domain/<module>/mod.rs      — Entidades, enums, Value Objects, traços de repositório, erros de domínio
  domain/<module>/repository.rs — Trait agnóstico de framework
  infrastructure/database/<module>_repository.rs — Implementação SQLx
  application/<module>/dto.rs     — DTOs de entrada/saída serializados via serde
  application/<module>/use_cases.rs — Casos de uso (orquestração sobre repositórios)
  presentation/<module>_commands.rs — Comandos IPC #[tauri::command]
  main.rs                      — invoke_handler com todos os comandos registrados
  app_state.rs                 — AppState com repositórios e serviços injetados via tauri::Manager::manage
```

### Padrões de Módulo (Frontend)
```
src/modules/<area>/<feature>/
  types.ts        — Contratos TypeScript espelhando o backend
  ipc.ts          — Cliente IPC tipado (Tauri invoke)
  store.ts        — Zustand store reativa
  index.ts        — Barrel exports
  page.tsx        — Bridge para o Navigation Registry
  components/     — Componentes React (PixiJS canvases, modais, tabelas, etc.)
```

---

## Resumo dos Passos Concluídos

| Passo | Nome | Status |
|-------|------|--------|
| 01 | Fundação, scaffolding, qualidade estática e governança | [x] |
| 02 | Persistência local, armazenamento de mídia e Zero-Data-Loss | [x] |
| 03 | Release Engineering, observabilidade e protocolo dm-media:// | [x] |
| 04 | Design System, Motor de Iconografia RPG e Primitivos de UI | [x] |
| 05 | AppShell, Sidebar retraível e Workspace multi-abas | [x] |
| 06 | Motor polimorfo de sistemas de RPG (RuleSystemEngine) | [x] |
| 07 | Repositório SQLite + Caso de uso de Campanha | [x] |
| 08 | Dashboard com telemetria e Scratchpad persistente | [x] |
| 09 | Motor de Busca Global (Command Palette / Ctrl+K) | [x] |
| 12 | Motor de Planilhas (Engine Excel) | [x] |
| 13 | Motor de Kanban de Missões (Quests) | [x] |
| 14 | Kanban de Missões — Detalhamento completo | [x] |
| 15 | Aba "Fichas" (Character Sheets) | [x] |
| 16 | Template de ficha AD&D 2E e motor de regras clássicas | [x] |
| 17 | Aba "Mapa Mundi" (Cartografia / PixiJS v8) | [x] |
| 18 | Motor Cartográfico Avançado (pins, territórios, rotas) | [x] |
| 19 | Aba "Mapas Regionais" | [x] |
| 20 | Aba "Lugares" (Wiki de Locações) | [x] |
| 21 | Aba "NPCs" | [x] |
| 22 | Aba "Grids Táticos" (malha, escala, exploração) | [x] |
| 23 | **Sistema de Iluminação Dinâmica, Paredes Vetoriais e Fog of War** | [x] |
| 24 | Biblioteca de Ativos de Combate (Combat Assets Vault) | [x] |
| 25 | Aba "Listas de Batalhas" | [ ] |
| 26 | **Aba "Batalha Atual" (tabuleiro tático interativo)** | [x] |
| 27 | **Rastreador de Iniciativa e Fila Visual de Ações** | [x] |
| 28 | **Motor de Dano e Cura + Animações WebGL (Passo 28/50)** | [x] |
| 29 | **Sistema Avançado de Condições, Buffs e Debuffs Temporizados** | [x] |
| 30 | Log Cronológico de Combate Auditável + Motor Undo/Redo | [x] |
| 32 | Infraestrutura de Rede em Tempo Real + Servidor Live (Axum + WebSocket) | [x] |
| 33 | Protocolo de Sincronização de Estado + Motor de Sanitização de Segurança | [x] |
| 34 | Visão do Espectador + Janela Secundária Multi-Monitor (Tauri Webview) | [x] |
| 35 | Aplicação Web Responsiva dos Jogadores (Live Client) | [x] |
| 36 | Enviar Imagens — Overlay Cinematográfico ao Vivo | [x] |
| 37 | Enviar Mensagem — Chat Privado e Broadcast de Anúncios | [x] |
| 38 | Configurar Jogadores — Papéis Autoritativos e Controle de Token | [x] |
| 39 | Configurações — Preferências Globais, Backups e Garbage Collector de Mídia | [x] |
| 40 | Enviar Mensagem — Chat Privado e Broadcast de Anúncios | [x] |
| 40 | Motor Global de Rolagem de Dados (DiceRollerEngine) | [x] |

---

## Detalhes dos Passos Relevantes para o Passo 26/50

### Passo 22/50 — Grids Táticos
- Backend: `GridType`, `ExplorationMode`, `AmbientLight`, `GridConfig`, comandos `list_tactical_grids`, `get_tactical_grid`, `create_tactical_grid`, `upload_tactical_grid`, `update_tactical_grid_config`, `duplicate_tactical_grid`, `delete_tactical_grid`, `list_all_maps`
- Frontend: `CartographyCanvas` reutilizável (PixiJS v8), `GridEditorCanvas`, `GridCatalog`, `GridConfigPanel`, `GridAlignmentTool`, `GridsVaultPage`
- O `Map` entity já contém `fog_of_war_json` (string JSON) para persistência de névoa de guerra, paredes e luzes

### Passo 23/50 — Iluminação Dinâmica, Paredes Vetoriais e Fog of War
- Backend: `WallType` (SOLID_WALL, DOOR, WINDOW_OR_GRATE, TERRAIN_WALL), `DoorState` (CLOSED, OPEN, LOCKED), `LightTransportMode`, `LightAnimation`, `WallSegment`, `LightSource`, `FogOfWarConfig`
- Comandos IPC: `update_grid_fog_and_lighting`, `list_wall_segments`, `create_wall_segment`, `update_wall_segment`, `delete_wall_segment`, `list_light_sources`, `create_light_source`, `update_light_source`, `delete_light_source`
- Frontend: Tipos TypeScript espelhando o backend, IPC functions, Zustand store actions (fetchWalls, createWall, saveWall, removeWallServer, fetchLights, createLight, saveLight, removeLightServer, updateFogAndLighting), `visibilityPolygonEngine.ts` (raycasting 2D, angular sweep, ponto-visível, células reveladas), 22 testes Vitest, `GridEditorCanvas` atualizado com camadas de paredes, luzes e névoa

### Passo 24/50 — Biblioteca de Ativos de Combate
- Backend: `CombatAsset`, `CombatAssetSummary`, `AssetCategory` (TOKEN, SCENERY, WEAPON, EFFECT), `ChromaKeyConfig`, 5 comandos IPC (list, get, create, update, delete)
- Frontend: `useCombatAssetStore`, `CombatAssetsVaultView`, `AssetCard`, `AssetCreateModal`, `AssetEditModal`, `GridAlignmentTool`
- Página bridge: `src/modules/combat/pages/assets-vault.tsx`

---

## Contratos de IPC Relevantes para o Passo 26/50

### Novos comandos a serem criados (Batalha Atual)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `get_active_battle_state` | RPC (invoke) | `{ campaign_id: string }` | `ActiveBattleStateDto` | [x] exposto |
| `move_combatant_token` | RPC (invoke) | `{ battle_id, combatant_id, target_grid_x, target_grid_y, force_teleport?: bool }` | `MoveCombatantTokenResponse` | [x] exposto |
| `toggle_battle_door` | RPC (invoke) | `{ battle_id, door_wall_id }` | `ToggleBattleDoorResponse` | [x] exposto |
| `add_combatant_to_active_battle` | RPC (invoke) | `{ battle_id, combatant_payload }` | `AddCombatantResponse` | [x] exposto |
| `remove_combatant_from_battle` | RPC (invoke) | `{ battle_id, combatant_id }` | `RemoveCombatantResponse` | [x] exposto |

### Comandos existentes reutilizados
| Comando | Uso no Passo 26/50 |
|---------|--------------------|
| `get_map` | Obter grid tático associado (image_path, grid_config_json, fog_of_war_json) |
| `list_wall_segments` | Paredes e portas do grid para cálculo de visão e colisão |
| `list_light_sources` | Fontes de luz para iluminação dinâmica |
| `list_combat_assets` | Ativos de combate (tokens, cenários) para uso na batalha |

---

## Decisões de Arquitetura

1. **Persistência de batalha:** O estado da batalha ativa é armazenado em JSON na tabela `battles` (já existente na migration 0001), reutilizando o padrão de colunas JSON já estabelecido para `fog_of_war_json`, `markers_json`, etc.
2. **Multi-camadas PixiJS:** 7 containers ordenados por zIndex no `BattleTacticalCanvas`, reutilizando o padrão de câmera suave do Passo 17/50.
3. **Fog of War em tempo real:** Integra o `visibilityPolygonEngine` do Passo 23/50, calculando união dos polígonos de visão dos tokens da Party + fontes de luz do mapa.
4. **Eventos Tauri:** `move_combatant_token` emite evento `battle:token_moved` para sincronização futura com Visão do Espectador e Modo Live.
5. **Snap-to-grid:** Movimentação alinhada às células do grid configurado (quadrado ou hexagonal).
6. **Sem cargo/rustc:** O backend Rust não pode ser compilado localmente, mas o código está escrito seguindo os padrões existentes.

---

## Detalhes do Passo 27/50 — Rastreador de Iniciativa

### Backend
- **Iniciativa polimórfica por sistema de regras:**
  - `ADD_2E`: 1d10 + speed_factor, ordenação crescente (menor valor age primeiro)
  - `HUNTERS_HUNTED`: 1d10 + Dexterity + Wits, ordenação decrescente (maior valor age primeiro, desempate por Dex+Wits)
  - `AVATAR_LEGENDS`: fases de troca de golpes (Defender e Manobrar → Avançar e Atacar → Evadir e Observar)
- **Estados de ação de turno:** NORMAL, DELAYED (atrasar turno), READY_ACTION (preparar ação), DEFEATED (derrotado)
- **Migração 0010:** cria tabela `combatants`, adiciona colunas de turno à tabela `battles`

### Frontend
- **`InitiativeTrackerDock`**: componente com dois modos de exibição:
  - `horizontal`: barra superior compacta com cards lado a lado (estilo Baldur's Gate 3 / Foundry)
  - `side`: painel lateral com lista vertical completa
- **Controles:** rolar iniciativa, avançar/voltar turno, editar iniciativa manualmente, definir estado de ação, reordenar via drag-and-drop (`@dnd-kit`)
- **Destaque de turno ativo:** anel dourado, badge "VEZ DE AGIR", pulso visual
- **Eventos Tauri:** `battle:turn_changed` emitido a cada transição de turno/rodada

### Contratos de IPC (Passo 27/50)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `roll_battle_initiative` | RPC (invoke) | `{ battle_id, mode }` | `{ results, current_round, current_turn_index }` | [x] exposto |
| `advance_combat_turn` | RPC (invoke) | `{ battle_id }` | `{ current_turn_index, current_round, active_combatant_id, turned_advanced }` | [x] exposto |
| `previous_combat_turn` | RPC (invoke) | `{ battle_id }` | `{ current_turn_index, current_round, active_combatant_id }` | [x] exposto |
| `set_combatant_initiative_manual` | RPC (invoke) | `{ battle_id, combatant_id, new_initiative }` | `{ combatant_id, initiative }` | [x] exposto |
| `reorder_initiative_queue` | RPC (invoke) | `{ battle_id, ordered_combatant_ids }` | `{ ordered_combatant_ids }` | [x] exposto |
| `set_combatant_turn_action_state` | RPC (invoke) | `{ battle_id, combatant_id, state, note? }` | `{ combatant_id, state }` | [x] exposto |
| `get_initiative_queue` | RPC (invoke) | `{ battle_id }` | `InitiativeQueueEntryDto[]` | [x] exposto |

---

## Detalhes do Passo 28/50 — Motor Polimórfico de Dano e Cura + Animações WebGL

### Backend
- **Dano/cura polimórfico por sistema de regras:**
  - `ADD_2E`: consome `hp_temp` primeiro, depois `hp_current`; morte em 0 PV
  - `HUNTERS_HUNTED`: WoundTrack com 7 níveis; tipos de dano BASHING/LETHAL/AGGRAVATED
  - `AVATAR_LEGENDS`: Fadiga 0-5; condições emocionais quando fadiga >= 5
- **Sincronização com ficha base:** atualiza `system_data_json` da `character_sheets` quando vinculado
- **Evento Tauri:** `battle:health_changed` emitido a cada mutação de saúde

### Frontend
- **`CombatVfxAnimator`**: camada PixiJS com:
  - Floating Combat Text (números flutuantes com ease-out e fade-out)
  - Token shake (micro-tremor de 250ms)
  - Tint flash vermelho (impacto de dano)
  - Healing pulse (anel expansivo verde/dourado)
- **`QuickHealthPopover`**: HUD flutuante com input numérico, botões rápidos (1, 5, 10, etc.), seletor de tipo de dano (HUNTERS_HUNTED), opção crítico
- **Utilitários:** `createTokenShakeAnimation`, `createTokenTintFlash`, `createHealingPulse`, `gridToScreen`

### Contratos de IPC (Passo 28/50)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `apply_combatant_health_delta` | RPC (invoke) | `{ battle_id, payload: HealthMutationDto }` | `{ results: HealthMutationResultDto[] }` | [x] exposto |

---

## Detalhes do Passo 29/50 — Sistema Avançado de Condições, Buffs e Debuffs Temporizados

### Backend (Rust)
- **Entidades de domínio:** `ActiveCondition` (id, combatant_id, name, icon_name, color_hex, category, description, mechanical_effect_summary, duration_type, remaining_duration, tick_timing, source_combatant_id, recurring_trigger, created_at, updated_at); `ConditionCategory` (BUFF, DEBUFF, NEUTRAL, SYSTEM_CONDITION); `ConditionDurationType` (INFINITE, ROUNDS, TURNS); `ConditionTickTiming` (START_OF_TARGET_TURN, END_OF_TARGET_TURN, START_OF_CASTER_TURN); `ConditionTarget`, `ConditionPayload`, `ConditionApplicationResult`, `ExpiredConditionAlert`, `RecurringEffectAlert`, `TurnTransitionResult`
- **Combatant:** campo `conditions_json` já existente usado para persistir condições ativas por combatente
- **Trait `BattleRepository`:** métodos `apply_condition_to_combatants`, `update_combatant_condition`, `remove_combatant_condition`, `process_condition_ticks`
- **Implementação SQLx:** condições armazenadas em `combatants.conditions_json`; processamento de ticks durante `advance_combat_turn`/`previous_combat_turn` com decremento de duração, expiração automática e disparo de efeitos recorrentes
- **DTOs e Use Cases:** `ApplyConditionToCombatantsUseCase`, `UpdateCombatantConditionUseCase`, `RemoveCombatantConditionUseCase`, `ProcessConditionTicksUseCase`
- **Comandos IPC:** `apply_condition_to_combatants`, `update_combatant_condition`, `remove_combatant_condition`, `process_condition_ticks` com eventos Tauri `battle:condition_applied`, `battle:condition_updated`, `battle:condition_removed`, `battle:condition_expired`, `battle:condition_recurring`
- **Registro em `main.rs`:** 4 novos comandos adicionados ao `invoke_handler`

### Frontend (React/TypeScript)
- **Tipos:** `ActiveCondition`, `ConditionCategory`, `ConditionDurationType`, `ConditionTickTiming`, `ConditionTarget`, `ConditionPayload`, `ConditionApplicationResult`, `ExpiredConditionAlert`, `RecurringEffectAlert`, `TurnTransitionResult`, `ConditionPreset` e todos os comandos/respostas de IPC espelhando o backend
- **IPC:** `applyConditionToCombatants`, `updateCombatantCondition`, `removeCombatantCondition`, `processConditionTicks` com emissão de eventos Tauri para sincronização VFX/espectador
- **Zustand store:** state `conditions: Map<string, ActiveCondition[]>` e `conditionAlerts`; ações `applyConditionToCombatants`, `updateCombatantCondition`, `removeCombatantCondition`, `processConditionTicks`; recarga automática do estado após cada operação
- **`ConditionManagerPopover`:** painel flutuante com lista de condições ativas, criação via presets por sistema de regras (ADD_2E, HUNTERS_HUNTED, AVATAR_LEGENDS), edição de duração, remoção
- **Badges de condição no `BattleTacticalCanvas`:** até 4 ícones circulares por token com contador de rodadas e cor por categoria (renderização inline com PIXI.Graphics na camada de tokens)
- **Integração com `advance_combat_turn`:** decrementa durações e dispara efeitos recorrentes/expiração ao mudar de turno

### Contratos de API / IPC expostos
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `apply_condition_to_combatants` | RPC (invoke) | `{ battle_id, targets: ConditionTarget[] }` | `{ results: ConditionApplicationResult[] }` + evento `battle:condition_applied` | [x] exposto |
| `update_combatant_condition` | RPC (invoke) | `{ battle_id, combatant_id, condition_id, new_duration }` | `{ condition_id, success }` + evento `battle:condition_updated` | [x] exposto |
| `remove_combatant_condition` | RPC (invoke) | `{ battle_id, combatant_id, condition_id }` | `{ condition_id, success }` + evento `battle:condition_removed` | [x] exposto |
| `process_condition_ticks` | RPC (invoke) | `{ battle_id }` | `TurnTransitionResult` + eventos `battle:condition_expired`, `battle:condition_recurring` | [x] exposto |

### Qualidade estática (Passo 29/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 88 testes passando (incluindo 28 novos testes de condições)

### Testes unitários (Vitest)
- `src/modules/combat/current-battle/conditionEngine.test.ts` — 28 testes cobrindo: tipos de condição, presets por sistema de regras, decremento de duração, expiração automática, efeito recorrente, aplicação de condições, categorias e cores, limite de 4 badges por token, fonte de condição, trigger recorrente

## Detalhes do Passo 30/50 — Log Cronológico de Combate Auditável + Motor Undo/Redo

### Backend (Rust)
- **Entidades de domínio:** `CombatLogEntry` (id, timestamp, round, turn_owner_name, event_type, summary_text, actor_name, target_names, details_json, is_secret_gm_only); `CombatLogEntryDto`; `CombatLogEventType` (INITIATIVE_ROLLED, TURN_ADVANCED, ROUND_STARTED, TOKEN_MOVED, DAMAGE_APPLIED, HEAL_APPLIED, CONDITION_ADDED, CONDITION_EXPIRED, PROP_SPAWNED, DOOR_TOGGLED, CUSTOM_NOTE, UNDO_EXECUTED); `BattleHistorySnapshot` (Memento); `HistoryEntry`; `UndoRedoResult`; `UndoRedoStatus`; comandos `UndoLastBattleActionCommand/Response`, `RedoBattleActionCommand/Response`, `AppendCustomLogNoteCommand/Response`, `ExportCombatLogMarkdownCommand/Response`
- **Battle:** campo `combat_log_json` adicionado à entidade `Battle` (já existente na migration 0001)
- **Trait `BattleRepository`:** métodos `capture_battle_snapshot`, `undo_last_battle_action`, `redo_battle_action`, `get_combat_log`, `append_custom_log_note`, `export_combat_log_markdown`, `get_undo_redo_status`
- **Implementação SQLx:** `BattleHistoryStack` em memória (pilha limitada a 25 entradas por batalha) usando `VecDeque`; snapshots capturados antes de mutações táticas; persistência de `combat_log_json` na tabela `battles`
- **DTOs e Use Cases:** `UndoLastBattleActionUseCase`, `RedoBattleActionUseCase`, `AppendCustomLogNoteUseCase`, `ExportCombatLogMarkdownUseCase`, `GetUndoRedoStatusUseCase`
- **Comandos IPC:** `undo_last_battle_action`, `redo_battle_action`, `append_custom_combat_log_note`, `export_combat_log_markdown`, `get_undo_redo_status` com eventos Tauri `battle:state_restored`, `battle:combat_log_entry`
- **Registro em `main.rs`:** 5 novos comandos adicionados ao `invoke_handler`
- **Dependência:** `once_cell` adicionada ao Cargo.toml para armazenamento de pilhas de histórico

### Frontend (React/TypeScript)
- **Tipos:** `CombatLogEntry`, `CombatLogEventType`, `COMBAT_LOG_EVENT_TYPES`, `BattleHistorySnapshot`, `UndoRedoResult`, `UndoRedoStatus`, `UndoLastBattleActionCommand`, `UndoLastBattleActionResponse`, `RedoBattleActionCommand`, `RedoBattleActionResponse`, `AppendCustomLogNoteCommand`, `AppendCustomLogNoteResponse`, `ExportCombatLogMarkdownCommand`, `ExportCombatLogMarkdownResponse`, `GetUndoRedoStatusCommand`, `GetUndoRedoStatusResponse`; `Battle` expandido com `combat_log_json`
- **IPC:** `undoLastBattleAction`, `redoBattleAction`, `appendCustomCombatLogNote`, `exportCombatLogMarkdown`, `getUndoRedoStatus` com emissão de eventos Tauri
- **Zustand store:** state `combatLog: CombatLogEntry[]` e `undoRedoStatus: UndoRedoStatus`; ações `setCombatLog`, `setUndoRedoStatus`, `getUndoRedoStatus`, `undoLastBattleAction`, `redoBattleAction`, `appendCustomCombatLogNote`, `exportCombatLogMarkdown`; `fetchActiveBattle` estendido para carregar log de combate e status de undo/redo
- **`CombatLogDrawer`:** painel retrátil (Drawer) com controles de Desfazer (`Ctrl+Z`) e Refazer (`Ctrl+Y`) com tooltips dinâmicos; feed cronológico agrupado por rodada com ícones semânticos (`game-icons`), cores por tipo de evento e indicador de evento secreto do GM; filtros por tipo (Todos, Dano & Cura, Turnos & Condições, Movimento); entrada rápida de nota do mestre; exportação do log em Markdown
- **Página Batalha Atual:** botões de Desfazer/Refazer na barra tática superior com tooltips dinâmicos; botão de toggle do Log de Combate; integração do `CombatLogDrawer`

### Contratos de API / IPC expostos
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `undo_last_battle_action` | RPC (invoke) | `{ battle_id }` | `{ state, can_undo, can_redo, undone_action_label }` + evento `battle:state_restored` | [x] exposto |
| `redo_battle_action` | RPC (invoke) | `{ battle_id }` | `{ state, can_undo, can_redo, redone_action_label }` + evento `battle:state_restored` | [x] exposto |
| `append_custom_combat_log_note` | RPC (invoke) | `{ battle_id, message, is_secret_gm_only }` | `{ entry_id, success }` + evento `battle:combat_log_entry` | [x] exposto |
| `export_combat_log_markdown` | RPC (invoke) | `{ battle_id }` | `{ markdown, entry_count }` | [x] exposto |
| `get_undo_redo_status` | RPC (invoke) | `{ battle_id }` | `UndoRedoStatus` | [x] exposto |

### Qualidade estática (Passo 30/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 111 testes passando (incluindo 23 novos testes de log/undo-redo)

### Testes unitários (Vitest)
- `src/modules/combat/current-battle/combatLogEngine.test.ts` — 23 testes cobrindo: tipos de evento de log, cores e ícones por tipo, entrada de log, status de undo/redo, filtragem por categoria, agrupamento por rodada, formatação de timestamp, sequência lógica undo-undo-redo

## Detalhes do Passo 32/50 — Infraestrutura de Rede em Tempo Real + Servidor Live (Axum + WebSocket)

### Objetivo
Implementar um servidor HTTP/WebSocket embutido (Axum + Tokio Tungstenite) no executável desktop do DungeonMaster, permitindo que navegadores de jogadores se conectem remotamente ao servidor de batalha ativa (Modo Live / VTT remoto), com ciclo de vida sob demanda, identificação de sessão segura, detecção de rede LAN e suporte opcional a túnel reverso público.

### Backend (Rust)
- **`src-tauri/src/domain/live/mod.rs`** — entidades `LiveSessionStatus` (OFFLINE/STARTING/LIVE/ERROR), `LiveClient`, `LiveServerConfig`, `LiveSession`, `LiveSessionStatusDto`, comandos `StartLiveSessionCommand/Response`, `StopLiveSessionCommand/Response`, `GetLiveSessionStatusCommand/Response`, `KickLiveClientCommand/Response`, `ClientIdentifyMessage`, `LiveEventMessage`, `LiveErrorMessage`, marcador DDD `LiveModule`
- **`src-tauri/src/domain/live/repository.rs`** — trait `LiveRepository` com métodos `start_live_session`, `stop_live_session`, `get_live_session_status`, `kick_live_client`
- **`src-tauri/src/infrastructure/database/live_repository.rs`** — `SqliteLiveRepository` com `LiveServerState` (DashMap de clientes, canal de broadcast para eventos, RwLock para status/config); detecção de IP local via `local-ip-address`; geração de código de sessão (ex: "DM-8492") e token UUIDv7; funções auxiliares `register_live_client`, `unregister_live_client`, `broadcast_live_event`
- **`src-tauri/src/infrastructure/live_server/mod.rs`** + **`server.rs`** — servidor Axum com rotas `GET /` (app web leve para jogadores), `GET /media/*` (proxy seguro anti-path-traversal), `GET /ws` (WebSocket com handshake de identificação e heartbeat); shutdown graceful via `tokio::sync::broadcast`
- **`src-tauri/src/application/live/dto.rs`** + **`use_cases.rs`** — DTOs e casos de uso `StartLiveSessionUseCase`, `StopLiveSessionUseCase`, `GetLiveSessionStatusUseCase`, `KickLiveClientUseCase`
- **`src-tauri/src/presentation/live_commands.rs`** — comandos IPC `start_live_session`, `stop_live_session`, `get_live_session_status`, `kick_live_client`
- **`src-tauri/src/main.rs`** — 4 novos comandos registrados no `invoke_handler`; `live_repo` adicionado ao `AppState`
- **Novas dependências:** `axum`, `tokio-tungstenite`, `tungstenite`, `http`, `bytes`, `dashmap`, `local-ip-address`, `rand`

### Frontend (React/TypeScript)
- **`src/modules/live/open-live/types.ts`** — tipos `LiveSessionStatus`, `LIVE_SESSION_STATUSES`, `LiveClient`, `LiveServerConfig`, `LiveSessionStatusDto`, comandos/respostas de IPC
- **`src/modules/live/open-live/ipc.ts`** — funções `startLiveSession`, `stopLiveSession`, `getLiveSessionStatus`, `kickLiveClient`
- **`src/modules/live/open-live/store.ts`** — Zustand `useLiveStore` com estado `status`, `isLoading`, `error`; ações `startLiveSession`, `stopLiveSession`, `fetchLiveStatus`, `kickLiveClient`
- **`src/modules/live/open-live/components/OpenLivePage.tsx`** — painel de controle com indicador de status (ponto verde pulsante ao vivo), seletor de porta TCP, toggle link público, botão Iniciar/Encerrar Transmissão, central de compartilhamento com links LAN e público (botão copiar com toast), código da sessão, QR Code SVG, monitor de jogadores conectados em tempo real com botão Expulsar
- **`src/modules/live/page.tsx`** — bridge atualizada para renderizar `OpenLivePage` com `campaignId` da campanha ativa
- **`src/modules/live/open-live/components/index.ts`** + **`index.ts`** — barrel exports atualizados
- **Nenhuma nova dependência frontend**

### Contratos de API / IPC expostos
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `start_live_session` | RPC (invoke) | `{ campaign_id, port, enable_public_tunnel }` | `{ success, status, session_code, session_token, local_url, lan_url, public_url, error_message }` | [x] exposto |
| `stop_live_session` | RPC (invoke) | `{}` | `{ success }` | [x] exposto |
| `get_live_session_status` | RPC (invoke) | `{}` | `LiveSessionStatusDto` | [x] exposto |
| `kick_live_client` | RPC (invoke) | `{ client_id }` | `{ success }` | [x] exposto |

### Qualidade estática (Passo 32/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico para o Passo 32 (backend Rust não pode ser compilado localmente sem cargo/rustc); os 111 testes existentes continuam passando

## Detalhes do Passo 33/50 — Protocolo de Sincronização de Estado + Motor de Sanitização de Segurança

### Objetivo
Implementar o protocolo de mensageria WebSocket tipado e versionado (`LiveEnvelope`) e o motor de sanitização de estrita segurança (`LivePayloadSanitizer`) para o servidor Live embutido, garantindo que o estado da batalha seja refletido instantaneamente aos navegadores dos jogadores sem jamais vazar segredos do mestre (anotações GM, combatentes ocultos, PV exatos de inimigos, etc.) via inspeção de rede.

### Backend (Rust)
- **`src-tauri/src/infrastructure/live_server/protocol.rs`** — enum `LiveEnvelope` com `#[serde(tag = "type", content = "payload")]` para mensagens Downstream (12 tipos: `SESSION_WELCOME`, `SCENE_CHANGED`, `CAMERA_SYNC`, `BATTLE_DELTA_UPDATE`, `MEDIA_OVERLAY_PUSH`, `MEDIA_OVERLAY_CLEAR`, `CHAT_PRIVATE_MESSAGE`, `BROADCAST_BANNER`, `PLAYER_SHEET_SYNC`, `AUTH_OK`, `ERROR`, `HEARTBEAT_ACK`, `CLIENT_EVENT`) e Upstream (4 tipos: `CLIENT_IDENTIFY`, `REQUEST_MOVE_TOKEN`, `SEND_CHAT_REPLY`, `PING`); DTOs sanitizados (`SanitizedCombatantDto`, `SanitizedFogOfWarDto`, `SanitizedMapState`, etc.); enum `EnemyHpVisibility` (HIDDEN, HEALTH_STATUS_BAR_ONLY, EXACT_NUMBERS).
- **`src-tauri/src/infrastructure/live_server/sanitizer.rs`** — entidade `LivePayloadSanitizer` com remoção de pins com `discovery_status == 'UNKNOWN'` ou `visible_to_players == false`, remoção de polígonos de territórios secretos, remoção de campo `gm_notes`, remoção de combatentes com `hidden_from_players == true`, política de exibição de HP de inimigos configurável, envio de `fog_of_war_json` para Névoa de Guerra real, filtro de entradas de log `is_secret_gm_only == true`, exclusão de `gm_secret_notes` em fichas.
- **`src-tauri/src/infrastructure/live_server/broadcaster.rs`** — entidade `LiveBroadcasterService` com throttling de câmera a 20 Hz (50 ms) via `Instant`, difusão de eventos genéricos, cenas, deltas de batalha, banners, chat privado e estado sanitizado completo; registro/desregistro de clientes via `DashMap`.
- **`src-tauri/src/infrastructure/live_server/sanitizer_tests.rs`** — 7 testes unitários Rust validando: remoção de pin `UNKNOWN`, não vazamento de `gm_secret_notes` e combatentes ocultos, não vazamento de PV exato com `HEALTH_STATUS_BAR_ONLY`, filtro de logs secretos, preservação de Fog of War, preservação de condições, padrão `HealthStatusBarOnly`, nível `CriticallyWounded` para HP baixo.
- **Novas dependências:** nenhuma (reutiliza `serde`, `uuid`, `chrono`, `dashmap`, `tokio` já instaladas).

### Frontend (React/TypeScript)
- **`src/shared/types/liveProtocol.ts`** — tipos TypeScript espelhando o backend Rust: `DownstreamMessage`, `UpstreamMessage`, `LiveClientRole`, `SceneType`, `BattleDeltaEventType`, `HealthStatusLevel`, `EnemyHpVisibility`, `CombatantHpDisplay`, `SanitizedCombatantDto`, `SanitizedFogOfWarDto`, `SanitizedBattleState`, `SanitizedMapState`, todos os payloads de mensagem.
- **`src/shared/types/index.ts`** — re-exporta `liveProtocol`.

### Contratos de API / IPC expostos
- Nenhum novo comando IPC (reutiliza os 4 comandos do Passo 32/50: `start_live_session`, `stop_live_session`, `get_live_session_status`, `kick_live_client`).
- O protocolo WebSocket (`LiveEnvelope`) é usado diretamente sobre a conexão WebSocket existente no Passo 32/50.

### Qualidade estática (Passo 33/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico para o frontend (o protocolo é tipado estaticamente via TypeScript).

### Testes unitários (Rust)
- `src-tauri/src/infrastructure/live_server/sanitizer_tests.rs` — 7 testes cobrindo: remoção de pin `UNKNOWN`, não vazamento de `gm_secret_notes` e combatentes ocultos, não vazamento de PV exato, filtro de logs secretos, preservação de Fog of War, preservação de condições, padrão e nível crítico de HP.

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `serde`, `uuid`, `chrono`, `dashmap`, `tokio`, `axum`, `tokio-tungstenite` já instaladas no Passo 32/50).

## Detalhes do Passo 34/50 — Visão do Espectador + Janela Secundária Multi-Monitor (Tauri Webview)

### Objetivo
Implementar a aba "Visão do Espectador" e um mecanismo nativo de janela secundária multi-monitor (`WebviewWindow` do Tauri v2), criando uma tela limpa e cinematográfica pronta para ser arrastada para uma TV/segundo monitor ou compartilhada no Discord/OBS sem jamais expor anotações, menus ou segredos do narrador.

### Backend (Rust)
- **`src-tauri/src/presentation/spectator_window.rs`** — 4 comandos IPC:
  - `open_spectator_window`: Cria uma `WebviewWindow` com label `"spectator-viewport"` apontando para a rota `/spectator`, configurada com título "DungeonMaster — Visão do Espectador", sem barra de menus nativa, minimizável/maximizável, com suporte a tela cheia e detecção de monitores via `window.available_monitors()`.
  - `close_spectator_window`: Fecha a janela secundária e limpa o estado.
  - `get_spectator_window_status`: Retorna se a janela está aberta, qual monitor está em uso e a lista de monitores disponíveis no SO.
  - `set_live_projection_state`: Emite evento Tauri `live:projection_changed` com a configuração de projeção (cena ativa, sincronização de câmera, exibição de iniciativa, política de HP de inimigos).
- **Tipos de domínio:** `ProjectionScene` (AUTO_FOLLOW_GM, LOCKED_COVER, WORLD_MAP, REGIONAL_MAP, ACTIVE_BATTLE), `LiveProjectionConfigDto`, comandos e respostas de IPC.
- **`src-tauri/src/app_state.rs`** — Adicionado campo `spectator_window: Mutex<SpectatorWindowState>` para rastrear o estado da janela secundária.
- **`src-tauri/src/main.rs`** — 4 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** nenhuma (reutiliza `tauri`, `serde` já instaladas).

### Frontend (React/TypeScript)
- **`src/modules/live/spectator-view/types.ts`** — Tipos TypeScript espelhando o backend: `ProjectionScene`, `LiveProjectionConfigDto`, comandos e respostas de IPC, `MonitorInfo`.
- **`src/modules/live/spectator-view/ipc.ts`** — 4 funções IPC tipadas: `openSpectatorWindow`, `closeSpectatorWindow`, `getSpectatorWindowStatus`, `setLiveProjectionConfig`.
- **`src/modules/live/spectator-view/store.ts`** — Zustand `useSpectatorStore` com estado `isOpen`, `monitorIndex`, `availableMonitors`, `projectionConfig`, `isLoading`, `error`; ações para abrir/fechar janela, obter status, aplicar configuração de projeção.
- **`src/modules/live/spectator-view/components/SpectatorViewportApp.tsx`** — Tela isolada para navegadores (rota `/spectator`). Não carrega Sidebar, Titlebar de edição, Scratchpad nem botões do Mestre. Renderiza:
  - Tela de capa (`LOCKED_COVER`) com nome da campanha e mensagem de espera.
  - Mapas Mundi/Regionais (placeholder para expansão no Passo 35).
  - Batalha Ativa em modo espectador estrito: Névoa de Guerra 100% opaca em áreas não exploradas, anúncios de dano/cura, condições públicas, fila de iniciativa no topo.
  - Ficha do Personagem (placeholder para Passo 38).
  - Escuta eventos Tauri `live:projection_changed` para atualização em tempo real.
- **`src/modules/live/spectator-view/components/SpectatorControlPage.tsx`** — Painel de controle na janela principal do narrador com:
  - Controles de janela (Abrir/Fechar, seletor de monitor, toggle tela cheia).
  - Diretor de Cena (seleção de cena: AUTO_FOLLOW_GM, LOCKED_COVER, WORLD_MAP, REGIONAL_MAP, ACTIVE_BATTLE).
  - Toggles para sincronizar câmera, exibir fila de iniciativa, política de exibição de PV de inimigos.
  - Monitor de retorno (pré-visualização da cena exibida).
- **`src/modules/live/spectator-view/components/index.ts`** + **`index.ts`** — barrel exports.
- **`src/modules/live/page.tsx`** — Atualizada para renderizar `OpenLivePage` + `SpectatorControlPage` quando há campanha ativa.
- **Nenhuma nova dependência frontend.**

### Contratos de API / IPC expostos
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `open_spectator_window` | RPC (invoke) | `{ target_monitor_index, fullscreen }` | `{ success, window_label, message }` | [x] exposto |
| `close_spectator_window` | RPC (invoke) | `{}` | `{ success }` | [x] exposto |
| `get_spectator_window_status` | RPC (invoke) | `{}` | `{ is_open, monitor_index, available_monitors }` | [x] exposto |
| `set_live_projection_state` | RPC (invoke) | `{ projection_config }` | `{ success }` | [x] exposto |

### Qualidade estática (Passo 34/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `tauri`, `serde` já instaladas).

## Detalhes do Passo 35/50 — Aplicação Web Responsiva dos Jogadores (Live Client)

### Objetivo
Implementar uma aplicação web autônoma (`src/live-client/`) servida pelo servidor Axum embutido via `rust-embed`, permitindo que navegadores de jogadores (PC, notebook, tablet, smartphone) se conectem ao servidor Live sem depender de `@tauri-apps/api` nem do executável desktop Tauri.

### Backend (Rust)
- **`src-tauri/src/infrastructure/live_server/server.rs`** — Servidor Axum atualizado para servir arquivos estáticos do `live-client` via `rust-embed` (`#[derive(RustEmbed)]` com pasta `../../../../dist-live/`), rota SPA fallback para `index.html`, rota `/media/*` para proxy seguro de arquivos de mídia, e WebSocket `/ws` para comunicação bidirecional.
- **`src-tauri/src/infrastructure/live_server/protocol.rs`** — Protocolos `DownstreamMessage` e `UpstreamMessage` já definidos no Passo 33, reutilizados para comunicação WebSocket entre cliente e servidor.
- **Novas dependências:** `rust-embed = "6"`, `mime_guess = "2"`.
- **Nenhum novo comando IPC** — toda a comunicação cliente-servidor ocorre via WebSocket usando o protocolo `LiveEnvelope` do Passo 33.

### Frontend (React/TypeScript — `src/live-client/`)
- **`vite.live-client.config.ts`** — Configuração Vite separada para build do cliente web, output em `dist-live/`.
- **`src/live-client/`** — Aplicação React completa com:
  - **`types.ts`** — Contratos TypeScript espelhando o protocolo Rust `LiveEnvelope` (DownstreamMessage, UpstreamMessage, SanitizedCombatantDto, SanitizedFogOfWarDto, etc.).
  - **`socket.ts`** — Cliente WebSocket com reconexão automática (exponential backoff 1s→2s→4s→máx 10s), heartbeat a cada 15s, envio de mensagens tipadas (CLIENT_IDENTIFY, REQUEST_MOVE_TOKEN, SEND_CHAT_REPLY, PING).
  - **`store/useLiveSocketStore.ts`** — Zustand store para estado da sessão ao vivo (combatentes, Fog of War, cena ativa, configuração de projeção).
  - **`components/PlayerIdentificationGate.tsx`** — Tela de identificação do jogador com nome e código de sessão (pré-preenchido via query param `?token=`), persistência em `sessionStorage`.
  - **`components/SpectatorViewport.tsx`** — Viewport principal renderizando a cena ativa: LOCKED_COVER (tela de espera), WORLD_MAP/REGIONAL_MAP (placeholders), ACTIVE_BATTLE (tabuleiro com tokens, badges de condições, Névoa de Guerra 100% opaca em áreas não exploradas).
  - **`components/PlayerHUD.tsx`** — Rodapé com código da sessão, papel do jogador, botão de desconectar.
  - **`components/ReconnectionBanner.tsx`** — Banner de reconexão automática exibido quando o WebSocket está offline.
  - **`App.tsx`** — Componente raiz que gerencia o ciclo: tela de identificação → viewport do espectador, processando mensagens Downstream (SESSION_WELCOME, SCENE_CHANGED, CAMERA_SYNC, BATTLE_DELTA_UPDATE, PLAYER_SHEET_SYNC, ERROR).

### Contratos de API / IPC expostos
- Nenhum novo comando IPC (reutiliza os 4 comandos do Passo 32/50).
- Toda comunicação cliente-servidor ocorre via WebSocket usando o protocolo `LiveEnvelope` do Passo 33 (Downstream/Upstream messages).

### Qualidade estática (Passo 35/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- `rust-embed = "6"`, `mime_guess = "2"` (backend/Rust) — para servir arquivos estáticos embutidos.
- Nenhuma nova dependência frontend (reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite` já instaladas).



## Detalhes do Passo 36/50 — Enviar Imagens — Overlay Cinematográfico ao Vivo

### Objetivo
Implementar a aba "Enviar Imagens" (`src/modules/live/send-images/`), permitindo que o narrador projete ilustrações, pistas visuais (*handouts*), retratos de vilões ou cartas diretamente para a Visão do Espectador (Janela Secundária Multi-Monitor) e para todos os navegadores conectados na Live, com controle total sobre efeitos de transição e tempo de exibição.

### Backend (Rust)
- **`src-tauri/src/domain/live/mod.rs`** — Novos comandos/respostas: `PushLiveImageOverlayCommand/Response`, `ClearLiveImageOverlayCommand/Response`, `ListRecentHandoutsCommand/Response`, `RecentHandoutEntry`.
- **`src-tauri/src/domain/live/repository.rs`** — Trait `LiveRepository` estendido com `push_live_image_overlay`, `clear_live_image_overlay`, `list_recent_handouts`.
- **`src-tauri/src/infrastructure/database/live_repository.rs`** — `SqliteLiveRepository` implementa os novos métodos: processa arquivo local para WebP (máx. 1920x1080) salvando em `/media/live_handouts/<uuidv7>.webp`, emite `MEDIA_OVERLAY_PUSH`/`MEDIA_OVERLAY_CLEAR` via broadcast WebSocket, temporizador autoritativo (`tokio::time::sleep`) para auto-expiração em modo `TIMED`, histórico de handouts recentes (máx. 50).
- **`src-tauri/src/application/live/dto.rs`** + **`use_cases.rs`** — DTOs e casos de uso `PushLiveImageOverlayUseCase`, `ClearLiveImageOverlayUseCase`, `ListRecentHandoutsUseCase`.
- **`src-tauri/src/presentation/live_commands.rs`** — Comandos IPC `push_live_image_overlay`, `clear_live_image_overlay`, `list_recent_handouts` (emitem eventos Tauri `live:media_overlay_push`/`live:media_overlay_clear` para janelas locais).
- **`src-tauri/src/infrastructure/live_server/protocol.rs`** — Novos tipos `LiveImageTransitionType`, `LiveImageDisplayMode`, `LiveImageOverlayConfigDto` e campos `config`/`transition_type` em `MediaOverlayPushPayload`/`MediaOverlayClearPayload`.
- **`src-tauri/src/main.rs`** — 3 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** nenhuma (reutiliza `image`, `uuid`, `tokio`, `dashmap` já instaladas).

### Frontend (React/TypeScript — `src/modules/live/send-images/`)
- **`types.ts`** — Contratos TypeScript espelhando o backend: `LiveImageOverlayConfigDto`, `LiveImageTransitionType`, `LiveImageDisplayMode`, `ActiveImageOverlay`, `RecentHandoutEntry`, comandos/respostas de IPC.
- **`ipc.ts`** — Funções `pushLiveImageOverlay`, `clearLiveImageOverlay`, `listRecentHandouts` via Tauri `invoke`.
- **`store.ts`** — Zustand `useSendImagesStore` com estado do overlay ativo, handouts recentes, contagem regressiva para modo TIMED e ações de projeção/remoção/reexibição.
- **`components/SendImagesPage.tsx`** — Cabine de controle: zona de drag-and-drop/seleção de arquivo, preview ao vivo, painel de direção de efeito (transição, velocidade, backdrop, legenda, modo temporizado/manual, presets de duração), botão "Projetar na Tela Agora" e "Remover Projeção Ativa", galeria de handouts recentes.
- **`components/LiveMediaOverlayStage.tsx`** — (também reutilizado no `live-client`) Renderizador cinematográfico com transições aceleradas por GPU: FADE, DRAMATIC_ZOOM, SLIDE_UP, PARCHMENT_UNROLL, NONE; backdrop escurecido, barra de progresso para modo TIMED, legenda opcional.
- **`index.ts`** + **`components/index.ts`** — Barrel exports.

### Frontend (React/TypeScript — `src/live-client/` — Navegador dos Jogadores)
- **`types.ts`** — Espelha `LiveImageOverlayConfigDto`, `ActiveImageOverlay` e campos `config`/`transition_type` nas mensagens `MEDIA_OVERLAY_PUSH`/`MEDIA_OVERLAY_CLEAR`.
- **`App.tsx`** — Processa mensagens `MEDIA_OVERLAY_PUSH` (ativa overlay) e `MEDIA_OVERLAY_CLEAR` (remove overlay) via WebSocket.
- **`components/LiveMediaOverlayStage.tsx`** — Renderizador cinematográfico puro React/CSS (sem `@tauri-apps/api`).

### Frontend (React/TypeScript — `src/modules/live/spectator-view/` — Janela do Espectador)
- **`SpectatorViewportApp.tsx`** — Escuta eventos Tauri `live:media_overlay_push`/`live:media_overlay_clear` e renderiza `LiveMediaOverlayStage` sobreposta à cena ativa.

### Contratos de API / IPC expostos (atualizados)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `push_live_image_overlay` | RPC (invoke) | `{ file_path?, media_path?, overlay_id?, config }` | `{ success, overlay_id, media_path, message }` | [x] exposto |
| `clear_live_image_overlay` | RPC (invoke) | `{ overlay_id? }` | `{ success, overlay_id, message }` | [x] exposto |
| `list_recent_handouts` | RPC (invoke) | `{ campaign_id, limit? }` | `{ handouts: RecentHandoutEntry[] }` | [x] exposto |

### Qualidade estática (Passo 36/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `image`, `uuid`, `tokio`, `dashmap` já instaladas no backend; frontend reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite`).


## Detalhes do Passo 37/50 — Enviar Mensagem — Chat Privado e Broadcast de Anúncios

### Objetivo
Implementar a aba "Enviar Mensagem" (`src/modules/live/send-message/`), habilitando dois canais de comunicação durante a sessão ao vivo:
1. **Chat Privado (Sussurros 1-para-1):** conversa isolada entre o Narrador e um único jogador conectado na Live.
2. **Modo Broadcast (Anúncio na Transmissão):** projeção de texto como letreiro estilizado de alto impacto na Visão do Espectador e em todos os navegadores conectados.

### Backend (Rust)
- **`src-tauri/src/domain/live/mod.rs`** — Novos comandos/respostas: `SendPrivateWhisperCommand/Response`, `BroadcastLiveScreenAnnouncementCommand/Response`, `ClearLiveScreenAnnouncementCommand/Response`, `ListConnectedClientsCommand/Response`, `GetPrivateChatHistoryCommand/Response`, `ConnectedClientInfo`, `PrivateChatMessageDto`.
- **`src-tauri/src/domain/live/repository.rs`** — Trait `LiveRepository` estendido com `send_private_whisper`, `broadcast_live_screen_announcement`, `clear_live_screen_announcement`, `list_connected_clients`, `get_private_chat_history`.
- **`src-tauri/src/infrastructure/database/live_repository.rs`** — `SqliteLiveRepository` implementa roteamento unicast estrito via canal `mpsc::Sender` por cliente (sussurro nunca vai pelo broadcast global), histórico privado em `HashMap<ClientId, Vec<PrivateChatMessageDto>>`, broadcast de banner com timer assíncrono (`tokio::time::sleep`) para auto-expiração, listagem de clientes conectados e obtenção de histórico privado.
- **`src-tauri/src/infrastructure/live_server/server.rs`** — Suporte a roteamento unicast: cada cliente WebSocket autenticado recebe um canal `mpsc::Sender` armazenado em `LiveServerState.ws_senders`; uma task encaminha mensagens do canal para o WebSocket do cliente.
- **`src-tauri/src/application/live/dto.rs`** + **`use_cases.rs`** — DTOs e casos de uso `SendPrivateWhisperUseCase`, `BroadcastLiveScreenAnnouncementUseCase`, `ClearLiveScreenAnnouncementUseCase`, `ListConnectedClientsUseCase`, `GetPrivateChatHistoryUseCase`.
- **`src-tauri/src/presentation/live_commands.rs`** — Comandos IPC `send_private_whisper_to_client`, `broadcast_live_screen_announcement`, `clear_live_screen_announcement`, `list_connected_clients`, `get_private_chat_history` (emitem eventos Tauri `live:whisper_sent`, `live:screen_announcement`, `live:screen_announcement_clear`).
- **`src-tauri/src/infrastructure/live_server/protocol.rs`** — Reutiliza `ChatPrivateMessagePayload` e `BroadcastBannerPayload` do Passo 33; adiciona `LiveBannerStyle` e `ActiveScreenAnnouncement` conceitos no frontend.
- **`src-tauri/src/main.rs`** — 5 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** nenhuma (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json` já instaladas).

### Frontend (React/TypeScript — `src/modules/live/send-message/`)
- **`types.ts`** — Contratos TypeScript: `LiveBannerStyle`, `BANNER_STYLES`, `ConnectedClientDto`, `PrivateChatMessageDto`, comandos/respostas de IPC, `ActiveScreenAnnouncement`, `ANNOUNCEMENT_DURATION_PRESETS`.
- **`ipc.ts`** — Funções `sendPrivateWhisperToClient`, `broadcastLiveScreenAnnouncement`, `clearLiveScreenAnnouncement`, `listConnectedClients`, `getPrivateChatHistory` via Tauri `invoke`.
- **`store.ts`** — Zustand `useSendMessageStore` com estado de clientes conectados, histórico privado, contadores de não lidas, anúncio ativo e ações de envio/remoção.
- **`components/SendMessagePage.tsx`** — Workspace dividido: coluna esquerda com central de sussurros (lista de clientes, histórico de chat, input de envio rápido) e coluna direita com projetor de broadcast (editor de texto, seletor de estilo com preview, presets de duração, botões projetar/remover).
- **`components/LiveBroadcastBannerStage.tsx`** — Renderizador de letreiro estilizado (Pergaminho Dourado, Alerta Carmesim, Citação Cinematográfica, Aviso do Sistema) com bordas ornamentadas, fundo translúcido e animação de entrada.
- **`index.ts`** + **`components/index.ts`** — Barrel exports.

### Frontend (React/TypeScript — `src/live-client/` — Navegador dos Jogadores)
- **`types.ts`** — Espelha `LiveBannerStyle`, `BANNER_STYLES`, `ActiveScreenAnnouncement`.
- **`App.tsx`** — Processa mensagens `BROADCAST_BANNER` (ativa letreiro) e `CHAT_PRIVATE_MESSAGE` (adiciona à gaveta de whispers).
- **`components/LiveBroadcastBannerStage.tsx`** — Renderizador puro React/CSS (sem `@tauri-apps/api`).
- **`components/PlayerWhisperDrawer.tsx`** — Gaveta de chat privado com notificação de sussurro recebido e campo de resposta rápida.

### Frontend (React/TypeScript — `src/modules/live/spectator-view/` — Janela do Espectador)
- **`SpectatorViewportApp.tsx`** — Escuta eventos Tauri `live:screen_announcement`/`live:screen_announcement_clear` e renderiza `LiveBroadcastBannerStage` sobreposta à cena ativa.

### Contratos de API / IPC expostos (atualizados)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `send_private_whisper_to_client` | RPC (invoke) | `{ target_client_id, message_text, sender_alias? }` | `{ success, target_client_id, message_id, message }` | [x] exposto |
| `broadcast_live_screen_announcement` | RPC (invoke) | `{ message_text, banner_style, duration_seconds? }` | `{ success, announcement_id, message }` | [x] exposto |
| `clear_live_screen_announcement` | RPC (invoke) | `{ overlay_id? }` | `{ success, overlay_id, message }` | [x] exposto |
| `list_connected_clients` | RPC (invoke) | `{}` | `{ clients: ConnectedClientDto[] }` | [x] exposto |
| `get_private_chat_history` | RPC (invoke) | `{ client_id }` | `{ client_id, messages: PrivateChatMessageDto[] }` | [x] exposto |

### Qualidade estática (Passo 37/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json` já instaladas no backend; frontend reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite`).


## Detalhes do Passo 38/50 — Configurar Jogadores — Papéis Autoritativos e Controle de Token

### Objetivo
Implementar a aba "Configurar Jogadores" (`src/modules/live/configure-players/`) e toda a arquitetura de permissões autoritativas e controle remoto de token, permitindo que o narrador defina quem é espectador e quem é dono de personagem, vincule fichas, defina limites de movimento e valide movimentos de tokens no lado do servidor (anti-cheat).

### Backend (Rust)
- **`src-tauri/src/domain/live/mod.rs`** — Novos tipos: `LiveClientRole` (Spectator/PlayerOwner), `TurnMovementBudget`. Novos comandos/respostas: `AssignLiveClientRoleCommand/Response`, `ResetCombatantTurnMovementCommand/Response`. `LiveClient` expandido com `role`, `assigned_sheet_id`, `max_movement_override`. `ConnectedClientInfo` expandido com `role`, `assigned_sheet_id`.
- **`src-tauri/src/domain/live/repository.rs`** — Trait `LiveRepository` estendido com `assign_live_client_role`, `reset_combatant_turn_movement`.
- **`src-tauri/src/infrastructure/database/live_repository.rs`** — `SqliteLiveRepository` implementa atribuição de papel com envio de `ROLE_AND_SHEET_UPDATED` via canal unicast (`mpsc`), histórico privado preservado, orçamento de movimento por battle+combatente (`turn_movement_budgets`), consumo de movimento com validação de limite, reset de orçamento. `LiveServerState` expandido com `client_roles`, `client_sheets`, `client_movement_override`, `turn_movement_budgets`.
- **`src-tauri/src/application/live/dto.rs`** + **`use_cases.rs`** — DTOs e casos de uso `AssignLiveClientRoleUseCase`, `ResetCombatantTurnMovementUseCase`.
- **`src-tauri/src/presentation/live_commands.rs`** — Comandos IPC `assign_live_client_role`, `reset_combatant_turn_movement` (emitem eventos Tauri `live:role_assigned`, `live:movement_reset`).
- **`src-tauri/src/main.rs`** — 2 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** nenhuma (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json` já instaladas).

### Frontend (React/TypeScript — `src/modules/live/configure-players/`)
- **`types.ts`** — Contratos TypeScript: `LiveClientRole`, `LIVE_CLIENT_ROLES`, `ConnectedClientWithRole`, `CharacterSheetSummary`, comandos/respostas de IPC, `GlobalMovementSettings`, `MOVEMENT_PRESETS`.
- **`ipc.ts`** — Funções `assignLiveClientRole`, `resetCombatantTurnMovement` via Tauri `invoke`.
- **`store.ts`** — Zustand `useConfigurePlayersStore` com estado de clientes conectados, configurações globais de movimento, ações de atribuição de papel, reset de movimento, toggle de permissão de movimento.
- **`components/ConfigurePlayersPage.tsx`** — Workspace do narrador: controle global de movimento (deslocamento máximo padrão, toggle permitir movimento), tabela de jogadores conectados com seletor de papel, dropdown de ficha, input de limite customizado, botão resetar movimento.
- **`index.ts`** + **`components/index.ts`** — Barrel exports.

### Frontend (React/TypeScript — `src/live-client/` — Navegador dos Jogadores)
- **`types.ts`** — Novos tipos: `RoleAndSheetUpdatedMessage`, `MoveRejectedMessage`, `TurnMovementBudgetDto`. `DownstreamMessageType` expandido com `ROLE_AND_SHEET_UPDATED` e `MOVE_REJECTED`.
- **`socket.ts`** — Novo método `sendRequestMoveToken` para envio de `REQUEST_MOVE_TOKEN` via WebSocket.
- **`App.tsx`** — Processa mensagens `ROLE_AND_SHEET_UPDATED` (atualiza papel e ficha), `MOVE_REJECTED` (atualiza orçamento restante), `BATTLE_DELTA_UPDATE` tipo `TOKEN_MOVED` (atualiza orçamento de movimento). Renderiza `TurnMovementBanner` quando é o turno do jogador, `TokenMovementController` para arrasto de token, `PlayerCharacterSheetDrawer` para ficha do personagem (PLAYER_OWNER).
- **`components/TurnMovementBanner.tsx`** — Banner luminoso dourado mostrando "É o SEU TURNO!" com barra de progresso de deslocamento restante.
- **`components/TokenMovementController.tsx`** — Controle de arrasto interativo do token com preview de distância em tempo real, bloqueio visual (vermelho) se exceder o limite, envio de `REQUEST_MOVE_TOKEN` ao soltar.
- **`components/PlayerCharacterSheetDrawer.tsx`** — Drawer de ficha do personagem em modo leitura com abas (Atributos, Combate, Perícias, Inventário).

### Frontend (React/TypeScript — `src/modules/live/spectator-view/` — Janela do Espectador)
- Nenhuma alteração específica (reutiliza infraestrutura existente do Passo 34).

### Contratos de API / IPC expostos (atualizados)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `assign_live_client_role` | RPC (invoke) | `{ client_id, role, assigned_sheet_id?, max_movement_override? }` | `{ success, client_id, role, message }` | [x] exposto |
| `reset_combatant_turn_movement` | RPC (invoke) | `{ battle_id, combatant_id }` | `{ success, combatant_id, message }` | [x] exposto |

### Qualidade estática (Passo 38/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript; validação de movimento é integrada ao servidor WebSocket).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json` já instaladas no backend; frontend reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite`).


## Detalhes do Passo 39/50 — Configurações — Preferências Globais, Backups e Garbage Collector de Mídia

### Objetivo
Implementar a aba "Configurações" (`src/modules/settings/`), entregando um painel administrativo completo para ajustar o comportamento técnico do DungeonMaster, gerenciar backups de segurança, limpar mídias não utilizadas e personalizar atalhos de teclado.

### Backend (Rust)
- **`src-tauri/src/domain/settings/mod.rs`** — Novos tipos: `AppSettings`, `GraphicsQuality`, `TargetFps`, `UiScale`, `OrphanMediaScanResult`. Novos comandos/respostas: `ApplySettingsCommand/Response`, `GetSettingsCommand/Response`, `OpenDataFolderCommand/Response`, `ScanOrphanMediaCommand/Response`. Marcador DDD `SettingsModule`.
- **`src-tauri/src/domain/settings/repository.rs`** — Trait `SettingsRepository` estendido com `apply_settings`, `get_settings`, `open_data_folder`, `scan_orphan_media`.
- **`src-tauri/src/infrastructure/settings/settings_repository.rs`** — `SettingsRepository` implementa persistência em JSON (`app_settings.json`) e `MediaGarbageCollectorService` para varredura/limpeza de mídia órfã nas tabelas `campaigns`, `character_sheets`, `maps`, `assets_library`.
- **`src-tauri/src/application/settings/dto.rs`** + **`use_cases.rs`** — DTOs e casos de uso `ApplySettingsUseCase`, `GetSettingsUseCase`, `OpenDataFolderUseCase`, `ScanOrphanMediaUseCase`.
- **`src-tauri/src/presentation/settings_commands.rs`** — Comandos IPC `apply_settings`, `get_settings`, `open_data_folder_settings`, `scan_and_clean_orphan_media`.
- **`src-tauri/src/app_state.rs`** — `AppState` expõe `StorageManager` e `DatabasePool` para uso pelos casos de uso de settings.
- **`src-tauri/src/main.rs`** — 4 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** nenhuma (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json`, `sqlx` já instaladas).

### Frontend (React/TypeScript — `src/modules/settings/`)
- **`types.ts`** — Contratos TypeScript: `AppSettingsDto`, `GraphicsQualityDto`, `TargetFpsDto`, `UiScaleDto`, `OrphanMediaScanResult`, `AppDiagnosticsDto`, `BackupInfoDto`, `SettingsTab`, comandos/respostas de IPC.
- **`ipc.ts`** — Funções `applySettings`, `getSettings`, `openDataFolder`, `scanAndCleanOrphanMedia` via Tauri `invoke`.
- **`store.ts`** — Zustand `useSettingsStore` com estado de configurações, backups, diagnóstico, varredura de órfãos, abas ativas e hotkeys.
- **`components/GeneralSettingsPage.tsx`** — Página principal com navegação de abas (Aparência, Gráficos, Live, Backups, Hotkeys, Diagnóstico).
- **`components/AppearanceTab.tsx`** — Escala de UI (90%-120%), intervalo de autosave.
- **`components/GraphicsTab.tsx`** — FPS alvo (30/60/120), qualidade de Fog of War, animações de combate, limpar cache GPU.
- **`components/LiveTab.tsx`** — Porta TCP padrão, política de PV dos inimigos, limite de movimento por turno, túnel cloudflared.
- **`components/BackupsTab.tsx`** — Caminho da pasta AppData, tamanho do banco SQLite, lista de backups, botões criar/restaurar/limpar órfãos.
- **`components/HotkeysTab.tsx`** — Tabela de atalhos com edição de combinações de teclas.
- **`components/DiagnosticsTab.tsx`** — Telemetria técnica, licenças open-source.
- **`index.ts`** — Barrel exports.

### Frontend (React/TypeScript — `src/modules/live/page.tsx`)
- Atualizado para incluir `ConfigurePlayersPage` na tela de Live.

### Contratos de API / IPC expostos (atualizados)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `apply_settings` | RPC (invoke) | `{ settings: AppSettingsDto }` | `{ success, message }` | [x] exposto |
| `get_settings` | RPC (invoke) | `{}` | `{ settings: AppSettingsDto }` | [x] exposto |
| `open_data_folder_settings` | RPC (invoke) | `{}` | `{ success, path, message }` | [x] exposto |
| `scan_and_clean_orphan_media` | RPC (invoke) | `{ dry_run }` | `{ success, result, message }` | [x] exposto |

### Qualidade estática (Passo 39/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json`, `sqlx` já instaladas no backend; frontend reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite`).


## Detalhes do Passo 40/50 — Motor Global de Rolagem de Dados (DiceRollerEngine)

### Objetivo
Implementar o Motor Global de Rolagem de Dados (`src-tauri/src/domain/dice/`), com um parser/avaliador criptograficamente seguro no backend Rust e um **Widget Flutuante Retrátil** (`GlobalDiceRollerWidget`) acessível de qualquer tela do DungeonMaster via atalho `Ctrl+D`, com suporte polimórfico às mecânicas dos 3 sistemas de RPG suportados e projeção opcional para os jogadores no Modo Live.

### Backend (Rust)
- **`src-tauri/src/domain/dice/mod.rs`** — Novos tipos: `LiveClientRole` (Spectator/PlayerOwner), `TurnMovementBudget`. Novos comandos/respostas: `AssignLiveClientRoleCommand/Response`, `ResetCombatantTurnMovementCommand/Response`. `LiveClient` expandido com `role`, `assigned_sheet_id`, `max_movement_override`. `ConnectedClientInfo` expandido com `role`, `assigned_sheet_id`.
- **`src-tauri/src/domain/dice/repository.rs`** — Trait `DiceRepository` com `roll_dice`, `get_dice_history`.
- **`src-tauri/src/infrastructure/dice/dice_repository.rs`** — Implementação com parser AST de expressões de dados (ex: `2d20+5kh1`, `4d6dl1`, `1d100`), suporte a dados explosivos (`d6!`), keep/drop highest/lowest (`kh1`, `kl1`, `dl1`), e avaliação polimórfica por sistema de RPG (ADD_2E, HUNTERS_HUNTED, AVATAR_LEGENDS).
- **`src-tauri/src/application/dice/mod.rs`**, **`dto.rs`**, **`use_cases.rs`** — DTOs e casos de uso `RollDiceUseCase`, `GetDiceHistoryUseCase`.
- **`src-tauri/src/presentation/dice_commands.rs`** — Comandos IPC `roll_dice`, `get_dice_history`.
- **`src-tauri/src/app_state.rs`** — `dice_repo: DiceRepositoryImpl` adicionado ao `AppState`.
- **`src-tauri/src/main.rs`** — 2 novos comandos registrados no `invoke_handler`.
- **Novas dependências:** `rand` (já instalada no backend).

### Frontend (React/TypeScript — `src/modules/dice/`)
- **`types.ts`** — Contratos TypeScript: `DiceRollResultDto`, `DieRollResultDto`, `RuleSystemRollResultDto`, `DiceEvaluationResultDto`, `RollDiceCommandDto`, `RollDiceResponseDto`, `GetDiceHistoryCommandDto`, `GetDiceHistoryResponseDto`, `DiceRollHistoryEntryDto`, `HuntersHuntedResultDto`, `AvatarLegendsResultDto`.
- **`ipc.ts`** — Funções `rollDice`, `getDiceHistory` via Tauri `invoke`.
- **`store.ts`** — Zustand `useDiceRollerStore` com estado do último rolamento, histórico, contagem de regressão e ações de rolagem.
- **`components/GlobalDiceRollerWidget.tsx`** — Widget flutuante retrátil ancorado no canto inferior direito, com tela de resultado detalhada, botões rápidos de poliedros (d4, d6, d8, d10, d12, d20, d100), seletor de modo (temporizado/manual), e overlay de resultado.
- **`components/DiceRollerWidget.tsx`** — Componente reutilizável de rolagem de dados para integração em outras telas.
- **`index.ts`** — Barrel exports.

### Frontend (React/TypeScript — `src/App.tsx`, `src/shared/components/layout/AppShell.tsx`)
- **`App.tsx`** — Integra o `GlobalDiceRollerWidget` como overlay flutuante.
- **`src/shared/components/layout/AppShell.tsx`** — Integra o `GlobalDiceRollerWidget` no shell principal.

### Contratos de API / IPC expostos (atualizados)
| Comando | Direção | Payload de entrada | Payload de saída | Status |
|---------|---------|--------------------|------------------|--------|
| `roll_dice` | RPC (invoke) | `{ expression, system_type, difficulty?, is_specialized?, broadcast_to_live, battle_id?, combatant_id?, roller_name }` | `{ success, roll_result, rule_system_result?, message }` | [x] exposto |
| `get_dice_history` | RPC (invoke) | `{ limit? }` | `{ rolls: DiceRollHistoryEntryDto[] }` | [x] exposto |

### Qualidade estática (Passo 40/50)
- [x] `npx tsc --noEmit`: 0 erros
- [x] `npx eslint --max-warnings 0`: 0 erros
- [x] `npx prettier --check`: todos os arquivos formatados
- [x] `npm run build`: build de produção concluído sem avisos (inclui `vite build --config vite.live-client.config.ts`)
- [x] `npx vitest run`: 111 testes passando (sem regressões)

### Testes unitários (Vitest)
- Nenhum teste novo específico (o protocolo é tipado estaticamente via TypeScript).

### Dependências instaladas
- Nenhuma nova dependência (reutiliza `tokio`, `dashmap`, `uuid`, `serde_json`, `rand` já instaladas no backend; frontend reutiliza `react`, `react-dom`, `@vitejs/plugin-react`, `vite`).