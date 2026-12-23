/* ============================================================================
   DungeonMaster — Configurações Gerais (Passo 39/50)
   Painel administrativo completo para ajustar o comportamento técnico do
   DungeonMaster, gerenciar backups, limpar mídias não utilizadas e
   personalizar atalhos de teclado.
   ============================================================================ */

import { useEffect } from 'react';
import { useSettingsStore } from '../store';
import { Button, Card } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { SettingsTab } from '../types';

import { AppearanceTab } from './AppearanceTab';
import { GraphicsTab } from './GraphicsTab';
import { LiveTab } from './LiveTab';
import { BackupsTab } from './BackupsTab';
import { HotkeysTab } from './HotkeysTab';
import { DiagnosticsTab } from './DiagnosticsTab';

export function GeneralSettingsPage() {
  const { activeTab, setActiveTab, error, clearError, fetchSettings, settings } = useSettingsStore(
    (s) => ({
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      error: s.error,
      clearError: s.clearError,
      fetchSettings: s.fetchSettings,
      settings: s.settings,
    })
  );

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  if (error) {
    return (
      <Card className="mx-auto mt-10 max-w-2xl p-6 text-center">
        <div className="mb-4 flex items-center justify-center gap-2">
          <RpgIcon name="game-icons:alert" size={24} className="text-dm-accent-crimson" />
          <span className="text-sm font-semibold text-dm-accent-crimson">Erro</span>
        </div>
        <p className="text-sm text-dm-muted">{error}</p>
        <Button variant="ghost" onClick={clearError} className="mt-2">
          Dismiss
        </Button>
      </Card>
    );
  }

  return (
    <div className="dm-bg-obsidian dm-border-subtle flex h-full flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Configurações</h2>
          <p className="text-sm text-dm-muted">
            Ajuste o comportamento técnico do DungeonMaster, gerencie backups e personalize atalhos
            de teclado.
          </p>
        </div>
        <Button variant="ghost" onClick={clearError} disabled={!error}>
          Limpar erro
        </Button>
      </div>

      <div className="flex gap-1 border-b border-[#2d2d3a] pb-3">
        {[
          { value: 'APPEARANCE', label: 'Aparência & Ergonomia', icon: 'game-icons:palette' },
          { value: 'GRAPHICS', label: 'Gráficos & Performance', icon: 'game-icons:film-strip' },
          { value: 'LIVE', label: 'Modo Live & Rede', icon: 'game-icons:globe' },
          { value: 'BACKUPS', label: 'Backups & Armazenamento', icon: 'game-icons:safe' },
          { value: 'HOTKEYS', label: 'Atalhos de Teclado', icon: 'game-icons:keyboard' },
          { value: 'DIAGNOSTICS', label: 'Diagnóstico & Sobre', icon: 'game-icons:information' },
        ].map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value as SettingsTab)}
              className={`border-b-2 px-4 py-2 text-xs transition-colors ${
                isActive
                  ? 'border-[#d4af3a] bg-[#1a1a1a] text-[#d4af3a]'
                  : 'hover:text-dm-primary border-transparent text-dm-muted hover:bg-[#17171e]'
              }`}
            >
              <RpgIcon name={tab.icon} size={14} className="mr-1" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'APPEARANCE' && <AppearanceTab settings={settings} />}
        {activeTab === 'GRAPHICS' && <GraphicsTab settings={settings} />}
        {activeTab === 'LIVE' && <LiveTab settings={settings} />}
        {activeTab === 'BACKUPS' && <BackupsTab />}
        {activeTab === 'HOTKEYS' && <HotkeysTab settings={settings} />}
        {activeTab === 'DIAGNOSTICS' && <DiagnosticsTab />}
      </div>
    </div>
  );
}

export default GeneralSettingsPage;
