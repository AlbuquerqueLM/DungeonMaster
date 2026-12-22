/* ============================================================================
   DungeonMaster — EntitySidebar (Passo 11/50)
   Gaveta lateral de acervo dentro da aba Narrações. Permite buscar e arrastar
   entidades (NPCs, Lugares, Missões, Fichas, Mapas/Grids) para o canvas.
   ============================================================================ */

import { useEffect, useState } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { EmptyState } from '@shared/components/ui';
import { useNarrationStore } from '../store';
import type { EntityType, HydratedEntitySummary } from '../types';

const ENTITY_SECTIONS: {
  id: EntityType;
  label: string;
  icon: string;
}[] = [
  { id: 'npc' as EntityType, label: 'NPCs', icon: 'game-icons:hooded-figure' },
  { id: 'character' as EntityType, label: 'Fichas', icon: 'game-icons:character' },
  { id: 'location' as EntityType, label: 'Lugares', icon: 'game-icons:village' },
  { id: 'quest' as EntityType, label: 'Missões', icon: 'game-icons:quest-flag' },
  { id: 'map' as EntityType, label: 'Mapas', icon: 'game-icons:world' },
  { id: 'map' as EntityType, label: 'Grids', icon: 'game-icons:grid-pattern' },
];

interface SearchHit {
  id: string;
  entity_type: string;
  entity_id: string;
  title: string;
  [key: string]: any;
}

interface EntitySidebarProps {
  campaignId: string;
  isOpen: boolean;
  onClose: () => void;
  onAddEntity: (entityType: EntityType, entityId: string) => void;
}

export function EntitySidebar({
  campaignId,
  isOpen,
  onClose,
  onAddEntity,
}: EntitySidebarProps) {
  const { hydrateEntities, setHydratedEntities } = useNarrationStore();
  const [activeSection, setActiveSection] = useState<EntityType>('NPC');
  const [searchQuery, setSearchQuery] = useState('');
  const [allEntities, setAllEntities] = useState<HydratedEntitySummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadAllEntities = async () => {
    setIsLoading(true);
    try {
      const refs: Array<{ entity_type: EntityType; entity_id: string }> = [];

      const sheets = await fetchEntitiesFromDb('character_sheets', campaignId);
      sheets.forEach((s) =>
        refs.push({
          entity_type: s.is_npc ? 'NPC' : 'SHEET',
          entity_id: s.id,
        })
      );

      const locations = await fetchEntitiesFromDb('locations', campaignId);
      locations.forEach((l) =>
        refs.push({ entity_type: 'LOCATION', entity_id: l.id })
      );

      const quests = await fetchEntitiesFromDb('quests', campaignId);
      quests.forEach((q) => refs.push({ entity_type: 'QUEST', entity_id: q.id }));

      const maps = await fetchEntitiesFromDb('maps', campaignId);
      maps.forEach((m) =>
        refs.push({
          entity_type: m.map_type === 'TACTICAL_GRID' ? 'GRID' : 'MAP',
          entity_id: m.id,
        })
      );

      if (refs.length > 0) {
        await hydrateEntities(refs);
      }
    } catch (err) {
      console.error('Erro ao carregar entidades:', err);
    } finally {
      setIsLoading(false);
    }
  };

  async function fetchEntitiesFromDb(table: string, campaignId: string): Promise<SearchHit[]> {
    try {
      const { globalSearch } = await import('@core/search');
      const response = await globalSearch({
        campaign_id: campaignId,
        query: '',
        entity_filters: [table],
        limit: 100,
      });
      return response.results.map((r) => ({
        id: r.entity_id,
        entity_type: r.content_type,
        entity_id: r.entity_id,
        title: r.title,
      }));
    } catch {
      return [];
    }
  }

  useEffect(() => {
    if (!isOpen || !campaignId) return;
    loadAllEntities();
  }, [isOpen, campaignId, loadAllEntities]);

  const filteredEntities = allEntities.filter(
    (e) =>
      e.entity_type === activeSection &&
      (!searchQuery ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDragStart = (entityType: EntityType, entityId: string) => {
    const dragData = { entity_type: entityType, entity_id: entityId };
    window.dispatchEvent(
      new CustomEvent('dm-entity-drag-start', { detail: dragData })
    );
  };

  const handleAddEntityClick = (entityType: EntityType, entityId: string) => {
    onAddEntity(entityType, entityId);
  };

  if (!isOpen) return null;

  // Pre-render entity items as separate JSX
  const entityItems = filteredEntities.map((entity) => {
    const isDeleted = entity.is_deleted;
    return (
      <div
        key={`${entity.entity_type}:${entity.entity_id}`}
        onMouseDown={(e) => {
          e.preventDefault();
          handleDragStart(entity.entity_type, entity.entity_id);
        }}
        onClick={() => handleAddEntityClick(entity.entity_type, entity.entity_id)}
        className={[
          'flex items-center gap-2 rounded-md border p-2 transition-colors text-sm cursor-pointer',
          isDeleted
            ? 'dm-bg-crimson/5 dm-border-crimson/30 border-crimson/50'
            : 'dm-bg-slate dm-border-subtle border-transparent hover:bg-interactive/50 hover:border-gold/50',
        ].join('')}
      >
        <RpgIcon
          name={
            ENTITY_SECTIONS.find((s) => s.id === entity.entity_type)
              ?.icon ?? 'game-icons:tag'
          }
          size="xs"
          variant="default"
        />
        <div className="flex-1 min-w-0">
          <div className="dm-text-xs dm-font-ui dm-text-primary truncate">
            {entity.title}
          </div>
          <div className="dm-text-[10px] dm-text-muted truncate">
            {entity.subtitle ?? ''}
          </div>
        </div>
        <Badge
          variant={entity.is_deleted ? 'crimson' : 'slate'}
          className="dm-text-[10px]"
        >
          {entity.is_deleted ? 'Removida' : entity.status ?? ''}
        </Badge>
      </div>
    );
  });

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 flex h-full flex-col dm-bg-elevated dm-border-l border border-subtle shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Cabeçalho */}
      <div className="dm-bg-obsidian dm-border-subtle border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RpgIcon name="game-icons:library" size="sm" variant="default" />
          <h3 className="dm-font-display dm-text-sm dm-text-primary">
            Acervo de Entidades
          </h3>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          ✕
        </Button>
      </div>

      {/* Busca e seções */}
      <div className="p-3 space-y-3">
        <div className="relative">
          <RpgIcon name="lucide:search" size="xs" className="absolute left-2.5 top-2.5 dm-text-muted" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar entidades…"
            className="pl-8 text-xs"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto pb-1">
          {ENTITY_SECTIONS.map((section) => {
            const isActive = activeSection === section.id;
            const count = allEntities.filter((e) => e.entity_type === section.id).length;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={[
                  'flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-gold/20 border-gold/50 text-gold'
                    : 'dm-text-muted hover:dm-text-primary hover:bg-interactive/50 border-transparent',
                ].join('')}
              >
                <RpgIcon name={section.icon} size="xs" variant="default" />
                <span className="truncate">{section.label}</span>
                <span className="dm-text-[10px] dm-text-muted opacity-50">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Lista de entidades */}
        <div className="max-h-[60vh] overflow-y-auto space-y-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-4 dm-text-xs dm-text-muted">
              Carregando entidades…
            </div>
          ) : filteredEntities.length === 0 ? (
            <EmptyState
              icon="📭"
              title="Nenhuma entidade encontrada"
              description="Crie NPCs, lugares, missões ou mapas primeiro."
              className="p-2"
            />
          ) : (
            entityItems
          )}
        </div>
      </div>

      {/* Instruções de uso */}
      <div className="mt-auto p-3 border-t border-subtle">
        <div className="dm-bg-slate/30 rounded-md border border-subtle/50 p-2">
          <p className="dm-text-[10px] dm-text-muted mb-1">Como usar:</p>
          <ul className="dm-text-[10px] dm-text-muted space-y-1 list-disc list-inside">
            <li>Arraste uma entidade para o canvas</li>
            <li>Ou clique para adicionar rapidamente</li>
            <li>Clique no card para inspecionar detalhes</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
