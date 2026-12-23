/* ============================================================================
   DungeonMaster — GraphicsTab (Passo 39/50)
   Aba de gráficos e performance WebGL/PixiJS.
   ============================================================================ */

import { useState } from 'react';
import { Select, Button } from '@shared/components/ui';
import { useSettingsStore } from '../store';
import type { AppSettingsDto, TargetFpsDto, GraphicsQualityDto } from '../types';

interface GraphicsTabProps {
  settings: AppSettingsDto;
}

export function GraphicsTab({ settings }: GraphicsTabProps) {
  const { saveSettings, setSettings } = useSettingsStore((s) => ({
    saveSettings: s.saveSettings,
    setSettings: s.setSettings,
  }));

  const [targetFps, setTargetFps] = useState<TargetFpsDto>(settings.graphics_target_fps);
  const [fogQuality, setFogQuality] = useState<GraphicsQualityDto>(settings.graphics_fog_quality);
  const [combatAnimations, setCombatAnimations] = useState(
    settings.graphics_enable_combat_animations
  );

  const handleSave = async () => {
    await saveSettings({
      graphics_target_fps: targetFps,
      graphics_fog_quality: fogQuality,
      graphics_enable_combat_animations: combatAnimations,
    });
  };

  const handleClearGpuCache = async () => {
    // Em produção, isso chamaria um IPC para limpar cache de texturas GPU.
  };

  return (
    <div className="space-y-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Limite de FPS (PixiJS)</span>
        <span className="text-[10px] text-dm-muted">Taxa de quadros alvo para renderização</span>
      </div>
      <Select
        value={String(targetFps)}
        onChange={(e) => {
          const val = parseInt(e.target.value) as TargetFpsDto;
          setTargetFps(val);
          setSettings({ ...settings, graphics_target_fps: val });
        }}
        className="w-48 text-xs"
      >
        {[
          { value: 30, label: '30 FPS' },
          { value: 60, label: '60 FPS' },
          { value: 120, label: '120 FPS' },
        ].map((o) => (
          <option key={o.value} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </Select>

      <div className="mb-2 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Qualidade do Fog of War</span>
        <span className="text-[10px] text-dm-muted">Suavização de bordas e sombras dinâmicas</span>
      </div>
      <Select
        value={fogQuality}
        onChange={(e) => {
          setFogQuality(e.target.value as GraphicsQualityDto);
          setSettings({ ...settings, graphics_fog_quality: e.target.value as GraphicsQualityDto });
        }}
        className="w-48 text-xs"
      >
        {[
          { value: 'LOW', label: 'Baixa' },
          { value: 'MEDIUM', label: 'Média' },
          { value: 'HIGH', label: 'Alta' },
        ].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>

      <div className="mb-2 flex items-center gap-2">
        <label className="text-dm-primary text-xs font-semibold">
          <input
            type="checkbox"
            checked={combatAnimations}
            onChange={(e) => {
              setCombatAnimations(e.target.checked);
              setSettings({
                ...settings,
                graphics_enable_combat_animations: e.target.checked,
              });
            }}
            className="rounded border-dm-border bg-dm-bg-interactive text-dm-accent-gold focus:ring-dm-accent-gold"
          />
          Animações de Combate
        </label>
        <span className="text-[10px] text-dm-muted">
          Floating Combat Text, shakes, pulses de cura
        </span>
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="outline" size="sm" onClick={handleClearGpuCache} leftIcon="🧹">
          Limpar Cache de Texturas GPU
        </Button>
        <Button variant="primary-gold" size="sm" onClick={handleSave}>
          Salvar Gráficos
        </Button>
      </div>
    </div>
  );
}

export default GraphicsTab;
