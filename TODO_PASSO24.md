# Todo List — Passo 24/50: Biblioteca de Ativos de Combate (Combat Assets Vault)

Legenda: `[ ]` pendente, `[~]` em andamento, `[x]` concluído.

## Backend (Rust)

- [ ] 1. `src-tauri/src/presentation/asset_commands.rs` — adicionar comando IPC `batch_import_combat_assets` (ausente; `main.rs:172` já o referencia, então o backend não compila sem ele)
- [ ] 2. `src-tauri/src/application/combat_asset/use_cases.rs` — adicionar caso de uso `BatchImportCombatAssetsUseCase` (apenas importado na linha 8, nunca definido)
- [x] 3. `src-tauri/src/application/combat_asset/dto.rs` — adicionar `BatchImportCombatAssetsCommand` e `BatchImportCombatAssetsResponse` (já presentes, linhas 102–130)
- [ ] 4. `src-tauri/src/main.rs` — registrar `batch_import_combat_assets` no `invoke_handler` (linha 172 presente, mas aponta para símbolo indefinido; depende das tarefas 1 e 2)

## Frontend (React/TypeScript)

- [x] 5. `src/modules/combat/pages/assets-vault.tsx` — `CombatAssetsVaultPage` bridge para Navigation Registry (arquivo existe)
- [ ] 6. `src/modules/combat/page.tsx` — atualizar para renderizar `AssetsVaultPage` (atualmente renderiza placeholder `CombatPage`)
- [x] 7. `src/modules/combat/index.ts` — exportar `AssetsVaultPage` (já exportado)
- [ ] 8. Verificar componentes `AssetCreateModal`, `AssetEditModal`, `AssetCard`, `GridAlignmentTool` em `src/modules/combat/assets-vault/components/` (arquivos existem; verificação funcional pendente)
- [ ] 9. Rodar `tsc`, `eslint`, `prettier`, `build`, `vitest`

## Documentação

- [ ] 10. Atualizar `ARCHITECTURE.md` e `PROGRESS.md`

## Notas de estado (verificação prévia)

- `dto.rs`: `BatchImportCombatAssetsCommand` / `BatchImportCombatAssetsResponse` / `ImportCombatAssetResultDto` já definidos.
- `use_cases.rs`: importa `BatchImportCombatAssetsCommand`/`BatchImportCombatAssetsResponse` mas não define `BatchImportCombatAssetsUseCase`.
- `asset_commands.rs`: não define `batch_import_combat_assets`; `main.rs` referencia o símbolo na linha 172 (duplicado também nas linhas 85–89 e 167–172) → erro de compilação até concluir 1 e 2.
- `ipc.ts` do frontend: não expõe `batchImportCombatAssets` (não está na lista de tarefas acima, mas será necessário para o fluxo completo de importação em lote).
- Componentes `AssetCard.tsx`, `AssetCreateModal.tsx`, `AssetEditModal.tsx`, `GridAlignmentTool.tsx` existem em `src/modules/combat/assets-vault/components/`.
