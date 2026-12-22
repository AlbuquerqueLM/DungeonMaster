/* ============================================================================
   DungeonMaster — Anotacoes Secretas do GM (Passo 15/50)
   ============================================================================ */

import { useCallback, useState } from 'react';
import type { CharacterSheet } from '../types';
import { useCharacterSheetStore } from '../../spreadsheets/store';
import { Button, Badge, Textarea } from '@shared/components/ui';

interface MasterNotesEditorProps {
  sheet: CharacterSheet;
}

export function MasterNotesEditor({ sheet }: MasterNotesEditorProps) {
  const { updateSheet, isLoading } = useCharacterSheetStore();
  const [value, setValue] = useState(sheet.gm_secret_notes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await updateSheet({ id: sheet.id, gm_secret_notes: value });
      window.alert('Anotacoes salvas.');
    } catch (err) {
      window.alert(`Erro ao salvar anotacoes: ${err instanceof Error ? err.message : err}`);
    } finally {
      setSaving(false);
    }
  }, [sheet.id, value, updateSheet]);

  return (
    <div className="space-y-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="dm-font-display dm-text-sm dm-text-primary">
          Anotacoes Secretas do Mestre
        </span>
        <Badge variant="crimson" className="dm-text-xs">
          Somente o GM
        </Badge>
      </div>
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={10}
        placeholder="Anotacoes privadas que apenas o mestre pode ver..."
        disabled={isLoading}
      />
      <div className="flex justify-end">
        <Button
          variant="primary-gold"
          size="sm"
          disabled={saving || !value.trim()}
          onClick={handleSave}
        >
          {saving ? 'Salvando...' : 'Salvar Anotacoes'}
        </Button>
      </div>
    </div>
  );
}
