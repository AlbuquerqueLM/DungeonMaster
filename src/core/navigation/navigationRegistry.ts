/* ============================================================================
   DungeonMaster — Navigation Registry (Passo 05/50)
   Registro centralizado, declarativo e fortemente tipado de todos os Grupos
   e Abas da aplicação. Vincula cada aba ao seu componente, ícone temático,
   atalho de teclado opcional e requisito de campanha ativa.
   ============================================================================ */

export type NavGroupId = 'home' | 'campaign' | 'worldbuilding' | 'combat' | 'live' | 'settings';

export type NavTabId =
  | 'dashboard'
  | 'narrations'
  | 'spreadsheets'
  | 'quests'
  | 'sheets'
  | 'world-map'
  | 'regional-maps'
  | 'locations'
  | 'npcs'
  | 'grids'
  | 'current-battle'
  | 'battle-list'
  | 'tokens'
  | 'scenery'
  | 'weapons'
  | 'effects'
  | 'spectator-view'
  | 'open-live'
  | 'send-images'
  | 'send-message'
  | 'configure-players'
  | 'general-settings';

export interface NavTabConfig {
  id: NavTabId;
  groupId: NavGroupId;
  label: string;
  icon: string; // prefixo Iconify (game-icons:, tabler:, lucide:)
  component: string; // caminho relativo do componente (para lazy loading)
  requiresActiveCampaign: boolean;
  keyboardShortcut?: string;
  badge?: 'live' | 'combatants' | 'notifications';
}

export interface NavGroupConfig {
  id: NavGroupId;
  label: string;
  icon: string;
  tabs: NavTabConfig[];
  collapsible: boolean;
}

/* ============================================================================
   Registro de Navegação — Mapeamento de todos os 6 grupos e 22 abas.
   ============================================================================ */

export const NAVIGATION_REGISTRY: NavGroupConfig[] = [
  {
    id: 'home',
    label: 'Início',
    icon: 'game-icons:home',
    collapsible: false,
    tabs: [
      {
        id: 'dashboard',
        groupId: 'home',
        label: 'Visão Geral',
        icon: 'game-icons:castle',
        component: '@modules/home/pages/dashboard',
        requiresActiveCampaign: false,
        keyboardShortcut: 'Ctrl+1',
      },
    ],
  },
  {
    id: 'campaign',
    label: 'Campanha',
    icon: 'game-icons:scroll-unfurled',
    collapsible: true,
    tabs: [
      {
        id: 'narrations',
        groupId: 'campaign',
        label: 'Narrações',
        icon: 'game-icons:node-tree',
        component: '@modules/campaign/pages/narrations',
        requiresActiveCampaign: true,
        keyboardShortcut: 'Ctrl+2',
      },
      {
        id: 'spreadsheets',
        groupId: 'campaign',
        label: 'Planilhas',
        icon: 'tabler:table',
        component: '@modules/campaign/pages/spreadsheets',
        requiresActiveCampaign: true,
      },
      {
        id: 'quests',
        groupId: 'campaign',
        label: 'Missões',
        icon: 'game-icons:quest-flag',
        component: '@modules/campaign/pages/quests',
        requiresActiveCampaign: true,
        keyboardShortcut: 'Ctrl+3',
      },
      {
        id: 'sheets',
        groupId: 'campaign',
        label: 'Fichas',
        icon: 'game-icons:character',
        component: '@modules/campaign/pages/sheets',
        requiresActiveCampaign: true,
      },
    ],
  },
  {
    id: 'worldbuilding',
    label: 'Ambientação',
    icon: 'game-icons:world',
    collapsible: true,
    tabs: [
      {
        id: 'world-map',
        groupId: 'worldbuilding',
        label: 'Mapa Mundi',
        icon: 'game-icons:world',
        component: '@modules/worldbuilding/pages/world-map',
        requiresActiveCampaign: true,
        keyboardShortcut: 'Ctrl+4',
      },
      {
        id: 'regional-maps',
        groupId: 'worldbuilding',
        label: 'Mapas Regionais',
        icon: 'game-icons:treasure-map',
        component: '@modules/worldbuilding/pages/regional-maps',
        requiresActiveCampaign: true,
      },
      {
        id: 'locations',
        groupId: 'worldbuilding',
        label: 'Lugares',
        icon: 'game-icons:village',
        component: '@modules/worldbuilding/pages/locations',
        requiresActiveCampaign: true,
      },
      {
        id: 'npcs',
        groupId: 'worldbuilding',
        label: 'NPCs',
        icon: 'game-icons:hooded-figure',
        component: '@modules/worldbuilding/pages/npcs',
        requiresActiveCampaign: true,
      },
      {
        id: 'grids',
        groupId: 'worldbuilding',
        label: 'Grids Táticos',
        icon: 'game-icons:grid-pattern',
        component: '@modules/worldbuilding/pages/grids',
        requiresActiveCampaign: true,
      },
    ],
  },
  {
    id: 'combat',
    label: 'Combate',
    icon: 'game-icons:crossed-swords',
    collapsible: true,
    tabs: [
      {
        id: 'current-battle',
        groupId: 'combat',
        label: 'Batalha Atual',
        icon: 'game-icons:crossed-swords',
        component: '@modules/combat/pages/current-battle',
        requiresActiveCampaign: true,
        keyboardShortcut: 'Ctrl+5',
        badge: 'combatants',
      },
      {
        id: 'battle-list',
        groupId: 'combat',
        label: 'Listas de Batalhas',
        icon: 'game-icons:battle-gear',
        component: '@modules/combat/pages/battle-list',
        requiresActiveCampaign: true,
      },
      {
        id: 'tokens',
        groupId: 'combat',
        label: 'Tokens',
        icon: 'game-icons:pawn',
        component: '@modules/combat/pages/tokens',
        requiresActiveCampaign: true,
      },
      {
        id: 'scenery',
        groupId: 'combat',
        label: 'Cenários',
        icon: 'game-icons:pine-tree',
        component: '@modules/combat/pages/scenery',
        requiresActiveCampaign: true,
      },
      {
        id: 'weapons',
        groupId: 'combat',
        label: 'Armas',
        icon: 'game-icons:broadsword',
        component: '@modules/combat/pages/weapons',
        requiresActiveCampaign: true,
      },
      {
        id: 'effects',
        groupId: 'combat',
        label: 'Efeitos',
        icon: 'game-icons:fire-spell-cast',
        component: '@modules/combat/pages/effects',
        requiresActiveCampaign: true,
      },
    ],
  },
  {
    id: 'live',
    label: 'Modo Live',
    icon: 'game-icons:radio-tower',
    collapsible: true,
    tabs: [
      {
        id: 'spectator-view',
        groupId: 'live',
        label: 'Visão do Espectador',
        icon: 'tabler:device-tv',
        component: '@modules/live/pages/spectator-view',
        requiresActiveCampaign: false,
        badge: 'live',
      },
      {
        id: 'open-live',
        groupId: 'live',
        label: 'Abrir Live',
        icon: 'game-icons:radio-tower',
        component: '@modules/live/pages/open-live',
        requiresActiveCampaign: true,
        keyboardShortcut: 'Ctrl+6',
        badge: 'live',
      },
      {
        id: 'send-images',
        groupId: 'live',
        label: 'Enviar Imagens',
        icon: 'tabler:photo-up',
        component: '@modules/live/pages/send-images',
        requiresActiveCampaign: true,
      },
      {
        id: 'send-message',
        groupId: 'live',
        label: 'Enviar Mensagem',
        icon: 'tabler:message-circle-share',
        component: '@modules/live/pages/send-message',
        requiresActiveCampaign: true,
      },
      {
        id: 'configure-players',
        groupId: 'live',
        label: 'Configurar Jogadores',
        icon: 'game-icons:team-idea',
        component: '@modules/live/pages/configure-players',
        requiresActiveCampaign: true,
      },
    ],
  },
  {
    id: 'settings',
    label: 'Configurações',
    icon: 'game-icons:gears',
    collapsible: false,
    tabs: [
      {
        id: 'general-settings',
        groupId: 'settings',
        label: 'Preferências, Backups & Atalhos',
        icon: 'game-icons:gears',
        component: '@modules/settings/pages/general-settings',
        requiresActiveCampaign: false,
      },
    ],
  },
];

/* ============================================================================
   Helpers de consulta ao registro.
   ============================================================================ */

/** Busca uma aba pelo ID em todo o registro. */
export function findTabById(tabId: NavTabId): NavTabConfig | undefined {
  for (const group of NAVIGATION_REGISTRY) {
    const tab = group.tabs.find((t) => t.id === tabId);
    if (tab) return tab;
  }
  return undefined;
}

/** Busca um grupo pelo ID. */
export function findGroupById(groupId: NavGroupId): NavGroupConfig | undefined {
  return NAVIGATION_REGISTRY.find((g) => g.id === groupId);
}

/** Lista todos os IDs de abas que requerem campanha ativa. */
export function tabsRequiringCampaign(): NavTabId[] {
  return NAVIGATION_REGISTRY.flatMap((g) =>
    g.tabs.filter((t) => t.requiresActiveCampaign).map((t) => t.id)
  );
}

/** Lista todos os IDs de abas que possuem badge de status. */
export function tabsWithBadge(): NavTabId[] {
  return NAVIGATION_REGISTRY.flatMap((g) => g.tabs.filter((t) => t.badge).map((t) => t.id));
}

/** Mapeia um atalho de teclado para o ID da aba (se existir). */
export function tabByKeyboardShortcut(shortcut: string): NavTabId | undefined {
  for (const group of NAVIGATION_REGISTRY) {
    const tab = group.tabs.find((t) => t.keyboardShortcut === shortcut);
    if (tab) return tab.id;
  }
  return undefined;
}

/** Conta total de abas no registro. */
export const TOTAL_TABS: number = NAVIGATION_REGISTRY.reduce((acc, g) => acc + g.tabs.length, 0);
