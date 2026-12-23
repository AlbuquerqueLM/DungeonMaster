/* ============================================================================
   DungeonMaster — HotkeysTab (Passo 39/50)
   Aba de atalhos de teclado: tabela interativa com edição de combinações.
   ============================================================================ */

import { useState } from 'react';
import { Input, Button } from '@shared/components/ui';
import { useSettingsStore } from '../store';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { AppSettingsDto } from '../types';

interface HotkeysTabProps {
  settings: AppSettingsDto;
}

const HOTKEY_ENTRIES: { action: string; label: string; default: string }[] = [
  { action: 'undo', label: 'Desfazer', default: 'Ctrl+Z' },
  { action: 'redo', label: 'Refazer', default: 'Ctrl+Y' },
  { action: 'next_turn', label: 'Próximo Turno', default: 'Space' },
  { action: 'measure', label: 'Régua', default: 'R' },
  { action: 'damage', label: 'Dano', default: 'D' },
  { action: 'heal', label: 'Cura', default: 'H' },
  { action: 'toggle_fullscreen', label: 'Tela Cheia', default: 'F11' },
  { action: 'toggle_sidebar', label: 'Recolher Sidebar', default: 'Ctrl+\\' },
  { action: 'command_palette', label: 'Command Palette', default: 'Ctrl+K' },
];

export function HotkeysTab({ settings }: HotkeysTabProps) {
  const { updateHotkey, resetHotkeys } = useSettingsStore((s) => ({
    updateHotkey: s.updateHotkey,
    resetHotkeys: s.resetHotkeys,
  }));

  const [editingAction, setEditingAction] = useState<string | null>(null);
  const [newKeyCombo, setNewKeyCombo] = useState('');

  const handleSaveHotkey = async (action: string) => {
    if (!newKeyCombo.trim()) return;
    await updateHotkey(action, newKeyCombo.trim());
    setNewKeyCombo('');
    setEditingAction(null);
  };

  return (
    <div className="space-y-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-dm-primary text-sm font-semibold">Atalhos de Teclado</span>
        <span className="text-[10px] text-dm-muted">
          Clique em um atalho para gravar nova combinação
        </span>
      </div>

      <div className="space-y-1">
        {HOTKEY_ENTRIES.map((entry) => {
          const isEditing = editingAction === entry.action;
          const currentValue = settings.custom_hotkeys[entry.action] || entry.default;
          return (
            <div
              key={entry.action}
              className={`flex items-center justify-between rounded border p-2 ${isEditing ? 'border-[#d4af3a] bg-[#1a1a1a]' : 'border-transparent hover:border-[#2d2d3a] hover:bg-[#17171e]'}`}
            >
              <div className="flex items-center gap-2">
                <RpgIcon name="game-icons:keyboard" size={14} className="text-dm-muted" />
                <span className="text-dm-primary text-xs">{entry.label}</span>
              </div>
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={newKeyCombo}
                    onChange={(e) => setNewKeyCombo(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveHotkey(entry.action);
                      }
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        setEditingAction(null);
                        setNewKeyCombo('');
                      }
                    }}
                    placeholder="Pressione tecla"
                    className="w-32 text-center text-xs"
                    autoFocus
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingAction(null);
                      setNewKeyCombo('');
                    }}
                  >
                    ✕
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingAction(entry.action);
                    setNewKeyCombo(currentValue);
                  }}
                >
                  {currentValue}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="outline" size="sm" onClick={resetHotkeys}>
          Redefinir Padrões
        </Button>
      </div>
    </div>
  );
}

export default HotkeysTab;
