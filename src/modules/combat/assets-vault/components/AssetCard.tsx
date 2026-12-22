/* ============================================================================
   DungeonMaster — Card de Ativo de Combate (Passo 24/50)
   Exibe um ativo da biblioteca com categoria, thumbnail, cores de chroma key
   e ações de editar/excluir.
   ============================================================================ */

import { Button } from '@shared/components/ui/Button';
import { Badge } from '@shared/components/ui/Badge';
import { Card, CardHeader } from '@shared/components/ui/Card';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { AssetCategory, CombatAssetSummary } from '../types';

interface AssetCardProps {
  asset: CombatAssetSummary;
  onEdit: (asset: CombatAssetSummary) => void;
  onDelete: (id: string) => void;
}

export type { AssetCardProps };

const CATEGORY_INFO: Record<AssetCategory, { label: string; icon: string; colorClass: string }> = {
  TOKEN: { label: 'Token', icon: 'game-icons:shield', colorClass: 'dm-accent-gold' },
  SCENERY: { label: 'Cenário', icon: 'game-icons:tree', colorClass: 'dm-accent-emerald' },
  WEAPON: { label: 'Arma', icon: 'game-icons:crossed-swords', colorClass: 'dm-accent-crimson' },
  EFFECT: { label: 'Efeito', icon: 'game-icons:magic-wand', colorClass: 'dm-accent-arcane' },
};

export function AssetCard({ asset, onEdit, onDelete }: AssetCardProps) {
  const categoryInfo = CATEGORY_INFO[asset.category];
  const hasChromaKey = !!asset.chroma_key_color && asset.bg_tolerance > 0;

  return (
    <Card className="hover:border-dm-accent-gold/50 group cursor-pointer transition-colors">
      <CardHeader
        title={asset.name}
        subtitle={`#${asset.id.slice(-6)}`}
        actions={
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onEdit(asset);
              }}
              title="Editar"
            >
              <RpgIcon name="game-icons:pencil" size={14} />
            </Button>
            <Button
              variant="danger-crimson"
              size="sm"
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onDelete(asset.id);
              }}
              title="Excluir"
            >
              <RpgIcon name="game-icons:trash" size={14} />
            </Button>
          </div>
        }
      />
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="default" className="text-xs">
            {categoryInfo.label}
          </Badge>
          {hasChromaKey && (
            <Badge variant="arcane" className="text-xs">
              Chroma Key
            </Badge>
          )}
        </div>
        <div
          className="h-8 w-8 rounded border border-dm-border-subtle"
          style={{ backgroundColor: asset.chroma_key_color ?? '#000000' }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-dm-muted">
        <div>
          <div className="text-dm-primary text-sm">Tamanho</div>
          <div>
            {asset.default_width_cells} × {asset.default_height_cells} cells
          </div>
        </div>
        <div>
          <div className="text-dm-primary text-sm">Tolerância BG</div>
          <div>{asset.bg_tolerance}%</div>
        </div>
      </div>

      {asset.thumbnail_path && (
        <div className="mt-3 h-24 overflow-hidden rounded border border-dm-border-subtle bg-dm-bg-obsidian">
          <img
            src={`dm-media://tokens/${asset.thumbnail_path.split('/').pop() ?? asset.thumbnail_path}`}
            alt={asset.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
      )}
    </Card>
  );
}
