/* ============================================================================
   DungeonMaster — AppearanceTab (Passo 39/50)
   Aba de aparência e ergonomia: escala de UI, densidade de tabelas,
   comportamento da Sidebar e intervalo de Autosave.
   ============================================================================ */

import { useState } from 'react';
import { Select, Input, Button } from '@shared/components/ui';
import { useSettingsStore } from '../store';
import type { AppSettingsDto, UiScaleDto } from '../types';

interface AppearanceTabProps {
  settings: AppSettingsDto;
}

export function AppearanceTab({ settings }: AppearanceTabProps) {
  const { saveSettings, setSettings } = useSettingsStore((s) => ({
    saveSettings: s.saveSettings,
    setSettings: s.setSettings,
  }));

  const [uiScale, setUiScale] = useState<UiScaleDto>(settings.ui_scale);
  const [autosaveMs, setAutosaveMs] = useState(settings.autosave_debounce_ms.toString());

  const handleSave = async () => {
    await saveSettings({
      ui_scale: uiScale,
      autosave_debounce_ms: parseInt(autosaveMs, 10) || 1000,
    });
  };

  return (
    <div className="space-y-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Escala da Interface</span>
        <span className="text-[10px] text-dm-muted">Afeta todo o tamanho da interface</span>
      </div>
      <Select
        value={uiScale}
        onChange={(e) => {
          const val = e.target.value as UiScaleDto;
          setUiScale(val);
          setSettings({ ...settings, ui_scale: val });
        }}
        className="w-48 text-xs"
      >
        {[
          { value: 'P90', label: '90%' },
          { value: 'P100', label: '100%' },
          { value: 'P110', label: '110%' },
          { value: 'P120', label: '120%' },
        ].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Intervalo de Autosave</span>
        <span className="text-[10px] text-dm-muted">Debounce em milissegundos</span>
      </div>
      <Input
        type="number"
        value={autosaveMs}
        onChange={(e) => setAutosaveMs(e.target.value)}
        placeholder="1000"
        className="w-48 text-xs"
      />

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Comportamento da Sidebar</span>
        <span className="text-[10px] text-dm-muted">Largura padrão e modo compacto</span>
      </div>
      <div className="flex items-center gap-2">
        <Input
          type="text"
          placeholder="Largura padrão (px)"
          value={String(settings.autosave_debounce_ms)}
          disabled
          className="w-40 text-xs opacity-50"
        />
        <span className="text-[10px] text-dm-muted">Em breve: sidebar redimensionável</span>
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="primary-gold" size="sm" onClick={handleSave}>
          Salvar Aparência
        </Button>
      </div>
    </div>
  );
}

export default AppearanceTab;
