# DungeonMaster

**Suíte enterprise de gestão, administração e transmissão ao vivo (VTT/Live) para mesas de RPG.**

Versão: **1.0.0** | Identificador: `com.dungeonmaster.vtt` | Plataforma: Windows (NSIS)

---

## Visão Geral Comercial

O **DungeonMaster** é um aplicativo desktop híbrido (Tauri v2 + React/TypeScript) projetado para mestres de RPG gerenciarem campanhas, mapas, fichas de personagens, combates táticos e transmissões ao vivo para jogadores remotos. Combina a performance de um binário nativo Rust com a riqueza de uma interface React moderna, entregando uma experiência de nível comercial para mesas de RPG presenciais e remotas.

### Principais Capacidades

| Módulo | Descrição |
|--------|-----------|
| **Campanha** | CRUD de campanhas, dashboard com telemetria, scratchpad persistente, checklist de sessão |
| **Fichas** | Templates polimórficos para AD&D 2E, Caçadores Caçados e Avatar Legends, com integração ao rolador de dados |
| **Ambientação** | Mapa Mundi, Mapas Regionais, Lugares (Wiki), NPCs com stat blocks, Grids Táticos |
| **Combate** | Batalha Ativa com tabuleiro PixiJS WebGL, Rastreador de Iniciativa, Dano/Cura, Condições, Log de Combate + Undo/Redo |
| **Modo Live** | Servidor Axum + WebSocket embutido, Live Client para navegadores, Visão do Espectador, Chat Privado, Broadcast de Anúncios, Overlay de Imagens |
| **Empacotamento** | Exportação/importação de campanhas em `.dmpack` (autocontido, com SHA-256) |
| **Configurações** | Preferências globais, backups automáticos, garbage collector de mídia, hotkeys |

---

## Arquitetura

O DungeonMaster segue uma arquitetura híbrida poliglota:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    FRONTEND (React 18 + TypeScript + Vite)              │
│  • Zustand (estado global)                                              │
│  • PixiJS v8 (WebGL — tabuleiros táticos, mapas, cartografia)           │
│  • TanStack Query (cache sincronizado)                                  │
│  • Tailwind CSS + Design System Arcane UI                               │
│  • @dnd-kit (drag-and-drop)                                             │
└─────────────────────────────────────────────────────────────────────────┘
                              IPC (Tauri v2)
┌─────────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Rust + Tauri v2 + SQLx)                     │
│  • Clean Architecture + DDD (domain/application/infrastructure/presentation)│
│  • SQLite WAL + FTS5 (busca full-text)                                  │
│  • Axum + Tokio Tungstenite (servidor WebSocket Modo Live)              │
│  • rust-embed (bundle web embutido: dist-live/)                         │
└─────────────────────────────────────────────────────────────────────────┘
                              SQLite
┌─────────────────────────────────────────────────────────────────────────┐
│              %LOCALAPPDATA%\DungeonMaster\Data\dungeonmaster.sqlite     │
└─────────────────────────────────────────────────────────────────────────┘
```

### Stack Tecnológica

- **Backend:** Rust, Tauri v2, SQLx (SQLite WAL/FTS5), serde, tokio, tracing, image, uuid v7, chrono, axum, tokio-tungstenite, dashmap, rust-embed
- **Frontend:** React 18, TypeScript strict, Vite, Tailwind CSS, Zustand, PixiJS v8, TanStack Query, Lucide React, @dnd-kit, @iconify
- **Qualidade:** `tsc --noEmit`, `eslint --max-warnings 0`, `prettier --check`, `npm run build`, `vitest run`

---

## Instalação

### Requisitos do Sistema (Windows)

- Windows 10/11 (64-bit)
- 4 GB RAM mínimo (8 GB recomendado)
- 2 GB de espaço em disco
- DirectX 11 ou superior (para renderização WebGL/PixiJS)

### Passos de Instalação

1. Baixe o instalador `DungeonMaster_1.0.0_x64-setup.exe` da seção de Releases.
2. Execute o instalador e siga o assistente (modo `currentUser` — não requer privilégios de administrador).
3. O aplicativo será instalado em `%LOCALAPPDATA%\Programs\DungeonMaster`.
4. Todos os dados da campanha são armazenados em `%LOCALAPPDATA%\DungeonMaster\Data`.

---

## Atualização Segura (Zero-Data-Loss)

O DungeonMaster adota um protocolo de atualização sobreposta que garante **zero perda de dados**:

1. O instalador sobrescreve **apenas** os arquivos do programa na pasta de instalação.
2. O diretório isolado de dados (`%LOCALAPPDATA%\DungeonMaster\Data`) permanece **100% intocado**.
3. Na primeira execução da nova versão, o `BackupService` gera automaticamente um snapshot `.zip` verificado com SHA-256 antes de aplicar qualquer nova migration SQLite.
4. O banco de dados usa o modo WAL (Write-Ahead Logging) para integridade durante gravações concorrentes.

### Para atualizar:

1. Baixe o novo instalador (ex: `DungeonMaster_1.1.0_x64-setup.exe`).
2. Execute sobre a instalação existente — não é necessário desinstalar a versão anterior.
3. Inicie o DungeonMaster; o backup automático será executado antes de quaisquer migrations.

---

## Modo Live (Transmissão ao Vivo)

O Modo Live permite que jogadores remotos acompanhem a sessão através de qualquer navegador (PC, tablet ou smartphone), sem precisar instalar o DungeonMaster.

### Iniciar o Servidor Live

1. Abra o DungeonMaster e selecione uma campanha ativa.
2. Vá para **Modo Live ▸ Abrir Live** (atalho: `Ctrl+6`).
3. Configure a porta TCP e ative o túnel público (opcional).
4. Clique em **Abrir Live Agora**.
5. Compartilhe o link LAN (rede local) ou o link público com seus jogadores.

### Conectar Jogadores

1. O jogador acessa o link fornecido no navegador.
2. Insere o código da sessão e o nome de exibição.
3. Aguarda a identificação (`SESSION_WELCOME` via WebSocket).
4. Acessa o viewport do espectador com Névoa de Guerra, tokens e overlays do mestre.

### Recursos do Live

- **Visão do Espectador:** Tela limpa para projeção em TV/segundo monitor (sem expor anotações do GM).
- **Enviar Imagens:** Projeção cinematográfica de handouts, retratos e mapas (transições FADE, DRAMATIC_ZOOM, SLIDE_UP, PARCHMENT_UNROLL).
- **Enviar Mensagem:** Chat privado (sussurros 1-para-1) e broadcast de anúncios (letreiros estilizados).
- **Configurar Jogadores:** Papéis autoritativos (espectador/dono de personagem), fichas vinculadas, limites de movimento por turno.
- **Sanitização de Segurança:** `LivePayloadSanitizer` remove `gm_secret_notes`, pins não descobertos, combatentes ocultos e PV exato de inimigos antes de enviar para jogadores.

---

## Exportação e Importação de Campanhas (`.dmpack`)

O formato `.dmpack` permite empacotar uma campanha completa em um único arquivo autocontido, incluindo todas as mídias referenciadas, para migração entre instalações.

### Exportar

1. Vá para **Campanha ▸ Hub de Campanhas**.
2. No card da campanha desejada, clique em **Exportar (.dmpack)**.
3. Escolha o destino e aguarde a barra de progresso.
4. O arquivo `.dmpack` contém manifest com hashes SHA-256 para validação de integridade.

### Importar

1. No Hub de Campanhas, clique em **Importar Campanha (.dmpack)**.
2. Selecione o arquivo `.dmpack`.
3. Revise os metadados (versão do schema, contagem de entidades, compatibilidade).
4. Confirme a importação — todos os UUIDs são remapeados automaticamente para evitar colisões.

---

## Atalhos de Teclado

| Atalho | Ação |
|--------|------|
| `Ctrl+1` | Abrir aba Visão Geral (Dashboard) |
| `Ctrl+2` | Abrir aba Narrações |
| `Ctrl+3` | Abrir aba Missões (Kanban) |
| `Ctrl+4` | Abrir aba Mapa Mundi |
| `Ctrl+5` | Abrir aba Batalha Ativa |
| `Ctrl+6` | Abrir Modo Live |
| `Ctrl+D` | Abrir/fechar Widget de Rolagem de Dados |
| `Ctrl+K` | Abrir Command Palette (busca global) |
| `Ctrl+\` | Recolher/expandir Sidebar |
| `Ctrl+W` | Fechar aba ativa |
| `Ctrl+Tab` | Próxima aba |
| `Ctrl+Shift+Tab` | Aba anterior |
| `Ctrl+Z` | Desfazer última ação de combate |
| `Ctrl+Y` | Refazer ação desfeita |
| `Ctrl+S` | Salvar planilha aberta |
| `F2` | Editar célula da planilha |

---

## Ícone Raiz e Script de Compilação (Passo 51/50)

### Ícone Raiz como Fonte Única da Verdade (`./icon.ico`)

O arquivo **`./icon.ico`** na raiz do repositório é a **Fonte Única da Verdade** para todos os ícones do programa. Qualquer alteração neste arquivo é propagada automaticamente antes de cada compilação através do script `scripts/sync-root-icon.mjs`.

#### Alvos atualizados a partir de `./icon.ico`:
| Alvo | Arquivo | Uso |
|------|---------|-----|
| Executável Windows | `src-tauri/icons/icon.ico` | Ícone do `.exe`, barra de tarefas, atalhos |
| Instalador NSIS | `src-tauri/icons/icon.ico` | Ícone do instalador e desinstalador |
| Variantes PNG | `src-tauri/icons/32x32.png`, `128x128.png`, `128x128@2x.png`, `icon.png` | Janelas da aplicação |
| Favicon Desktop | `public/favicon.ico`, `public/favicon.png` | Aba do navegador (desktop) |
| Favicon Live Client | `src/live-client/public/favicon.ico`, `src/live-client/public/favicon.png` | Aba do navegador (jogadores no Modo Live) |

#### Scripts Relacionados
| Script | Comando | Descrição |
|--------|---------|-----------|
| `sync:icon` | `npm run sync:icon` | Sincroniza `./icon.ico` para todos os alvos |
| `build` | `npm run build` | Executa `sync:icon` antes do build |
| `build:desktop` | `npm run build:desktop` | Executa `sync:icon` antes do build desktop |
| `release:exe` | `npm run release:exe` | Pipeline completo com sincronização de ícone |

### Script Mestre: `compilar_atualizacao.bat`

O script **`compilar_atualizacao.bat`** na raiz do repositório compila todo o repositório do zero e dispara a instalação atualizada sobreposta sem apagar os dados do usuário.

#### Etapas do Script
1. **Encerramento preventivo:** Verifica se `dungeonmaster.exe` está em execução e encerra graciosamente (evita file lock).
2. **Sincronização do ícone raiz:** Propaga `./icon.ico` para `src-tauri/icons/` e `public/`.
3. **Verificação de dependências:** Executa `npm install --no-audit --no-fund` se necessário.
4. **Compilação do Live Client:** `npm run build:live` (garante que `rust-embed` empacote os assets web).
5. **Compilação do Frontend Desktop:** `npm run build:desktop`.
6. **Compilação Release Rust & NSIS:** `npx tauri build --bundles nsis` (com otimizações LTO).
7. **Instalação sobreposta:** Executa o instalador `.exe` gerado silenciosamente (`/S`), preservando 100% intacta a pasta `%LOCALAPPDATA%\DungeonMaster\Data`.
8. **Abertura automática:** Oferece abrir o DungeonMaster atualizado ao concluir.

#### Como Executar
```bat
:: Na raiz do repositório DungeonMaster:
compilar_atualizacao.bat
```

---

## Script de Compilação: `compilar_atualizacao.bat` (Passo 51/50)

O script **`compilar_atualizacao.bat`** na raiz do repositório compila todo o repositório do zero e gera o instalador `.exe` versionado.

### Diretório de Releases
Todos os instaladores são salvos em:
```
C:\Users\pcpes\Desktop\Inutilidades Desktop\Programação\DungeonMaster\exe releases\
```

### Nomeação de Versão
O primeiro instalador gerado usa a versão **0.0.1**. A cada recompilação, a versão é incrementada automaticamente:
- `0.0.1` → `0.0.2` → ... → `0.0.9` → `0.1.0` → `0.1.1` → ...

O nome do arquivo segue o padrão:
```
Dungeon Master Intall X.X.X.exe
```

O número da versão é persistido em `exe releases\.version` para ser lido na próxima execução.

### Como Executar
```bat
:: Na raiz do repositório DungeonMaster:
compilar_atualizacao.bat
```

### Etapas do Script
1. **Encerramento preventivo:** Verifica se `dungeonmaster.exe` está em execução e encerra graciosamente (evita file lock).
2. **Sincronização do ícone raiz:** Propaga `./icon.ico` para `src-tauri/icons/` e `public/`.
3. **Verificação de dependências:** Executa `npm install --no-audit --no-fund` se necessário.
4. **Compilação do Live Client:** `npm run build:live` (garante que `rust-embed` empacote os assets web).
5. **Compilação do Frontend Desktop:** `npm run build:desktop`.
6. **Compilação Release Rust & NSIS:** `npx tauri build --bundles nsis` (com otimizações LTO).
7. **Cópia com versão:** Copia o instalador gerado para `exe releases/` com o nome versionado.
8. **Instalação sobreposta (opcional):** Executa o instalador silenciosamente (`/S`), preservando 100% intacta a pasta `%LOCALAPPDATA%\DungeonMaster\Data`.
9. **Abertura automática:** Oferece abrir o DungeonMaster atualizado ao concluir.

---

## Adicionar Novos Sistemas de RPG

O DungeonMaster suporta múltiplos sistemas de RPG através do `RuleSystemEngine` (Strategy Pattern + Registry). Para adicionar um novo sistema:

### Backend (Rust)

1. Crie um novo módulo em `src-tauri/src/domain/rule_system/<sistema>/`.
2. Implemente o trait `RuleSystemStrategy` com:
   - `system_type` — identificador único (ex: `"Cthulhu"`)
   - `label` — nome de exibição
   - `get_default_sheet_template` — template JSON da ficha
   - `get_health_resource_model` — modelo de PV/recursos
   - `get_movement_config` — configuração de movimento
   - `get_vision_rules` — regras de visão
   - `calculate_initiative_order` — cálculo de iniciativa
   - `validate_sheet_payload` — validação de dados da ficha
3. Registre o strategy em `RuleSystemRegistry`.
4. Adicione CHECK constraint no banco para o novo `system_type`.

### Frontend (TypeScript)

1. Crie um adaptador em `src/core/ruleSystems/<sistema>Adapter.ts` implementando `IRuleSystemAdapter`.
2. Registre o adaptador em `ruleSystemRegistry`.
3. Crie o componente da ficha em `src/modules/campaign/sheets/systems/<sistema>/`.
4. Atualize `CharacterSheetPage.tsx` para renderizar o novo componente quando `system_type` corresponder.

---

## Licenças Open-Source

O DungeonMaster utiliza as seguintes bibliotecas e recursos open-source:

| Recurso | Licença | Uso |
|---------|---------|-----|
| Tauri v2 | MIT/Apache 2.0 | Framework desktop |
| React 18 | MIT | Interface de usuário |
| TypeScript | Apache 2.0 | Linguagem de programação |
| PixiJS v8 | MIT | Renderização WebGL |
| Zustand | MIT | Gerenciamento de estado |
| TanStack Query | BSD-3-Clause | Cache de servidor |
| Tailwind CSS | MIT | Estilização CSS |
| Lucide React | ISC | Ícones |
| Tabler Icons | MIT | Ícones |
| Game-icons.net | CC BY 3.0 | Ícones temáticos de RPG |
| RPG-Awesome | CC BY 4.0 | Ícones de RPG |
| Cinzel (fonte) | SIL OFL 1.1 | Tipografia de exibição |
| Inter/Plus Jakarta Sans | SIL OFL 1.1 | Tipografia de UI |
| JetBrains Mono | Apache 2.0 | Tipografia mono |

---

## Estrutura de Diretórios

```
DungeonMaster/
├── src/
│   ├── core/                 # Núcleo compartilhado (navegação, busca, regras, persistência)
│   ├── shared/               # Componentes compartilhados (UI, ícones, layout, tema)
│   ├── modules/              # Módulos por feature (campanha, combate, mundo, live, config)
│   ├── live-client/          # Aplicação web autônoma para jogadores (Vite separado)
│   ├── App.tsx               # Componente raiz
│   └── index.css             # CSS global + Design Tokens
├── src-tauri/
│   ├── src/
│   │   ├── domain/           # Entidades e traços de domínio (DDD)
│   │   ├── application/      # Casos de uso e DTOs
│   │   ├── infrastructure/   # Implementações (SQLx, armazenamento, rede)
│   │   └── presentation/     # Comandos IPC e apresentação
│   ├── capabilities/
│   │   └── default.json      # Permissões Tauri (menor privilégio)
│   ├── icons/                # Ícones do executável Windows
│   ├── windows/
│   │   └── installer.nsh     # Hook NSIS (preserva AppData)
│   ├── Cargo.toml            # Dependências Rust e profile de release
│   ├── tauri.conf.json       # Configuração do bundle Tauri
│   └── build.rs              # Script de build do Rust
├── assets-src/
│   └── app-icon.svg          # SVG mestre do ícone oficial
├── scripts/
│   ├── build-release.ps1     # Pipeline de release (PowerShell)
│   └── generate-icons.mjs    # Gerador de ícones PNG (sharp)
├── dist/                     # Build do frontend desktop
├── dist-live/                # Bundle web do live-client (rust-embed)
├── ARCHITECTURE.md           # Documentação de arquitetura
├── PROGRESS.md               # Checklist das 50 etapas
├── package.json              # Dependências e scripts Node.js
└── README.md                 # Este documento
```

---

## Suporte e Contato

Para relatar bugs, solicitar funcionalidades ou obter suporte, abra uma issue no repositório do projeto.

---

© 2026 DungeonMaster. Todos os direitos reservados.
