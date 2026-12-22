/* ============================================================================
   DungeonMaster — LocationCreateModal (Passo 20/50)
   Modal de criação de um novo lugar: nome, tipo, lugar pai, ícone RPG e
   vínculo opcional com mapa regional.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useLocationStore } from '../store';
import { Button, Input, Select, Textarea } from '@shared/components/ui';
import type { LocationType, LocationSummary } from '../types';

interface LocationCreateModalProps {
  onClose: () => void;
  onSuccess: (locationId: string) => void;
  parentLocationId?: string | null;
  availableParents: LocationSummary[];
}

export function LocationCreateModal({
  onClose,
  onSuccess,
  parentLocationId,
  availableParents,
}: LocationCreateModalProps) {
  const { createLocation } = useLocationStore((s) => ({ createLocation: s.createLocation }));

  const [name, setName] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('PONTO_INTERESSE');
  const [selectedParentId, setSelectedParentId] = useState<string | null>(parentLocationId ?? null);
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) return;
    try {
      const location = await createLocation({
        campaign_id: '', // será preenchido pelo caller via contexto da campanha ativa
        parent_location_id: selectedParentId,
        name: name.trim(),
        location_type: locationType,
        ...(iconName ? { icon_name: iconName } : {}),
        ...(description ? { description } : {}),
      });
      onSuccess(location.id);
      onClose();
    } catch {
      // erro já é tratado pelo store
    }
  }, [
    createLocation,
    name,
    selectedParentId,
    locationType,
    iconName,
    description,
    onClose,
    onSuccess,
  ]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  return (
    <div className="bg-dm-bg-void/60 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="dm-bg-elevated dm-border-strong w-full max-w-md rounded-lg border p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="dm-font-display dm-text-base dm-text-primary">Novo Lugar</h3>
          <button
            onClick={handleClose}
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
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Nome do lugar</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Vila de Arraial do Cabo"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Tipo de lugar</label>
            <Select
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as LocationType)}
            >
              {Object.entries({
                CONTINENTE: 'Continente',
                REINO_NACAO: 'Reino / Nação',
                CIDADE: 'Cidade',
                VILA: 'Vila',
                MASMORRA_RUINA: 'Masmorra / Ruína',
                ESTABELECIMENTO_TAVERNA: 'Estabelecimento / Taverna',
                PONTO_INTERESSE: 'Ponto de Interesse',
              }).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Lugar pai (região)
            </label>
            <Select
              value={selectedParentId ?? ''}
              onChange={(e) => setSelectedParentId(e.target.value || null)}
            >
              <option value="">Nenhum (raiz)</option>
              {availableParents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Ícone RPG (opcional)
            </label>
            <Input
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              placeholder="Ex: game-icons:village"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Descrição (opcional)
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Descrição breve do lugar..."
            />
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cancelar
            </Button>
            <Button variant="primary-gold" size="sm" onClick={handleSubmit} disabled={!name.trim()}>
              Criar Lugar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
