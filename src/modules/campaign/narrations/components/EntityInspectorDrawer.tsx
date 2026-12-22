/* ============================================================================
   DungeonMaster — EntityInspectorDrawer (Passo 11/50)
   Drawer lateral deslizante com detalhes completos de uma entidade vinculada
   ao canvas. Permite visualizar informações completas sem sair do canvas.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Drawer } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { useNarrationStore } from '../store';
import type { HydratedEntitySummary } from '../types';

interface EntityInspectorDrawerProps {
  entityType: string;
  entityId: string;
  isOpen: boolean;
  onClose: () => void;
  onOpenInDedicatedTab: (tabId: string, entityId: string) => void;
}

export function EntityInspectorDrawer({
  entityType,
  entityId,
  isOpen,
  onClose,
  onOpenInDedicatedTab,
}: EntityInspectorDrawerProps) {
  const { hydratedEntities } = useNarrationStore();
  const [entity, setEntity] = useState<HydratedEntitySummary | null>(null);

  const entityKey = `${entityType}:${entityId}`;

  useEffect(() => {
    setEntity(hydratedEntities.get(entityKey) ?? null);
  }, [entityKey, hydratedEntities]);

  const handleOpenInTab = useCallback(() => {
    // Mapear tipo de entidade para ID de aba
    const tabMap: Record<string, string> = {
      NPC: 'npcs',
      SHEET: 'sheets',
      LOCATION: 'locations',
      QUEST: 'quests',
      MAP: 'world-map',
      GRID: 'grids',
    };
    const tabId = tabMap[entityType];
    if (tabId) {
      onOpenInDedicatedTab(tabId, entityId);
    }
    onClose();
  }, [entityType, entityId, onOpenInDedicatedTab, onClose]);

  if (!isOpen) return null;

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      title={`Inspecionar: ${entity?.title || 'Entidade'}`}
      side="right"
      width="w-96"
    >
      {!entity ? (
        <div className="dm-text-xs dm-text-muted flex items-center justify-center py-10">
          Carregando detalhes da entidade…
        </div>
      ) : (
        <div className="space-y-5">
          {/* Cabeçalho da entidade */}
          <div className="flex items-start gap-4">
            <div className="shrink-0">
              <RpgIcon
                name={
                  entityType === 'NPC'
                    ? 'game-icons:hooded-figure'
                    : entityType === 'SHEET'
                      ? 'game-icons:character'
                      : entityType === 'LOCATION'
                        ? 'game-icons:village'
                        : entityType === 'QUEST'
                          ? 'game-icons:quest-flag'
                          : entityType === 'MAP'
                            ? 'game-icons:world'
                            : 'game-icons:grid-pattern'
                }
                size="lg"
                variant="glow-gold"
              />
            </div>
            <div className="flex-1">
              <div className="dm-font-display dm-text-lg dm-text-primary">{entity.title}</div>
              <div className="dm-text-xs dm-text-muted mt-1">
                {entity.entity_type} • {entity.entity_id.slice(0, 8)}…
              </div>
              {entity.status && (
                <Badge
                  variant={
                    entity.status === 'alive'
                      ? 'emerald'
                      : entity.status === 'dead'
                        ? 'crimson'
                        : entity.status === 'ACTIVE'
                          ? 'gold'
                          : entity.status === 'COMPLETED'
                            ? 'emerald'
                            : 'slate'
                  }
                  className="dm-text-xs mt-1"
                >
                  {entity.status}
                </Badge>
              )}
              {entity.is_deleted && (
                <Badge variant="crimson" className="dm-text-xs mt-1">
                  Entidade removida
                </Badge>
              )}
            </div>
          </div>

          {/* Conteúdo específico por tipo */}
          <div className="dm-bg-slate border-subtle rounded-lg border p-4">
            <h5 className="dm-text-xs dm-font-mono dm-text-secondary mb-2">Detalhes</h5>
            {entity.entity_type === 'NPC' ||
              (entity.entity_type === 'SHEET' && (
                <>
                  <div className="mb-3 grid grid-cols-2 gap-3">
                    <div className="dm-text-xs">
                      <span className="dm-text-muted">Jogador:</span>
                      <div className="dm-text-sm">{entity.extra.player_name ?? '—'}</div>
                    </div>
                    <div className="dm-text-xs">
                      <span className="dm-text-muted">Local:</span>
                      <div className="dm-text-sm">
                        {entity.extra.home_location_id ? 'Definido' : 'Não definido'}
                      </div>
                    </div>
                  </div>
                  <div className="dm-text-xs dm-text-muted">
                    Traços de personalidade e motivações estão disponíveis na aba de NPCs.
                  </div>
                </>
              ))}
            {entity.entity_type === 'LOCATION' && (
              <>
                <div className="mb-3">
                  <span className="dm-text-xs dm-text-muted">Tipo de lugar:</span>
                  <div className="dm-text-sm">{entity.extra.location_type ?? 'genérico'}</div>
                </div>
                <div className="mb-3">
                  <span className="dm-text-xs dm-text-muted">Governo/Economia:</span>
                  <div className="dm-text-sm">
                    {entity.extra.government_economy ?? 'Não definido'}
                  </div>
                </div>
                <div className="mb-3">
                  <span className="dm-text-xs dm-text-muted">Narração de chegada:</span>
                  <div className="dm-text-sm dm-text-italic">
                    {entity.extra.arrival_narration ?? 'Não definida'}
                  </div>
                </div>
              </>
            )}
            {entity.entity_type === 'QUEST' && (
              <>
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div className="dm-text-xs">
                    <span className="dm-text-muted">Prioridade:</span>
                    <div className="dm-text-sm">{entity.extra.priority ?? 0}</div>
                  </div>
                  <div className="dm-text-xs">
                    <span className="dm-text-muted">Dificuldade:</span>
                    <div className="dm-text-sm">{entity.extra.difficulty ?? 0}</div>
                  </div>
                </div>
                <div className="mb-3">
                  <span className="dm-text-xs dm-text-muted">Objetivos:</span>
                  <div className="dm-text-sm">{entity.extra.objectives_count ?? 0}</div>
                </div>
                {entity.extra.positive_consequences && (
                  <div className="mb-2">
                    <span className="dm-text-xs dm-text-emerald">Consequências positivas:</span>
                    <div className="dm-text-sm dm-text-emerald/80">
                      {entity.extra.positive_consequences}
                    </div>
                  </div>
                )}
                {entity.extra.negative_consequences && (
                  <div className="mb-2">
                    <span className="dm-text-xs dm-text-crimson">Consequências negativas:</span>
                    <div className="dm-text-sm dm-text-crimson/80">
                      {entity.extra.negative_consequences}
                    </div>
                  </div>
                )}
              </>
            )}
            {entity.entity_type === 'MAP' ||
              (entity.entity_type === 'GRID' && (
                <>
                  <div className="mb-3 grid grid-cols-2 gap-3">
                    <div className="dm-text-xs">
                      <span className="dm-text-muted">Tipo:</span>
                      <div className="dm-text-sm">{entity.extra.map_type ?? '—'}</div>
                    </div>
                    <div className="dm-text-xs">
                      <span className="dm-text-muted">Dimensões:</span>
                      <div className="dm-text-sm">
                        {entity.extra.width_px ?? 0} × {entity.extra.height_px ?? 0} px
                      </div>
                    </div>
                  </div>
                  <p className="dm-text-xs dm-text-muted">
                    Use o botão abaixo para abrir este mapa na aba correspondente.
                  </p>
                </>
              ))}
          </div>

          {/* Ações */}
          <div className="flex gap-2">
            <Button
              variant="primary-gold"
              size="sm"
              onClick={handleOpenInTab}
              leftIcon="🔗"
              disabled={entity?.is_deleted}
            >
              Abrir na aba dedicada
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
