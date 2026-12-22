/* ============================================================================
   DungeonMaster — LocationLinkPanel (Passo 19/50)
   Painel de vínculo bidirecional entre mapa regional e localização da Wiki.
   Permite vincular/desvincular o mapa ativo a uma location, visualizar quais
   locations já estão mapeadas e navegar para a aba "Lugares".
   ============================================================================ */

import { useState, useCallback } from 'react';
import { useRegionalMapStore } from '../store';
import { Button, Input, Select } from '@shared/components/ui';
import type { LocationSummary } from '../types';

interface LocationLinkPanelProps {
  className?: string;
}

export function LocationLinkPanel({ className }: LocationLinkPanelProps) {
  const { activeMap, locations, linkMapToLocation } = useRegionalMapStore();

  const [searchTerm, setSearchTerm] = useState('');

  const filteredLocations = locations.filter(
    (loc: LocationSummary) =>
      !searchTerm || loc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isLinked = Boolean(activeMap?.linked_location_id);
  const linkedLocation = locations.find(
    (l: LocationSummary) => l.id === activeMap?.linked_location_id
  );

  const handleLink = useCallback(
    async (locationId: string | null) => {
      if (!activeMap) return;
      try {
        await linkMapToLocation({ map_id: activeMap.id, location_id: locationId });
      } catch {
        // erro já é tratado pelo store
      }
    },
    [activeMap, linkMapToLocation]
  );

  const locationListItems = filteredLocations.map((loc: LocationSummary) => {
    const isThisLinked = loc.id === activeMap?.linked_location_id;
    return (
      <div
        key={loc.id}
        className={[
          'dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-text-xs px-3 py-2',
          isThisLinked
            ? 'dm-bg-accent-emerald/10 dm-border-emerald/20 dm-text-primary'
            : 'dm-bg-interactive dm-border-subtle dm-text-secondary hover:dm-bg-elevated',
        ].join('')}
      >
        <span className="truncate">{loc.name}</span>
        {isThisLinked && <span className="dm-text-[10px] dm-accent-emerald">Mapeado</span>}
      </div>
    );
  });

  if (!activeMap) {
    return (
      <div
        className={[
          'dm-bg-obsidian dm-border-subtle flex flex-col gap-3 rounded-md border p-4',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-flex dm-items-center mb-2 gap-2">
          <span className="dm-text-[10px] dm-text-muted uppercase">Vínculo com Lugar</span>
        </div>
        <div className="dm-text-muted dm-text-xs text-center">
          Selecione um mapa regional para vincular a um lugar.
        </div>
      </div>
    );
  }

  return (
    <div
      className={[
        'dm-bg-obsidian dm-border-subtle flex flex-col gap-3 rounded-md border p-4',
        className,
      ]
        .filter(Boolean)
        .join('')}
    >
      <div className="dm-flex dm-items-center mb-2 gap-2">
        <span className="dm-text-[10px] dm-text-muted uppercase">Vínculo com Lugar</span>
        {isLinked && (
          <span className="dm-flex dm-items-center dm-text-[10px] dm-accent-emerald gap-1">
            <span className="dm-bg-accent-emerald h-2 w-2 rounded-full" />
            <span>Vinculado</span>
          </span>
        )}
      </div>

      <div className="dm-text-[10px] dm-text-muted mb-2">
        Mapa: <span className="dm-text-primary truncate">{activeMap.name}</span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Localização da Wiki
          </label>
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar lugar..."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Selecionar lugar
          </label>
          <Select
            value={activeMap.linked_location_id ?? ''}
            onChange={(e) => handleLink(e.target.value || null)}
          >
            <option value="">Desvincular (nenhum)</option>
            {filteredLocations.map((loc: LocationSummary) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </Select>
        </div>

        {isLinked && linkedLocation && (
          <div className="dm-flex dm-items-center dm-bg-accent-emerald/10 dm-border-emerald/20 justify-between rounded-md border p-2">
            <div className="dm-flex dm-items-center gap-2">
              <span className="dm-text-[10px] dm-accent-emerald">Vinculado a:</span>
              <span className="dm-text-xs dm-text-primary">{linkedLocation.name}</span>
            </div>
            <Button variant="danger-crimson" size="sm" onClick={() => handleLink(null)}>
              Desvincular
            </Button>
          </div>
        )}

        {!isLinked && filteredLocations.length > 0 && (
          <div className="dm-text-[10px] dm-text-muted">
            Selecione um lugar acima para vincular bidirecionalmente.
          </div>
        )}
      </div>

      <div className="dm-border-subtle mt-2 border-t pt-3">
        <div className="dm-text-[10px] dm-text-muted mb-2 uppercase">Todas as Localizações</div>
        <div className="max-h-32 space-y-1 overflow-auto">
          {filteredLocations.length === 0 ? (
            <div className="dm-text-muted dm-text-[10px] py-2 text-center">
              Nenhuma localização encontrada.
            </div>
          ) : (
            locationListItems
          )}
        </div>
      </div>
    </div>
  );
}
