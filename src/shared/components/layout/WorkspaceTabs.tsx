/* ============================================================================
   DungeonMaster — WorkspaceTabs (Passo 05/50)
   Workspace multi-abas estilo IDE (VS Code / Obsidian) com titlebar customizada,
   drag-and-drop de abas, fixação (pin), fechamento (Ctrl+W) e alternância
   rápida (Ctrl+Tab). Inclui preservação de estado (keep-alive) para abas pesadas.
   ============================================================================ */

import { useState, useCallback, useEffect } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Badge, RpgEmptyState, Button, Tooltip } from '@shared/components/ui';
import { useLayoutStore } from './layoutStore';
import { findTabById, TOTAL_TABS } from '@core/navigation';
import { withModuleErrorBoundary } from './ModuleErrorBoundary';
import type { NavTabId } from '@core/navigation';
import { NarrationCanvasPage } from '@modules/campaign/narrations';
import { CharacterSheetPage } from '@modules/campaign/spreadsheets/components';
import { LocationsPage } from '@modules/worldbuilding/pages/locations';
import { NpcsPage } from '@modules/worldbuilding/pages/npcs';
import { GridsPage } from '@modules/worldbuilding/pages/grids';

/* ============================================================================
   Placeholder views para cada aba (scaffolding Passo 05/50).
   Cada view é encapsulada por ModuleErrorBoundary.
   ============================================================================ */

function DashboardView() {
  return (
    <RpgEmptyState
      icon="🏰"
      title="Command Center da Campanha"
      description="Visão geral da campanha ativa: resumo de sessões, próximos eventos, batalha atual e atalhos rápidos para os principais módulos."
      accent="gold"
      action={
        <Button variant="primary-gold" size="sm">
          Criar Nova Campanha
        </Button>
      }
    />
  );
}

function NarrationsView() {
  // NarrationCanvasPage reads activeCampaignId from useCampaignStore internally
  return <NarrationCanvasPage />;
}

function SpreadsheetsView() {
  return (
    <RpgEmptyState
      icon="📊"
      title="Planilhas"
      description="Engine estilo Excel/LibreOffice Calc para gerenciar dados de campanha, inventários, tesouro da party e tabelas de encontros aleatórios."
      accent="arcane"
    />
  );
}

function QuestsView() {
  return (
    <RpgEmptyState
      icon="🏁"
      title="Missões"
      description="Quadro Kanban multi-colunas para gerenciar missões da party: objetivos, consequências positivas e negativas, facções/patrocinadores e recompensas."
      accent="emerald"
    />
  );
}

function WorldMapView() {
  return (
    <RpgEmptyState
      icon="🌍"
      title="Um mundo inexplorado além das brumas"
      description="O Mapa Mundi ainda não foi configurado. Importe uma imagem de alta resolução para começar a mapear o mundo da campanha."
      accent="gold"
      action={
        <Button variant="primary-gold" size="sm">
          + Importar Imagem do Mapa Mundi
        </Button>
      }
    />
  );
}

function RegionalMapsView() {
  return (
    <RpgEmptyState
      icon="🗺️"
      title="Mapas Regionais"
      description="Mapas regionais detalhados com lugares, rotas de viagem, facções e territórios vinculados à Wiki de Lugares."
      accent="arcane"
    />
  );
}

function LocationsView() {
  return <LocationsPage />;
}

function NpcsView() {
  return <NpcsPage />;
}

function GridsView() {
  return <GridsPage />;
}

function CurrentBattleView() {
  return (
    <RpgEmptyState
      icon="⚔️"
      title="A espada permanece embainhada"
      description="Nenhum combate está ativo no momento. Selecione uma batalha na Lista de Encontros para iniciar o tabuleiro tático."
      accent="crimson"
      action={
        <Button variant="danger-crimson" size="sm">
          Selecionar Batalha na Lista de Encontros
        </Button>
      }
    />
  );
}

function BattleListView() {
  return (
    <RpgEmptyState
      icon="📜"
      title="Listas de Batalhas"
      description="Listas de encontros de combate salvos, cenários de batalha e histórico de combates da campanha."
      accent="crimson"
    />
  );
}

function TokensView() {
  return (
    <RpgEmptyState
      icon="🪙"
      title="Tokens de Batalha"
      description="Biblioteca de tokens para o tabuleiro tático: jogadores, NPCs, monstros, cenários, armas e efeitos visuais."
      accent="gold"
    />
  );
}

function SceneryView() {
  return (
    <RpgEmptyState
      icon="🌲"
      title="Cenários Táticos"
      description="Elementos de cenário para mapas de combate: árvores, rochas, edifícios, obstáculos e decorações ambientais."
      accent="emerald"
    />
  );
}

function WeaponsView() {
  return (
    <RpgEmptyState
      icon="⚔️"
      title="Catálogo de Armas"
      description="Armas com dano, alcance, tipo, cadência e propriedades especiais para uso em combate tático."
      accent="crimson"
    />
  );
}

function EffectsView() {
  return (
    <RpgEmptyState
      icon="✨"
      title="Efeitos de Status"
      description="Efeitos ativos em combate: veneno, cegueira, paralisia, condições temporárias e buffs/debuffs por sistema de regras."
      accent="arcane"
    />
  );
}

function SpectatorView() {
  return (
    <RpgEmptyState
      icon="📺"
      title="Visão do Espectador"
      description="Tela limpa e cinematográfica para projeção em TV/segundo monitor, sem expor anotações ou segredos do narrador."
      accent="gold"
    />
  );
}

function OpenLiveView() {
  return (
    <RpgEmptyState
      icon="📡"
      title="A mesa ainda não está transmitindo"
      description="Inicie uma sessão ao vivo para que jogadores remotos acompanhem a batalha através do navegador."
      accent="emerald"
      action={
        <Button variant="primary-gold" size="sm">
          Abrir Live Agora
        </Button>
      }
    />
  );
}

function SendImagesView() {
  return (
    <RpgEmptyState
      icon="🖼️"
      title="Enviar Imagens"
      description="Projeção cinematográfica de ilustrações, handouts, retratos de vilões e cartas para a Visão do Espectador e jogadores ao vivo."
      accent="arcane"
    />
  );
}

function SendMessageView() {
  return (
    <RpgEmptyState
      icon="💬"
      title="Enviar Mensagem"
      description="Chat privado (sussurros 1-para-1) e anúncios em broadcast projetados como letreiros estilizados na Visão do Espectador."
      accent="emerald"
    />
  );
}

function ConfigurePlayersView() {
  return (
    <RpgEmptyState
      icon="👥"
      title="Configurar Jogadores"
      description="Gerencie jogadores conectados, papéis autoritativos (espectador/dono de personagem), fichas vinculadas e limites de movimento por turno."
      accent="gold"
    />
  );
}

function GeneralSettingsView() {
  return (
    <RpgEmptyState
      icon="⚙️"
      title="Configurações"
      description="Preferências gerais, aparência, gráficos, backups, atalhos de teclado e diagnóstico do aplicativo."
      accent="slate"
    />
  );
}

const TAB_VIEW_COMPONENTS: Record<NavTabId, React.ComponentType<Record<string, unknown>>> = {
  dashboard: DashboardView,
  narrations: NarrationsView,
  spreadsheets: SpreadsheetsView,
  quests: QuestsView,
  sheets: CharacterSheetPage,
  'world-map': WorldMapView,
  'regional-maps': RegionalMapsView,
  locations: LocationsView,
  npcs: NpcsView,
  grids: GridsView,
  'current-battle': CurrentBattleView,
  'battle-list': BattleListView,
  tokens: TokensView,
  scenery: SceneryView,
  weapons: WeaponsView,
  effects: EffectsView,
  'spectator-view': SpectatorView,
  'open-live': OpenLiveView,
  'send-images': SendImagesView,
  'send-message': SendMessageView,
  'configure-players': ConfigurePlayersView,
  'general-settings': GeneralSettingsView,
};

function TabContent({ tabId }: { tabId: NavTabId }) {
  const tabConfig = findTabById(tabId);
  const ViewComponent = TAB_VIEW_COMPONENTS[tabId];
  const moduleName = tabConfig?.component ?? tabId;
  const TABS_THAT_ALWAYS_KEEP_ALIVE: NavTabId[] = [
    'narrations',
    'spreadsheets',
    'world-map',
    'current-battle',
  ];
  const isKeepAlive = TABS_THAT_ALWAYS_KEEP_ALIVE.includes(tabId);

  if (!ViewComponent) {
    return (
      <RpgEmptyState
        icon="❓"
        title="Módulo não implementado"
        description={`A aba "${tabId}" ainda não possui view implementada.`}
        accent="slate"
      />
    );
  }

  const WrappedView = withModuleErrorBoundary(ViewComponent, moduleName);

  return (
    <div
      className={`flex-1 overflow-auto p-6 ${isKeepAlive ? '' : 'pointer-events-none opacity-50'}`}
    >
      <WrappedView />
    </div>
  );
}

/* ============================================================================
   Componente principal WorkspaceTabs
   ============================================================================ */

interface WorkspaceTabsProps {
  activeCampaignId: string | null;
  activeCampaignName: string | null;
  activeCampaignSystem: string | null;
  liveActive: boolean;
  combatantsCount: number;
  activeTabId: string | null;
  pinnedTabIds: Set<string>;
  keepAliveTabIds: Set<string>;
  openTabIds: string[];
  onTabSelect: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onTabPin: (tabId: string) => void;
  onTabReorder: (fromIndex: number, toIndex: number) => void;
}

export function WorkspaceTabs({
  activeCampaignName,
  activeCampaignSystem,
  liveActive,
  combatantsCount,
  activeTabId,
  pinnedTabIds,
  openTabIds,
  onTabSelect,
  onTabClose,
  onTabReorder,
}: WorkspaceTabsProps) {
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [hoveredOverTab, setHoveredOverTab] = useState<string | null>(null);
  const openCommandPalette = useLayoutStore((state) => state.openCommandPalette);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'w') {
        e.preventDefault();
        if (activeTabId) {
          onTabClose(activeTabId);
        }
      }
      if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        const currentIndex = openTabIds.indexOf(activeTabId ?? '');
        const nextIndex = (currentIndex + 1) % openTabIds.length;
        const nextTab = openTabIds[nextIndex];
        if (nextTab) onTabSelect(nextTab);
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
        e.preventDefault();
        const currentIndex = openTabIds.indexOf(activeTabId ?? '');
        const prevIndex = (currentIndex - 1 + openTabIds.length) % openTabIds.length;
        const prevTab = openTabIds[prevIndex];
        if (prevTab) onTabSelect(prevTab);
      }
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        openCommandPalette();
      }
    },
    [activeTabId, openTabIds, onTabClose, onTabSelect, openCommandPalette]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const campaignBadge = (
    <div className="dm-bg-slate dm-border-subtle flex items-center gap-2 rounded-lg border px-3 py-1.5">
      <RpgIcon name="game-icons:castle" size="xs" variant="default" />
      <span className="dm-font-ui dm-text-sm dm-text-primary truncate font-medium">
        {activeCampaignName || 'Nenhuma campanha'}
      </span>
      {activeCampaignSystem && (
        <Badge variant="gold" className="ml-2">
          {activeCampaignSystem}
        </Badge>
      )}
      {liveActive && (
        <Badge variant="gold" className="ml-1 animate-pulse">
          AO VIVO
        </Badge>
      )}
    </div>
  );

  const quickActions = (
    <div className="flex items-center gap-2">
      <Tooltip content="Command Palette" keyboardShortcut="Ctrl+K" placement="bottom">
        <Button variant="outline" size="sm" onClick={openCommandPalette}>
          <RpgIcon name="lucide:search" size="xs" />
          <span className="hidden sm:inline">Comando</span>
        </Button>
      </Tooltip>
    </div>
  );

  if (openTabIds.length === 0) {
    return (
      <div className="dm-bg-obsidian flex h-full flex-col">
        <div className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-6 py-3">
          {campaignBadge}
          {quickActions}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center pt-20">
          <RpgEmptyState
            icon="📭"
            title="Nenhuma aba aberta"
            description="Clique em qualquer item na barra lateral para abrir uma aba no workspace."
            accent="slate"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="dm-bg-obsidian flex h-full flex-col">
      <div className="dm-bg-elevated dm-border-subtle flex shrink-0 items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-4">
          {campaignBadge}
          <div className="mx-2 h-4 w-px bg-dm-border-subtle" />
          {quickActions}
        </div>
        <div className="flex items-center gap-2">
          <span className="dm-text-xs dm-font-mono dm-text-muted">
            {openTabIds.length} de {TOTAL_TABS} abas disponíveis
          </span>
        </div>
      </div>

      <div className="dm-bg-slate dm-border-subtle flex shrink-0 items-center gap-1 overflow-x-auto border-b px-4 py-2">
        {openTabIds.map((tabId: string) => {
          const tab = findTabById(tabId as NavTabId);
          const isActive = activeTabId === tabId;
          const isPinned = pinnedTabIds.has(tabId);
          const isDragging = draggedTabId === tabId;
          const isDropTarget = hoveredOverTab === tabId;
          let badgeContent: React.ReactNode = null;
          if (tabId === 'current-battle') {
            badgeContent =
              combatantsCount > 0 ? (
                <Badge variant="crimson" className="ml-1">
                  {combatantsCount}
                </Badge>
              ) : null;
          } else if (tabId === 'open-live') {
            badgeContent = liveActive ? (
              <Badge variant="gold" className="ml-1 animate-pulse">
                AO VIVO
              </Badge>
            ) : null;
          }

          const handleDragStart = () => setDraggedTabId(tabId);
          const handleDragEnd = () => {
            setDraggedTabId(null);
            setHoveredOverTab(null);
            if (draggedTabId && hoveredOverTab !== null) {
              const fromIndex = openTabIds.indexOf(draggedTabId);
              const toIndex = openTabIds.indexOf(hoveredOverTab);
              if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
                onTabReorder(fromIndex, toIndex);
              }
            }
          };
          const handleDragOver = (e: React.DragEvent) => {
            e.preventDefault();
            setHoveredOverTab(tabId);
          };
          const handleDragLeave = () => {
            if (hoveredOverTab === tabId) setHoveredOverTab(null);
          };

          return (
            <div
              key={tabId}
              draggable
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={[
                'flex items-center gap-2 rounded-md px-3 py-1.5 text-left transition-colors duration-150',
                'dm-font-ui dm-text-xs cursor-pointer select-none',
                isActive
                  ? 'dm-bg-accent-gold dm-text-inverse dm-shadow-sm'
                  : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-interactive',
                isPinned && 'ring-gold/50 ring-1',
                isDragging && 'opacity-50',
                isDropTarget && 'dm-border-gold border-l-2',
              ]
                .filter(Boolean)
                .join('')}
            >
              <div className="flex h-4 w-4 shrink-0 items-center justify-center">
                <RpgIcon name={tab?.icon ?? 'lucide:circle'} size="xs" variant="default" />
              </div>
              <span className="min-w-[80px] max-w-[200px] truncate">{tab?.label ?? tabId}</span>
              {badgeContent && <span className="ml-auto shrink-0">{badgeContent}</span>}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tabId as NavTabId);
                }}
                className="dm-text-crimson hover:dm-bg-crimson/10 rounded-md p-1 opacity-0 transition-colors hover:opacity-100"
                aria-label={`Fechar ${tab?.label ?? tabId}`}
              >
                ✕
              </button>
              {isPinned && <div className="bg-gold h-1 w-1 shrink-0 rounded-full" />}
            </div>
          );
        })}
      </div>

      <div className="relative flex-1 overflow-hidden">
        {activeTabId && <TabContent tabId={activeTabId as NavTabId} />}
        {!activeTabId && openTabIds.length > 0 && (
          <RpgEmptyState
            icon="📑"
            title="Selecione uma aba"
            description="Clique em uma das abas acima para visualizar seu conteúdo."
            accent="slate"
          />
        )}
      </div>
    </div>
  );
}
