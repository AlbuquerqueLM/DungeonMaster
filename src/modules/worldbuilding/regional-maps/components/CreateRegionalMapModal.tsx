/* ============================================================================
   DungeonMaster — CreateRegionalMapModal (Passo 19/50)
   Modal de criação de um novo mapa regional: nome, upload de imagem e
   vínculo opcional com uma localização da Wiki.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useRegionalMapStore } from '../store';
import { Button, Input, Select, Textarea } from '@shared/components/ui';
import type { LocationSummary } from '../types';

interface CreateRegionalMapModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateRegionalMapModal({ onClose, onSuccess }: CreateRegionalMapModalProps) {
  const { createRegionalMap, locations } = useRegionalMapStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [linkedLocationId, setLinkedLocationId] = useState<string | null>(null);
  const [imageBytes, setImageBytes] = useState<number[] | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) return;
    try {
      await createRegionalMap({
        campaign_id: '', // será preenchido pelo caller via store (activeCampaignId)
        name: name.trim(),
        image_bytes: imageBytes ?? [],
        ...(linkedLocationId ? { linked_location_id: linkedLocationId } : {}),
      });
      onSuccess();
      onClose();
    } catch {
      // erro já é tratado pelo store
    }
  }, [createRegionalMap, name, imageBytes, linkedLocationId, onClose, onSuccess]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      setImageBytes(bytes);
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="bg-dm-bg-void/60 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="dm-bg-elevated dm-border-strong w-full max-w-md rounded-lg border p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="dm-font-display dm-text-base dm-text-primary">Novo Mapa Regional</h3>
          <button
            onClick={onClose}
            className="dm-text-muted hover:dm-text-primary rounded-sm p-1 transition-colors"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Nome do mapa</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Vale das Sombras"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Descrição</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Descrição opcional da região..."
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Imagem do mapa (opcional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary rounded border px-2 py-1"
            />
            {imageBytes && (
              <span className="dm-text-[10px] dm-accent-emerald">
                Imagem selecionada ({imageBytes.length} bytes)
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Vincular a localização da Wiki
            </label>
            <Select
              value={linkedLocationId ?? ''}
              onChange={(e) => setLinkedLocationId(e.target.value || null)}
            >
              <option value="">Nenhum</option>
              {locations.map((loc: LocationSummary) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary-gold" size="sm" onClick={handleSubmit} disabled={!name.trim()}>
              Criar Mapa
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
