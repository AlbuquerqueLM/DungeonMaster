/* ============================================================================
   DungeonMaster — Command Palette (Passo 09/50)
   Modal estilo Spotlight/Raycast para busca global e ações rápidas.
   Acessível globalmente via Ctrl+K (ou Cmd+K) e botão na Titlebar.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Button, Input, Badge } from '@shared/components/ui';
import { useLayoutStore } from '../layout/layoutStore';
import {
  globalSearch,
  type SearchResultDto,
  type FocusTarget,
  type SearchFilter,
  SEARCH_FILTER_CONTENT_TYPES_VALUE,
  SEARCH_ICONS_VALUE,
} from '@core/search';

const MODAL_CLASSES = 'fixed inset-0 z-[100] flex items-center justify-center p-4';
const BACKDROP_CLASSES = 'absolute inset-0 bg-dm-bg-void/80 backdrop-blur-sm';
const CONTAINER_CLASSES =
  'relative flex h-[90vh] w-full max-w-4xl flex-col rounded-xl border dm-bg-elevated dm-border-strong dm-shadow-2xl';

const HEADER_CLASSES = 'flex shrink-0 items-center justify-between border-b px-6 py-4';
const INPUT_WRAPPER_CLASSES = 'relative w-full';
const RESULTS_CLASSES = 'flex-1 overflow-hidden flex';

const LIST_CLASSES = 'w-96 shrink-0 border-r border-subtle overflow-y-auto';
const PREVIEW_CLASSES = 'flex-1 overflow-y-auto p-6';

const EMPTY_CLASSES = 'flex flex-col items-center justify-center py-20 text-center';

const QUICK_ACTION_CLASSES = 'space-y-2';
const RESULT_ITEM_CLASSES =
  'flex cursor-pointer items-start gap-3 rounded-md border border-transparent p-3 transition-colors hover:bg-interactive hover:border-gold/50';
const RESULT_ITEM_ACTIVE_CLASSES =
  'flex cursor-pointer items-start gap-3 rounded-md border border-gold bg-gold/10 p-3';

const QUICK_ACTION_ITEM_CLASSES =
  'flex w-full cursor-pointer items-center gap-3 rounded-md border border-transparent px-4 py-2.5 text-left transition-colors hover:bg-interactive hover:border-gold/50';

const SEARCH_FILTERS: { id: SearchFilter; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'npcs', label: 'NPCs' },
  { id: 'locations', label: 'Lugares' },
  { id: 'characters', label: 'Fichas' },
  { id: 'quests', label: 'Missões' },
  { id: 'narrations', label: 'Narrações' },
  { id: 'maps', label: 'Mapas' },
];

const QUICK_ACTIONS: {
  id: string;
  label: string;
  icon: string;
  tabId: string;
}[] = [
  { id: 'dashboard', label: 'Visão Geral', icon: 'game-icons:castle', tabId: 'dashboard' },
  { id: 'narrations', label: 'Narrações', icon: 'game-icons:node-tree', tabId: 'narrations' },
  { id: 'spreadsheets', label: 'Planilhas', icon: 'tabler:table', tabId: 'spreadsheets' },
  { id: 'quests', label: 'Missões', icon: 'game-icons:quest-flag', tabId: 'quests' },
  { id: 'sheets', label: 'Fichas', icon: 'game-icons:character', tabId: 'sheets' },
  { id: 'world-map', label: 'Mapa Mundi', icon: 'game-icons:world', tabId: 'world-map' },
  { id: 'npcs', label: 'NPCs', icon: 'game-icons:hooded-figure', tabId: 'npcs' },
  {
    id: 'current-battle',
    label: 'Batalha Atual',
    icon: 'game-icons:crossed-swords',
    tabId: 'current-battle',
  },
  {
    id: 'spectator-view',
    label: 'Visão do Espectador',
    icon: 'tabler:device-tv',
    tabId: 'spectator-view',
  },
  { id: 'create-sheet', label: 'Nova Ficha', icon: 'game-icons:add-user', tabId: 'sheets' },
  { id: 'create-npc', label: 'Novo NPC', icon: 'game-icons:add-user', tabId: 'npcs' },
  { id: 'create-quest', label: 'Nova Missão', icon: 'game-icons:add-quest', tabId: 'quests' },
  { id: 'backup', label: 'Backup Manual', icon: 'game-icons:save', tabId: 'general-settings' },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  activeCampaignId: string | null;
}

export function CommandPalette({ open, onClose, activeCampaignId }: CommandPaletteProps) {
  const { navigateToEntity } = useLayoutStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [results, setResults] = useState<SearchResultDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isQuickActionsMode = query.trim() === '' || query.trim().startsWith('>');

  // Debounce para busca semântica
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);

    if (!isQuickActionsMode && query.trim().length > 0 && activeCampaignId) {
      const timer = setTimeout(async () => {
        setIsSearching(true);
        try {
          const filters = filter === 'all' ? undefined : SEARCH_FILTER_CONTENT_TYPES_VALUE[filter];
          const response = await globalSearch({
            campaign_id: activeCampaignId,
            query,
            ...(filters ? { entity_filters: filters } : {}),
            limit: 20,
          });
          setResults(response.results);
          setSelectedIndex(0);
        } catch (err) {
          console.error('Erro na busca:', err);
          setResults([]);
        } finally {
          setIsSearching(false);
        }
      }, 120);
      setDebounceTimer(timer);
    } else {
      setResults([]);
      setSelectedIndex(-1);
      setIsSearching(false);
    }

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [query, filter, activeCampaignId, debounceTimer, isQuickActionsMode]);

  // Reset selection quando query muda
  useEffect(() => {
    setSelectedIndex(-1);
  }, [query]);

  // Fecha com Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setSelectedIndex(-1);
  };

  const handleQuickAction = useCallback(
    (index: number) => {
      const action = QUICK_ACTIONS[index];
      if (!action) return;

      const tabId = action.tabId;
      let entityType: FocusTarget['entityType'] = null;
      const entityId: FocusTarget['entityId'] = null;

      if (action.id === 'create-sheet') entityType = 'character';
      if (action.id === 'create-npc') entityType = 'npc';
      if (action.id === 'create-quest') entityType = 'quest';

      const target: FocusTarget = {
        tabId,
        entityType,
        entityId,
        openDrawer: entityType !== null,
      };

      navigateToEntity(target);
      onClose();
    },
    [navigateToEntity, onClose]
  );

  const handleSelectResult = useCallback(
    (result: SearchResultDto, openDrawer = false) => {
      const target: FocusTarget = {
        tabId:
          result.content_type === 'map'
            ? 'grids'
            : result.content_type === 'npc'
              ? 'npcs'
              : result.content_type === 'location'
                ? 'locations'
                : result.content_type === 'quest'
                  ? 'quests'
                  : result.content_type === 'narration'
                    ? 'narrations'
                    : 'sheets',
        entityType: result.content_type as FocusTarget['entityType'],
        entityId: result.entity_id,
        openDrawer,
      };

      navigateToEntity(target);
      onClose();
    },
    [navigateToEntity, onClose]
  );

  // Navegação por teclado nos resultados
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (isQuickActionsMode) {
          handleQuickAction(selectedIndex);
        } else if (results[selectedIndex]) {
          handleSelectResult(results[selectedIndex], e.shiftKey);
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, results, selectedIndex, isQuickActionsMode, handleQuickAction, handleSelectResult]);

  const handleFilterChange = (nextFilter: SearchFilter) => {
    setFilter(nextFilter);
    setSelectedIndex(-1);
    setQuery('');
  };

  const activeResult = results[selectedIndex] ?? null;

  if (!open) return null;

  return (
    <div className={MODAL_CLASSES} onClick={(e) => e.stopPropagation()}>
      <div className={BACKDROP_CLASSES} onClick={onClose} />
      <div className={CONTAINER_CLASSES}>
        {/* Header */}
        <div className={HEADER_CLASSES}>
          <div className="flex items-center gap-2">
            <RpgIcon name="lucide:search" size="md" variant="glow-gold" />
            <h3 className="dm-font-display dm-text-base dm-text-primary">Comando</h3>
          </div>
          <div className="dm-text-muted text-xs">
            Ctrl+K • ↑↓ navegar • Enter abrir • Esc fechar
          </div>
        </div>

        {/* Input de busca */}
        <div className="px-6 py-3">
          <div className={INPUT_WRAPPER_CLASSES}>
            <RpgIcon
              name="lucide:search"
              size="xs"
              className="dm-text-muted absolute left-3 top-1/2 -mt-1.5"
            />
            <Input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={handleInputChange}
              placeholder="Digite para buscar… ou &gt; para ações rápidas"
              className="pl-10"
            />
          </div>
          {isSearching && (
            <div className="absolute right-3 top-3">
              <RpgIcon name="lucide:loader" size="xs" spin className="dm-text-muted" />
            </div>
          )}
        </div>

        {/* Filtros rápidos (apenas modo busca) */}
        {!isQuickActionsMode && (
          <div className="px-6 py-2">
            <div className="flex gap-2 overflow-x-auto">
              {SEARCH_FILTERS.map((f) => {
                const isActive = filter === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => handleFilterChange(f.id)}
                    className={[
                      'rounded-md px-3 py-1 text-xs transition-colors',
                      isActive
                        ? 'bg-gold/20 text-gold border-gold/50 border'
                        : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50',
                    ].join('')}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Resultados / Ações rápidas */}
        <div className={RESULTS_CLASSES}>
          {/* Lista esquerda */}
          <div className={LIST_CLASSES}>
            {isQuickActionsMode ? (
              <div className={QUICK_ACTION_CLASSES}>
                {QUICK_ACTIONS.map((action, i) => (
                  <button
                    key={action.id}
                    onClick={() => handleQuickAction(i)}
                    className={[
                      QUICK_ACTION_ITEM_CLASSES,
                      selectedIndex === i ? 'bg-gold/10 border-gold/50' : '',
                    ].join('')}
                  >
                    <RpgIcon name={action.icon} size="xs" variant="default" />
                    <span className="dm-text-sm dm-font-ui">{action.label}</span>
                  </button>
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className={EMPTY_CLASSES}>
                <div className="dm-bg-slate dm-border-subtle mb-4 flex h-12 w-12 items-center justify-center rounded-full border">
                  <RpgIcon name="lucide:search" size="sm" variant="default" />
                </div>
                <p className="dm-font-display dm-text-sm dm-text-primary">Nenhum resultado</p>
                <p className="dm-text-xs dm-text-muted">
                  Tente outro termo ou use &gt; para ações rápidas
                </p>
              </div>
            ) : (
              <div className="py-2">
                {results.map((result, i) => {
                  const isActive = i === selectedIndex;
                  const icon = SEARCH_ICONS_VALUE[result.content_type] ?? 'lucide:file';
                  const contentTypeLabel =
                    result.content_type.charAt(0).toUpperCase() + result.content_type.slice(1);
                  return (
                    <button
                      key={result.entity_id}
                      onClick={() => handleSelectResult(result)}
                      className={[
                        RESULT_ITEM_CLASSES,
                        isActive ? RESULT_ITEM_ACTIVE_CLASSES : '',
                      ].join('')}
                    >
                      <div className="shrink-0">
                        <RpgIcon name={icon} size="sm" variant="default" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="dm-font-ui dm-text-sm dm-text-primary truncate">
                          {result.title}
                        </div>
                        <div className="dm-text-xs dm-text-muted truncate">
                          {contentTypeLabel} • {result.campaign_id.slice(0, 8)}…
                        </div>
                        <div className="dm-font-mono dm-text-xs dm-text-secondary mt-0.5">
                          {result.snippet.replace(/<mark>/g, '').replace(/<\/mark>/g, '')}
                        </div>
                      </div>
                      <Badge variant="slate" className="dm-text-[10px] ml-auto shrink-0">
                        {contentTypeLabel}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Preview direito (apenas em modo busca com resultado selecionado) */}
          {!isQuickActionsMode && activeResult && results.length > 0 ? (
            <div className={PREVIEW_CLASSES}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <RpgIcon
                    name={SEARCH_ICONS_VALUE[activeResult.content_type] ?? 'lucide:file'}
                    size="md"
                    variant="glow-gold"
                  />
                  <span className="dm-font-display dm-text-base dm-text-primary ml-2">
                    {activeResult.title}
                  </span>
                </div>
                <Badge variant="slate">{activeResult.content_type}</Badge>
              </div>
              <div className="dm-bg-slate border-subtle rounded-md border p-4">
                <p className="dm-text-sm dm-text-primary">{activeResult.snippet}</p>
              </div>
              <div className="dm-text-xs dm-text-muted mt-4 flex items-center gap-2">
                <span>Entidade: {activeResult.entity_id.slice(0, 8)}…</span>
                <span>Campanha: {activeResult.campaign_id.slice(0, 8)}…</span>
                <span>Relevância: {activeResult.bm25_score.toFixed(2)}</span>
              </div>
              <div className="mt-6">
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={() => handleSelectResult(activeResult)}
                >
                  Abrir Entidade
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
