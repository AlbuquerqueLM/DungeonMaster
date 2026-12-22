/* ============================================================================
   DungeonMaster — MapAnnotationsPanel (Passo 19/50)
   Painel de anotações do mapa regional: notas secretas do GM, pins vinculados
   a locations e resumo de exploração.
   ============================================================================ */

import { useCallback, useMemo, useState } from 'react';
import { useRegionalMapStore } from '../store';
import { Button, Textarea } from '@shared/components/ui';
import type { MapPin } from '../../world-map/types';

interface MapAnnotationsPanelProps {
  className?: string;
}

export function MapAnnotationsPanel({ className }: MapAnnotationsPanelProps) {
  const { activeMap, saveMapAnnotations } = useRegionalMapStore();

  const [gmNotes, setGmNotes] = useState('');

  const pins: MapPin[] = useMemo(() => {
    if (!activeMap?.markers_json) return [];
    try {
      return JSON.parse(activeMap.markers_json);
    } catch {
      return [];
    }
  }, [activeMap?.markers_json]);

  const handleSaveNotes = useCallback(async () => {
    if (!activeMap) return;
    try {
      // Adiciona/atualiza gm_notes em todos os pins (ou cria um pin de anotação)
      const updatedPins: MapPin[] = pins.map((p) => {
        const updated: MapPin = {
          ...p,
          updated_at: new Date().toISOString(),
        };
        if (gmNotes.trim()) {
          updated.gm_notes = gmNotes;
        }
        return updated;
      });
      await saveMapAnnotations({
        map_id: activeMap.id,
        pins: updatedPins,
        territories: [],
        saved_routes: [],
      });
    } catch {
      // erro já é tratado pelo store
    }
  }, [activeMap, gmNotes, pins, saveMapAnnotations]);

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
        <div className="dm-text-muted dm-text-xs text-center">
          Selecione um mapa regional para adicionar anotações.
        </div>
      </div>
    );
  }

  const secretPins = pins.filter((p) => Boolean(p.gm_notes));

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
        <span className="dm-text-[10px] dm-text-muted uppercase">Anotações do Mestre</span>
        <span className="dm-flex dm-items-center dm-text-[10px] dm-accent-crimson gap-1">
          <span className="dm-bg-accent-crimson h-2 w-2 rounded-full" />
          <span>Secreto (GM apenas)</span>
        </span>
      </div>

      <div className="dm-text-[10px] dm-text-muted mb-2">
        Mapa: <span className="dm-text-primary truncate">{activeMap.name}</span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
            Notas secretas do GM
          </label>
          <Textarea
            value={gmNotes}
            onChange={(e) => setGmNotes(e.target.value)}
            rows={4}
            placeholder="Notas privadas visíveis apenas ao GM..."
            className="dm-bg-interactive dm-border-subtle dm-text-xs dm-text-primary focus:dm-outline-none rounded border"
          />
          <div className="dm-text-[10px] dm-text-muted mt-1">{gmNotes.length} caracteres</div>
        </div>

        <Button
          variant="primary-gold"
          size="sm"
          onClick={handleSaveNotes}
          disabled={!gmNotes.trim()}
        >
          Salvar Anotações
        </Button>
      </div>

      <div className="dm-border-subtle mt-2 border-t pt-3">
        <div className="dm-text-[10px] dm-text-muted mb-2 uppercase">Pins com Anotações</div>
        <div className="space-y-1">
          {secretPins.length === 0 ? (
            <div className="dm-text-muted dm-text-[10px] py-2 text-center">
              Nenhum pin com anotações secretas.
            </div>
          ) : (
            secretPins.map((pin) => (
              <div
                key={pin.id}
                className="dm-flex dm-items-center dm-justify-between dm-rounded-md dm-border dm-bg-interactive dm-border-subtle dm-text-xs px-3 py-2"
              >
                <span className="dm-text-secondary truncate">{pin.label}</span>
                <span className="dm-text-[10px] dm-accent-crimson">Secreto</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
