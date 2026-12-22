/* ============================================================================
   DungeonMaster — Modal de Criação de Ativo de Combate (Passo 24/50)
   Formulário para criar um novo ativo (Token, Cenário, Arma ou Efeito)
   com configuração de chroma key e dimensões padrão.
   ============================================================================ */

import { useState } from 'react';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { NumberStepper } from '@shared/components/ui/NumberStepper';
import { Modal } from '@shared/components/ui/Modal';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { AssetCategory, CreateCombatAssetCommand } from '../types';

interface AssetCreateModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: Omit<CreateCombatAssetCommand, 'campaign_id'>) => void;
}

export type { AssetCreateModalProps };

const CATEGORY_OPTIONS: Record<AssetCategory, string> = {
  TOKEN: 'Token',
  SCENERY: 'Cenário',
  WEAPON: 'Arma',
  EFFECT: 'Efeito',
};

export function AssetCreateModal({ open, onClose, onSave }: AssetCreateModalProps) {
  const [form, setForm] = useState<Omit<CreateCombatAssetCommand, 'campaign_id'>>({
    name: '',
    category: 'TOKEN',
    tags_json: '[]',
    file_path: '',
    thumbnail_path: '',
    default_width_cells: 1,
    default_height_cells: 1,
    chroma_key_color: '',
    bg_tolerance: 30,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...form });
  };

  return (
    <Modal open={open} onClose={onClose} title="Novo Ativo de Combate" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-dm-muted">Nome do Ativo</label>
            <Input
              value={form.name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Ex: Token Goblin, Espada Longa, Fogueira"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-dm-muted">Categoria</label>
            <select
              value={form.category}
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
              value={form.file_path}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, file_path: e.target.value })
              }
              placeholder="/media/tokens/goblin.png"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-dm-muted">Caminho da Thumbnail</label>
            <Input
              value={form.thumbnail_path}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setForm({ ...form, thumbnail_path: e.target.value })
              }
              placeholder="/media/thumbnails/goblin_thumb.png"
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
                value={form.chroma_key_color}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, chroma_key_color: e.target.value })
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
            <RpgIcon name="game-icons:plus" size={16} /> Criar Ativo
          </Button>
        </div>
      </form>
    </Modal>
  );
}
