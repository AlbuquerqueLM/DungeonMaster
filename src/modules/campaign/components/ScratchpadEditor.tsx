/* ============================================================================
   DungeonMaster — ScratchpadEditor (Passo 08/50)
   Editor de anotações do mestre com autosave persistente via IPC.
   ============================================================================ */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Textarea } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { saveCampaignScratchpad, SaveScratchpadCommand } from '@core/campaigns';

interface ScratchpadEditorProps {
  campaignId: string;
  initialContent: string;
}

export function ScratchpadEditor({ campaignId, initialContent }: ScratchpadEditorProps) {
  const [content, setContent] = useState(initialContent);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    setSaveError(null);
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const input: SaveScratchpadCommand = {
        campaign_id: campaignId,
        content_markdown: content,
      };
      const response = await saveCampaignScratchpad(input);
      setLastSaved(response.saved_at);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar scratchpad.');
    } finally {
      setIsSaving(false);
    }
  }, [campaignId, content]);

  // Autosave: salva quando o usuário para de digitar por 2 segundos
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      handleSave();
    }, 2000);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [content, handleSave]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-subtle flex items-center justify-between border-b px-4 py-3">
        <h3 className="dm-font-display dm-text-base dm-text-primary">📝 Scratchpad do Mestre</h3>
        <div className="flex items-center gap-2">
          {lastSaved && (
            <span className="dm-text-xs dm-text-muted">
              Salvo em: {new Date(lastSaved).toLocaleTimeString('pt-BR')}
            </span>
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
      <div className="flex-1 overflow-auto p-4">
        <Textarea
          ref={contentRef}
          value={content}
          onChange={handleChange}
          rows={20}
          className="dm-font-mono dm-text-sm h-full resize-none"
          placeholder="Anotações da sessão, ideias de enredo, NPCs, ganchos de aventura..."
        />
      </div>
      {saveError && (
        <div className="border-crimson/30 bg-crimson/10 dm-text-xs dm-text-crimson border-b p-3">
          {saveError}
        </div>
      )}
    </div>
  );
}
