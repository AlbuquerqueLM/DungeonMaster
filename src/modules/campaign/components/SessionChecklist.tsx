/* ============================================================================
   DungeonMaster — SessionChecklist (Passo 08/50)
   Checklist de sessão com itens persistentes via IPC.
   ============================================================================ */

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { saveSessionChecklist, SaveSessionChecklistCommand } from '@core/campaigns';

interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

interface SessionChecklistProps {
  campaignId: string;
  initialItems: ChecklistItem[];
}

export function SessionChecklist({ campaignId, initialItems }: SessionChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>(initialItems);
  const [newItemText, setNewItemText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  const toggleItem = useCallback((id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  }, []);

  const addItem = useCallback(() => {
    if (!newItemText.trim()) return;
    const item: ChecklistItem = {
      id: crypto.randomUUID(),
      text: newItemText.trim(),
      done: false,
    };
    setItems((prev) => [...prev, item]);
    setNewItemText('');
  }, [newItemText]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const input: SaveSessionChecklistCommand = {
        campaign_id: campaignId,
        checklist_json: JSON.stringify(items),
      };
      const response = await saveSessionChecklist(input);
      setLastSaved(response.saved_at);
    } catch (err) {
      console.error('Erro ao salvar checklist:', err);
    } finally {
      setIsSaving(false);
    }
  }, [campaignId, items]);

  // Autosave quando itens mudam
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSave();
    }, 2000);
    return () => clearTimeout(timer);
  }, [items, handleSave]);

  const doneCount = items.filter((i) => i.done).length;
  const progress = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-subtle flex items-center justify-between border-b px-4 py-3">
        <h3 className="dm-font-display dm-text-base dm-text-primary">✅ Checklist da Sessão</h3>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <Badge variant={progress === 100 ? 'emerald' : 'slate'}>{progress}% concluído</Badge>
          )}
          {isSaving ? (
            <Button variant="ghost" size="sm" disabled>
              Salvando...
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={handleSave}>
              Salvar
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-auto p-4">
        {items.length === 0 ? (
          <div className="dm-text-xs dm-text-muted py-8 text-center">
            Nenhum item na checklist. Adicione itens abaixo.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="bg-surface/30 border-subtle flex items-center gap-3 rounded-md border p-3"
            >
              <button
                onClick={() => toggleItem(item.id)}
                className="hover:bg-elevated focus:ring-gold rounded border p-1 text-current transition-colors focus:outline-none focus:ring-1"
                aria-label={item.done ? 'Marcar como pendente' : 'Marcar como concluído'}
              >
                {item.done ? '✓' : '○'}
              </button>
              <span
                className={[
                  'dm-text-sm truncate',
                  item.done ? 'dm-text-muted line-through' : 'dm-text-primary',
                ].join(' ')}
              >
                {item.text}
              </span>
              <button
                onClick={() => removeItem(item.id)}
                className="dm-text-muted hover:dm-text-crimson p-1 transition-colors"
                aria-label="Remover item"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>

      <div className="border-subtle border-t p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            placeholder="Novo item da checklist..."
            className="dm-bg-interactive dm-text-primary border-subtle focus:ring-gold dm-font-ui w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-1"
          />
          <Button variant="primary-gold" size="sm" onClick={addItem} disabled={!newItemText.trim()}>
            Adicionar
          </Button>
        </div>
      </div>
      {lastSaved && (
        <div className="border-subtle dm-text-xs dm-text-muted border-t px-4 py-2 text-right">
          Salvo em: {new Date(lastSaved).toLocaleTimeString('pt-BR')}
        </div>
      )}
    </div>
  );
}
