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
