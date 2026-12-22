/* ============================================================================
   DungeonMaster — Modal de Edição de Ativo de Combate (Passo 24/50)
   Formulário para editar um ativo existente da biblioteca de combate.
   ============================================================================ */

import { useState } from 'react';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { NumberStepper } from '@shared/components/ui/NumberStepper';
import { Modal } from '@shared/components/ui/Modal';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { AssetCategory, CombatAssetSummary } from '../types';

interface AssetEditModalProps {
  asset: CombatAssetSummary;
  onClose: () => void;
  onSave: (id: string, input: Partial<CombatAssetSummary>) => void;
}

export type { AssetEditModalProps };

const CATEGORY_OPTIONS: Record<AssetCategory, string> = {
  TOKEN: 'Token',
  SCENERY: 'Cenário',
  WEAPON: 'Arma',
  EFFECT: 'Efeito',
};

export function AssetEditModal({ asset, onClose, onSave }: AssetEditModalProps) {
  const [form, setForm] = useState<Partial<CombatAssetSummary>>({
    name: asset.name,
    category: asset.category,
    tags_json: asset.tags_json,
    file_path: asset.file_path,
    thumbnail_path: asset.thumbnail_path ?? '',
    default_width_cells: asset.default_width_cells,
    default_height_cells: asset.default_height_cells,
    chroma_key_color: asset.chroma_key_color ?? '',
    bg_tolerance: asset.bg_tolerance,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(asset.id, form);
  };

  return (
    <Modal open={true} onClose={onClose} title={`Editar: ${asset.name}`} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="mb-2 flex items-center gap-2">
          <RpgIcon name="game-icons:id-card" size={16} className="text-dm-muted" />
          <span className="text-xs text-dm-muted">ID: {asset.id.slice(-8)}</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-dm-muted">Nome do Ativo</label>
            <Input
              value={form.name ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, name: e.target.value })
              }
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-dm-muted">Categoria</label>
            <select
              value={form.category ?? 'TOKEN'}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                setForm({ ...form, category: e.target.value as AssetCategory })
              }
              className="dm-bg-interactive dm-text-primary dm-font-ui dm-border focus:dm-border-gold focus:ring-gold/20 dm-border-subtle w-full rounded-md px-4 py-2.5 focus:outline-none focus:ring-1"
            >
              {Object.entries(CATEGORY_OPTIONS).map(([key, label]) => (
                <option key={key} value={key as AssetCategory}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-dm-muted">Caminho do Arquivo</label>
            <Input
              value={form.file_path ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, file_path: e.target.value })
              }
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-dm-muted">Caminho da Thumbnail</label>
            <Input
              value={form.thumbnail_path ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, thumbnail_path: e.target.value || null })
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs text-dm-muted">Largura (cells)</label>
            <NumberStepper
              value={form.default_width_cells ?? 1}
              onChange={(v: number) => setForm({ ...form, default_width_cells: v })}
              min={1}
              max={10}
              step={1}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-dm-muted">Altura (cells)</label>
            <NumberStepper
              value={form.default_height_cells ?? 1}
              onChange={(v: number) => setForm({ ...form, default_height_cells: v })}
              min={1}
              max={10}
              step={1}
            />
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="mb-3 flex items-center gap-2">
            <RpgIcon name="game-icons:color-wheel" size={16} className="text-dm-accent-arcane" />
            <span className="text-sm font-semibold">Chroma Key (remoção de fundo)</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-dm-muted">Cor da Chave</label>
              <Input
                value={form.chroma_key_color ?? ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, chroma_key_color: e.target.value || null })
                }
                placeholder="#00FF00"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-dm-muted">Tolerância (%)</label>
              <NumberStepper
                value={form.bg_tolerance ?? 30}
                onChange={(v: number) => setForm({ ...form, bg_tolerance: v })}
                min={0}
                max={100}
                step={5}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary-gold" type="submit">
            <RpgIcon name="game-icons:save" size={16} /> Salvar Alterações
          </Button>
        </div>
      </form>
    </Modal>
  );
}
