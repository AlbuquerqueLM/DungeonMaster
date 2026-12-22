/* ============================================================================
   DungeonMaster — NarrationEntityEmbedNode (Passo 11/50)
   Nó customizado do React Flow para entidades embutidas (NPC, Lugar, Missão,
   Mapa, Grid) no canvas de narração. Renderiza dados vivos do sistema com
   design polimórfico por tipo de entidade.
   ============================================================================ */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { RpgIcon } from '@shared/components/icons';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { Drawer } from '@shared/components/ui';
import type {
  NarrationCanvasNode,
  EntityType,
  HydratedEntitySummary,
  NarrationEntityEmbedData,
} from '../types';
import { useNarrationStore } from '../store';

const MIN_WIDTH = 220;
const MIN_HEIGHT = 140;

const ENTITY_TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  SHEET: { label: 'Ficha', icon: 'game-icons:character', color: '#6366F1' },
  NPC: { label: 'NPC', icon: 'game-icons:hooded-figure', color: '#DC2626' },
  LOCATION: { label: 'Lugar', icon: 'game-icons:village', color: '#10B981' },
  QUEST: { label: 'Missão', icon: 'game-icons:quest-flag', color: '#D4AF37' },
  MAP: { label: 'Mapa', icon: 'game-icons:world', color: '#6366F1' },
  GRID: { label: 'Grid', icon: 'game-icons:grid-pattern', color: '#6366F1' },
};

interface NarrationEntityEmbedNodeProps {
  id: string;
  data: NarrationEntityEmbedData;
  width: number;
  height: number;
  selected: boolean;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<NarrationCanvasNode>) => void;
  onSelect: (id: string) => void;
}

export function NarrationEntityEmbedNode({
  id,
  data,
  width,
  height,
  selected,
  onDelete,
  onUpdate,
  onSelect,
}: NarrationEntityEmbedNodeProps) {
  const { hydratedEntities, setHydratedEntities, hydrateEntities } = useNarrationStore();
  const [isInspecting, setIsInspecting] = useState(data.is_inspecting);
  const [isHovered, setIsHovered] = useState(false);
  const [nodeWidth, setNodeWidth] = useState(width);
  const [nodeHeight, setNodeHeight] = useState(height);

  const entityKey = `${data.entity_type}:${data.entity_id}`;
  const entity = hydratedEntities.get(entityKey);
  const config =
    ENTITY_TYPE_CONFIG[data.entity_type] ?? {
      label: 'Entidade',
      icon: 'game-icons:tag',
      color: '#6B7280',
    };

  const hydrateEntity = useCallback(async () => {
    await hydrateEntities([{ entity_type: data.entity_type, entity_id: data.entity_id }]);
  }, [data.entity_type, data.entity_id, hydrateEntities]);

  useEffect(() => {
    if (!entity && data.entity_id) {
      hydrateEntity();
    }
  }, [data.entity_id, data.entity_type, hydrateEntity, entity]);

  const handleInspect = useCallback(() => {
    setIsInspecting(true);
    onUpdate(id, { data: { ...data, is_inspecting: true } });
  }, [id, data, onUpdate]);

  const handleCloseInspect = useCallback(() => {
    setIsInspecting(false);
    onUpdate(id, { data: { ...data, is_inspecting: false } });
  }, [id, data, onUpdate]);

  const handleRefresh = useCallback(() => {
    hydrateEntity();
  }, [hydrateEntity]);

  const handleDelete = useCallback(() => {
    onDelete(id);
  }, [id, onDelete]);

  const toggleSelection = useCallback(() => {
    onSelect(id);
  }, [id, onSelect]);

  const handleResize = useCallback(
    (newWidth: number, newHeight: number) => {
      setNodeWidth(Math.max(MIN_WIDTH, newWidth));
      setNodeHeight(Math.max(MIN_HEIGHT, newHeight));
      onUpdate(id, {
        width: Math.max(MIN_WIDTH, newWidth),
        height: Math.max(MIN_HEIGHT, newHeight),
      });
    },
    [id, onUpdate]
  );

  // Conteúdo específico por tipo de entidade
  const renderEntityContent = (): JSX.Element => {
    if (!entity) return <div className="dm-text-xs dm-text-muted text-center py-4">Carregando…</div>;
    if (entity.is_deleted) {
      return (
        <div className="flex flex-col items-center justify-center py-4">
          <div className="dm-bg-crimson/10 dm-border-crimson/20 border border-crimson/50 rounded-lg p-4 text-center">
            <RpgIcon name="game-icons:alert" size="lg" variant="glow-crimson" />
            <p className="dm-text-xs dm-text-crimson mt-2 font-medium">
              Entidade removida do acervo
            </p>
          </div>
        </div>
      );
    }

    switch (data.entity_type) {
      case 'NPC':
      case 'SHEET':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="dm-text-xs dm-font-mono dm-text-muted">
                {String(entity.extra.player_name ?? 'Sem jogador')}
              </span>
              <Badge
                variant={entity.status === 'alive' ? 'emerald' : 'crimson'}
                className="dm-text-xs"
              >
                {entity.status ?? 'desconhecido'}
              </Badge>
            </div>
            <div className="dm-text-xs dm-text-muted">
              {entity.extra.home_location_id ? 'Vinculado a um lugar' : 'Sem local definido'}
            </div>
          </div>
        );
      case 'LOCATION':
        return (
          <div className="space-y-3">
            <div className="dm-text-xs dm-font-mono dm-text-muted">
              {String(entity.extra.location_type ?? 'generic')}
            </div>
            <div className="dm-text-xs dm-text-muted line-clamp-2">
              {String(entity.extra.government_economy ?? 'Sem definição de governo/economia')}
            </div>
            <div className="dm-text-xs dm-text-muted line-clamp-2">
              {String(entity.extra.arrival_narration ?? 'Sem narração de chegada')}
            </div>
          </div>
        );
      case 'QUEST':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge
                variant={
                  entity.status === 'ACTIVE'
                    ? 'gold'
                    : entity.status === 'COMPLETED'
                      ? 'emerald'
                      : 'slate'
                }
                className="dm-text-xs"
              >
                {entity.status}
              </Badge>
              <span className="dm-text-xs dm-font-mono dm-text-muted">
                Prioridade {Number(entity.extra.priority ?? 0)}
              </span>
            </div>
            <div className="dm-text-xs dm-text-muted">
              Objetivos: {Number(entity.extra.objectives_count ?? 0)}
            </div>
          </div>
        );
      case 'MAP':
      case 'GRID':
        return (
          <div className="space-y-3">
            <div className="dm-text-xs dm-font-mono dm-text-muted">
              {String(entity.extra.map_type ?? 'desconhecido')}
            </div>
            <div className="dm-text-xs dm-text-muted">
              {Number(entity.extra.width_px ?? 0)} × {Number(entity.extra.height_px ?? 0)} px
            </div>
          </div>
        );
      default:
        return <div className="dm-text-xs dm-text-muted text-center py-4">Tipo não suportado</div>;
    }
  };

  const cardStyle = {
    borderColor: config.color,
    borderWidth: selected ? 2 : 1,
    borderRadius: 8,
    backgroundColor: entity?.is_deleted
      ? 'rgba(220, 38, 38, 0.05)'
      : selected
        ? `rgba(${
            config.color === '#D4AF37'
              ? '212,175,55'
              : config.color === '#DC2626'
                ? '220,38,38'
                : config.color === '#10B981'
                  ? '16,185,129'
                  : '99,102,241'
          },0.1)`
        : 'transparent',
  };

  return (
    <div
      className="relative group"
      style={{
        width: nodeWidth,
        height: nodeHeight,
        border: `${cardStyle.borderWidth}px solid ${cardStyle.borderColor}`,
        borderRadius: cardStyle.borderRadius,
        backgroundColor: cardStyle.backgroundColor,
        transition: 'all 0.2s ease',
        boxShadow: selected
          ? `0 0 20px ${config.color}40`
          : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={toggleSelection}
    >
      {/* Cabeçalho da entidade */}
      <div
        className="flex items-center justify-between border-b px-3 py-2"
        style={{ backgroundColor: 'rgba(0,0,0,0.3)', cursor: 'move' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="shrink-0">
            <RpgIcon name={config.icon} size="xs" variant="default" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="dm-text-xs dm-font-ui dm-text-primary truncate font-bold">
              {entity?.title || data.title}
            </div>
            {entity?.subtitle && (
              <div className="dm-text-[10px] dm-text-muted truncate">
                {entity.subtitle}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Badge
              variant={
                entity?.status === 'alive'
                  ? 'emerald'
                  : entity?.status === 'dead'
                    ? 'crimson'
                    : 'slate'
              }
              className="dm-text-[10px]"
            >
              {entity?.status ?? '—'}
            </Badge>
            {selected && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete();
                }}
                className="p-1"
              >
                ✕
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Conteúdo da entidade */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-3">
          {renderEntityContent()}
        </div>
        {/* Barra de ações inferior */}
        <div className="border-t border-subtle/50 px-3 py-2 flex items-center justify-between bg-gray-900/30">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              className="p-1"
              title="Atualizar dados"
            >
              ↻
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleInspect}
              className="p-1"
              title="Inspecionar entidade"
            >
              🔍
            </Button>
          </div>
          {entity?.is_deleted && (
            <span className="dm-text-[10px] dm-text-crimson">Removida</span>
          )}
        </div>
      </div>

      {/* Alça de redimensionamento (apenas quando selecionado) */}
      {selected && (
        <div className="absolute -bottom-1 -right-1 w-4 h-4 cursor-se-resize">
          <div className="w-full h-full border-t border-r border-gray-500/50" />
        </div>
      )}
      {/* Handles de conexão */}
      <Handle type="target" position={Position.Top} id="top" className="z-10" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="z-10" />
      <Handle type="target" position={Position.Left} id="left" className="z-10" />
      <Handle type="source" position={Position.Right} id="right" className="z-10" />

      {/* Drawer de inspeção da entidade */}
      {isInspecting && (
        <Drawer
          open={isInspecting}
          onClose={handleCloseInspect}
          title={`Entidade: ${entity?.title || data.title}`}
          side="right"
          width="w-96"
        >
          <div className="space-y-4">
            <div>
              <h4 className="dm-font-display dm-text-sm dm-text-primary mb-1">
                Detalhes da Entidade
              </h4>
              <div className="dm-text-xs dm-text-muted">
                Tipo: {data.entity_type} • ID: {data.entity_id.slice(0, 8)}…
              </div>
            </div>
            <div className="dm-bg-slate rounded-md border border-subtle p-3">
              <h5 className="dm-text-xs dm-font-mono dm-text-secondary mb-2">
                Dados brutos
              </h5>
              <pre className="dm-text-[10px] dm-font-mono dm-text-secondary overflow-auto max-h-40">
                {JSON.stringify(entity?.extra ?? {}, null, 2)}
              </pre>
            </div>
          </div>

          {/* Ações */}
          <div className="flex gap-2">
            <Button
              variant="primary-gold"
              size="sm"
              onClick={() => {
                const tabMap: Record<string, string> = {
                  NPC: 'npcs',
                  SHEET: 'sheets',
                  LOCATION: 'locations',
                  QUEST: 'quests',
                  MAP: 'world-map',
                  GRID: 'grids',
                };
                const tabId = tabMap[data.entity_type];
                if (tabId) {
                  window.dispatchEvent(
                    new CustomEvent('dm-navigate-to-entity', {
                      detail: { tabId, entityId: data.entity_id },
                    })
                  );
                }
                handleCloseInspect();
              }}
              leftIcon="🔗"
              disabled={entity?.is_deleted}
            >
              Abrir na aba dedicada
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCloseInspect}>
              Fechar
            </Button>
          </div>
        </Drawer>
      )}
    </div>
  );
}
