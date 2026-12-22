/* ============================================================================
   DungeonMaster — PinEditor (Passo 18/50)
   Popover de edição de pinos do mapa: nome, ícone RPG, cor, status de
   exploração e vínculo direto com a aba "Lugares".
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useWorldMapStore } from '../../world-map/store';
import type { MapPin, DiscoveryStatus } from '../../world-map/types';
import { Button, Input, Select } from '@shared/components/ui';

const DISCOVERY_STATUSES: Record<DiscoveryStatus, { label: string; color: string }> = {
  UNKNOWN: { label: 'Desconhecido / Secreto', color: '#6b7280' },
  RUMORED: { label: 'Descoberto / Rumor', color: '#f59e0b' },
  DISCOVERED: { label: 'Visitado', color: '#22c55e' },
  VISITED: { label: 'Explorado em Detalhe', color: '#059669' },
};

interface PinEditorProps {
  pin: MapPin;
  onSave: (pin: MapPin) => void;
  onClose: () => void;
  availableLocations: Array<{ id: string; name: string }>;
}

export function PinEditor({ pin, onSave, onClose, availableLocations }: PinEditorProps) {
  const [label, setLabel] = useState(pin.label);
  const [iconName, setIconName] = useState(pin.icon_name ?? '');
  const [color, setColor] = useState(pin.color ?? '#dc2626');
  const [discoveryStatus, setDiscoveryStatus] = useState<DiscoveryStatus>(
    (pin.discovery_status as DiscoveryStatus) || 'UNKNOWN'
  );
  const [linkedLocationId, setLinkedLocationId] = useState(pin.linked_location_id ?? '');
  const [gmNotes, setGmNotes] = useState(pin.gm_notes ?? '');
  const [visibleToPlayers, setVisibleToPlayers] = useState(pin.visible_to_players);

  const { saveMapAnnotations, activeMap } = useWorldMapStore((s) => ({
    saveMapAnnotations: s.saveMapAnnotations,
    activeMap: s.activeMap,
  }));

  const statusInfo = DISCOVERY_STATUSES[discoveryStatus];

  const handleSave = useCallback(() => {
    if (!activeMap) return;

    const updatedPin: MapPin = {
      ...pin,
      label,
      ...(iconName ? { icon_name: iconName } : {}),
      ...(color ? { color } : {}),
      discovery_status: discoveryStatus,
      ...(linkedLocationId ? { linked_location_id: linkedLocationId } : {}),
      ...(gmNotes ? { gm_notes: gmNotes } : {}),
      visible_to_players: visibleToPlayers,
      updated_at: new Date().toISOString(),
    };

    // Recarrega anotações do mapa ativo e atualiza este pin
    if (activeMap.markers_json) {
      try {
        const markers = JSON.parse(activeMap.markers_json) as MapPin[];
        const updated = markers.map((m) => (m.id === pin.id ? updatedPin : m));
        saveMapAnnotations({
          map_id: activeMap.id,
          pins: updated,
          territories: [],
          saved_routes: [],
        });
      } catch {
        // falha ao ler, ignora
      }
    }

    onSave(updatedPin);
    onClose();
  }, [
    pin,
    label,
    iconName,
    color,
    discoveryStatus,
    linkedLocationId,
    gmNotes,
    visibleToPlayers,
    activeMap,
    saveMapAnnotations,
    onSave,
    onClose,
  ]);

  const statusColor = statusInfo.color;

  return (
    <div
      className="dm-bg-obsidian dm-border-subtle z-50 w-96 rounded-lg border p-4 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="dm-text-sm dm-font-display dm-text-primary">Editar Pin</h3>
        <button onClick={onClose} className="dm-text-xs dm-text-muted hover:dm-text-primary">
          ✕
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Nome</label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Nome do local"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Ícone RPG</label>
          <Input
            value={iconName}
            onChange={(e) => setIconName(e.target.value)}
            placeholder="Ex: game-icons:castle"
          />
          <div className="dm-text-[10px] dm-text-muted mt-1">
            game-icons:castle, game-icons:village, game-icons:skull-crossed-bones, ...
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Cor</label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-3 w-8 cursor-pointer border-none bg-transparent"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Status de exploração
          </label>
          <Select
            value={discoveryStatus}
            onChange={(e) => setDiscoveryStatus(e.target.value as DiscoveryStatus)}
          >
            {Object.entries(DISCOVERY_STATUSES).map(([key, val]) => (
              <option key={key} value={key as DiscoveryStatus}>
                {val.label}
              </option>
            ))}
          </Select>
          <div className="mt-1 flex items-center gap-2">
            <span className={`h-3 w-3 rounded-full ${statusColor}`} />
            <span className="dm-text-[10px] dm-text-muted">{statusInfo.label}</span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Vincular a Lugar da Wiki
          </label>
          <Select value={linkedLocationId} onChange={(e) => setLinkedLocationId(e.target.value)}>
            <option value="">Nenhum</option>
            {availableLocations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </Select>
          <button
            onClick={() => {
              // Abrir wiki do lugar (navegação para aba Lugares)
              window.dispatchEvent(
                new CustomEvent('dm:open-locations', {
                  detail: { locationId: linkedLocationId },
                })
              );
            }}
            disabled={!linkedLocationId}
            className="dm-text-xs dm-text-primary hover:dm-text-gold mt-1"
          >
            Abrir Wiki do Lugar
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Notas secretas do GM
          </label>
          <textarea
            value={gmNotes}
            onChange={(e) => setGmNotes(e.target.value)}
            rows={3}
            placeholder="Notas privadas..."
            className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none w-full rounded border px-2 py-1"
          />
        </div>

        <div className="mt-1 flex items-center gap-2">
          <input
            type="checkbox"
            checked={visibleToPlayers}
            onChange={(e) => setVisibleToPlayers(e.target.checked)}
            className="dm-bg-interactive dm-border dm-text-crimson focus:dm-ring-gold rounded"
          />
          <label className="dm-text-[10px] dm-text-muted">Visível para jogadores (Modo Live)</label>
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="primary-gold" size="sm" onClick={handleSave} disabled={!label.trim()}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
