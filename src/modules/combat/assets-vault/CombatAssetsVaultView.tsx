/* ============================================================================
   DungeonMaster — View Principal da Biblioteca de Ativos de Combate (Passo 24/50)
   Tela de gerenciamento de ativos (Tokens, Cenários, Armas, Efeitos) com
   catálogo visual, filtros, criação, edição e exclusão.
   ============================================================================ */

import { useEffect } from 'react';
import { useCombatAssetStore } from './store';
import { AssetCard } from './components/AssetCard';
import { Button } from '@shared/components/ui/Button';
import { EmptyState } from '@shared/components/ui/EmptyState';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { AssetCategory } from './types';
import { ASSET_CATEGORIES } from './types';

export function CombatAssetsVaultView() {
  const {
    assets,
    isLoading,
    error,
    filters,
    setError,
    setFilters,
    fetchAssets,
    deleteAsset,
    clear,
  } = useCombatAssetStore();

  // Carrega ativos ao montar (usa campaign_id fixo por enquanto; será injetado pelo AppShell).
  const campaignId = 'campaign-active'; // placeholder — substituído por estado global nas próximas etapas

  useEffect(() => {
    fetchAssets(campaignId, filters);
    return () => clear();
  }, [campaignId, fetchAssets, filters, clear]);

  const handleDelete = async (id: string) => {
    await deleteAsset(id);
  };

  const filteredAssets = assets.filter((asset) => {
    if (filters.category && asset.category !== filters.category) return false;
    if (filters.query) {
      const q = filters.query.toLowerCase();
      return asset.name.toLowerCase().includes(q);
    }
    return true;
  });

  if (isLoading && assets.length === 0) {
    return (
      <div className="dm-card mx-auto mt-10 flex min-h-[400px] max-w-2xl flex-col items-center justify-center p-6">
        <RpgIcon name="game-icons:hourglass" size={48} className="text-dm-muted" spin />
        <p className="mt-4 text-dm-muted">Carregando biblioteca de ativos…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dm-card mx-auto mt-10 max-w-2xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <RpgIcon name="game-icons:alert" size={24} className="text-dm-accent-crimson" />
          <span className="text-sm text-dm-accent-crimson">Erro</span>
        </div>
        <p className="text-sm text-dm-muted">{error}</p>
        <Button variant="ghost" onClick={() => setError(null)}>
          Dismiss
        </Button>
      </div>
    );
  }

  if (filteredAssets.length === 0) {
    return (
      <div className="dm-card mx-auto mt-10 max-w-2xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Biblioteca de Ativos de Combate</h2>
          <Button variant="primary-gold">
            <RpgIcon name="game-icons:plus" size={16} /> Novo Ativo
          </Button>
        </div>
        <EmptyState
          icon="game-icons:treasure-chest"
          title="Nenhum ativo encontrado"
          description={
            assets.length > 0
              ? 'Ajuste os filtros para encontrar ativos.'
              : 'Crie seu primeiro ativo de combate (token, cenário, arma ou efeito) para começar a montar sua biblioteca.'
          }
        />
      </div>
    );
  }

  return (
    <div className="dm-card mx-auto mt-10 max-w-6xl p-6">
      <div className="mb-6 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-lg font-semibold">Biblioteca de Ativos de Combate</h2>
          <p className="text-sm text-dm-muted">
            Gerencie tokens, cenários, armas e efeitos para uso nas batalhas.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="primary-gold">
            <RpgIcon name="game-icons:plus" size={16} /> Novo Ativo
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="mb-6 flex gap-4">
        <select
          value={filters.category ?? ''}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setFilters({ category: e.target.value as AssetCategory })
          }
          className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 dm-border-subtle w-full rounded-md px-4 py-2.5 focus:outline-none focus:ring-1"
        >
          <option value="">Todas as categorias</option>
          {Object.entries(ASSET_CATEGORIES).map(([key, cat]) => (
            <option key={key} value={key}>
              {cat.label}
            </option>
          ))}
        </select>
        <input
          placeholder="Buscar por nome…"
          value={filters.query ?? ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setFilters({ query: e.target.value })
          }
          className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 dm-border-subtle w-full rounded-md px-4 py-2.5 focus:outline-none focus:ring-1"
        />
      </div>

      {/* Grade de ativos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredAssets.map((asset) => (
          <AssetCard
            key={asset.id}
            asset={asset}
            onEdit={() => {}}
            onDelete={(id: string) => handleDelete(id)}
          />
        ))}
      </div>

      {filteredAssets.length === 0 && (
        <EmptyState
          icon="game-icons:treasure-chest"
          title="Nenhum ativo encontrado"
          description="Ajuste os filtros ou crie um novo ativo de combate para preencher a biblioteca."
        />
      )}
    </div>
  );
}
