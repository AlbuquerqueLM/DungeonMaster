/* ============================================================================
   DungeonMaster — LocationTreeBrowser (Passo 20/50)
   Navegador hierárquico expansível/colapsável de lugares da campanha, com
   busca instantânea, filtro por tipo de lugar e ícones RPG por tipo.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useLocationStore } from '../store';
import { Input, Select } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import type { LocationTreeNode, LocationType } from '../types';

interface LocationTreeBrowserProps {
  className?: string;
}

const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  CONTINENTE: 'Continente',
  REINO_NACAO: 'Reino / Nação',
  CIDADE: 'Cidade',
  VILA: 'Vila',
  MASMORRA_RUINA: 'Masmorra / Ruína',
  ESTABELECIMENTO_TAVERNA: 'Estabelecimento / Taverna',
  PONTO_INTERESSE: 'Ponto de Interesse',
};

const LOCATION_TYPES: Record<LocationType, { label: string; icon: string }> = {
  CONTINENTE: { label: 'Continente', icon: 'game-icons:globe' },
  REINO_NACAO: { label: 'Reino / Nação', icon: 'game-icons:crown' },
  CIDADE: { label: 'Cidade', icon: 'game-icons:city' },
  VILA: { label: 'Vila', icon: 'game-icons:village' },
  MASMORRA_RUINA: { label: 'Masmorra / Ruína', icon: 'game-icons:skull' },
  ESTABELECIMENTO_TAVERNA: { label: 'Estabelecimento / Taverna', icon: 'game-icons:tavern' },
  PONTO_INTERESSE: { label: 'Ponto de Interesse', icon: 'game-icons:map-marker' },
};

export function LocationTreeBrowser({ className }: LocationTreeBrowserProps) {
  const { tree, isLoading, error, clearError, setActiveLocation } = useLocationStore((s) => ({
    tree: s.tree,
    isLoading: s.isLoading,
    error: s.error,
    clearError: s.clearError,
    setActiveLocation: s.setActiveLocation,
  }));

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<LocationType | ''>('');

  const filteredTree = useCallback(() => {
    const q = query.toLowerCase();
    const t = typeFilter;

    const filterNode = (node: LocationTreeNode): LocationTreeNode | null => {
      const matchesQuery = !q || node.name.toLowerCase().includes(q);
      const matchesType = !t || node.location_type === t;
      if (!matchesQuery && !matchesType) return null;

      const children = (node.children || [])
        .map((c) => filterNode(c))
        .filter((c): c is LocationTreeNode => c !== null);

      return { ...node, children };
    };

    return (tree || []).map((n) => filterNode(n)).filter((n): n is LocationTreeNode => n !== null);
  }, [query, typeFilter, tree]);

  const handleSelect = useCallback(
    (node: LocationTreeNode) => {
      setActiveLocation(node as never);
    },
    [setActiveLocation]
  );

  const renderNode = useCallback(
    (node: LocationTreeNode, depth: number) => {
      const typeCfg = LOCATION_TYPES[node.location_type];
      const isSelected = false; // poderia comparar com activeLocation.id
      return (
        <div
          key={node.id}
          className={[
            'dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-px-3 dm-py-2 dm-text-xs dm-font-ui transition-colors',
            isSelected
              ? 'dm-bg-accent-gold/10 dm-border-gold dm-text-primary'
              : 'dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated hover:dm-border-gold hover:dm-text-primary cursor-pointer',
          ].join('')}
          onClick={() => handleSelect(node)}
        >
          <div className="dm-flex dm-items-center gap-2" style={{ paddingLeft: depth * 16 }}>
            <RpgIcon name={typeCfg.icon} size="sm" variant="default" className="dm-text-muted" />
            <span className="dm-truncate w-full">{node.name}</span>
            <Badge variant="outline" size="sm" label={LOCATION_TYPE_LABELS[node.location_type]} />
            {node.resident_npc_count > 0 && (
              <span className="dm-flex dm-items-center dm-bg-accent-emerald/10 dm-border-emerald/20 dm-px-2 dm-py-0.5 gap-1 rounded-full">
                <span className="dm-bg-accent-emerald h-2 w-2 rounded-full" />
                <span className="dm-text-[10px] dm-accent-emerald">
                  {node.resident_npc_count} morador(es)
                </span>
              </span>
            )}
          </div>
          <span className="dm-text-[10px] dm-text-muted">{node.child_count}</span>
        </div>
      );
    },
    [handleSelect]
  );

  const renderTree = useCallback(
    (nodes: LocationTreeNode[], depth: number) => (
      <div className="space-y-1">
        {nodes.map((node) => (
          <div key={node.id}>
            {renderNode(node, depth)}
            {node.children && node.children.length > 0 && (
              <div className="dm-border-subtle ml-6 mt-1 border-l pl-3">
                {renderTree(node.children, depth + 1)}
              </div>
            )}
          </div>
        ))}
      </div>
    ),
    [renderNode]
  );

  if (isLoading) {
    return (
      <div
        className={[
          'dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden p-4',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando lugares...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={['dm-bg-obsidian dm-border-subtle rounded-md border p-4', className]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-bg-accent-crimson/10 dm-border-crimson/20 rounded-md border p-3">
          <div className="dm-text-xs dm-accent-crimson">{error}</div>
          <button
            onClick={clearError}
            className="dm-text-[10px] dm-text-primary mt-1 hover:underline"
          >
            Dispensar
          </button>
        </div>
      </div>
    );
  }

  const visibleTree = filteredTree();

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden p-4',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-border-subtle flex items-center gap-2 border-b px-4 py-3">
        <span className="dm-text-[10px] dm-text-muted uppercase">Navegador Hierárquico</span>
      </div>

      <div className="space-y-3 p-3">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Buscar</label>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar lugar..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Tipo de lugar</label>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as LocationType)}
          >
            <option value="">Todos</option>
            {Object.entries(LOCATION_TYPES).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </Select>
        </div>

        {visibleTree.length === 0 && (
          <div className="dm-text-muted dm-text-[10px] py-4 text-center">
            Nenhum lugar encontrado.
          </div>
        )}

        <div className="space-y-1">{renderTree(visibleTree, 0)}</div>
      </div>
    </div>
  );
}

// Badge inline simples (reuso local para evitar import circular)
function Badge({ variant, size, label }: { variant: string; size: string; label: string }) {
  const variantClasses: Record<string, string> = {
    default: 'dm-bg-interactive dm-border-subtle dm-text-secondary',
    outline: 'dm-border-strong dm-text-secondary hover:dm-border-gold hover:dm-text-primary',
    gold: 'dm-bg-accent-gold/10 dm-border-gold/20 dm-text-accent-gold',
    emerald: 'dm-bg-accent-emerald/10 dm-border-emerald/20 dm-text-accent-emerald',
    crimson: 'dm-bg-accent-crimson/10 dm-border-crimson/20 dm-text-accent-crimson',
  };
  const sizeClasses: Record<string, string> = {
    sm: 'dm-px-2 dm-py-0.5 dm-text-[10px]',
    md: 'dm-px-3 dm-py-1 dm-text-xs',
  };
  return (
    <span
      className={[
        'dm-rounded-full dm-border dm-font-mono transition-colors',
        variantClasses[variant] || variantClasses.default,
        sizeClasses[size] || sizeClasses.sm,
      ].join('')}
    >
      {label}
    </span>
  );
}
