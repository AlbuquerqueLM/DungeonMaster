/* ============================================================================
   DungeonMaster — NpcCreateModal (Passo 21/50)
   Modal de criação de um novo NPC: nome, ocupação, facção, disposição,
   status, vínculo com lugar e roteiro Q&A inicial.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { useNpcStore } from '../store';
import { Button, Input, Select, Textarea } from '@shared/components/ui';
import type { NpcDisposition, NpcStatus } from '../types';
interface NpcCreateModalProps {
  onClose: () => void;
  onSuccess: (npcId: string) => void;
  campaignId: string;
}

export function NpcCreateModal({ onClose, onSuccess, campaignId }: NpcCreateModalProps) {
  const { createNpc } = useNpcStore((s) => ({ createNpc: s.createNpc }));

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [faction, setFaction] = useState('');
  const [disposition, setDisposition] = useState<NpcDisposition>('UNKNOWN');
  const [status, setStatus] = useState<NpcStatus>('alive');
  const [homeLocationId, setHomeLocationId] = useState<string | null>(null);
  const [voice, setVoice] = useState('');
  const [appearance, setAppearance] = useState('');
  const [dialogueQa, setDialogueQa] = useState('');

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) return;
    try {
      const npc = await createNpc({
        campaign_id: campaignId,
        name: name.trim(),
        ...(role ? { role_or_title: role } : {}),
        ...(faction ? { faction } : {}),
        disposition,
        status,
        ...(homeLocationId ? { home_location_id: homeLocationId } : {}),
        ...(voice ? { voice_and_mannerisms: voice } : {}),
        ...(appearance ? { appearance_summary: appearance } : {}),
        ...(dialogueQa ? { dialogue_qa_json: dialogueQa } : {}),
      });
      onSuccess(npc.id);
      onClose();
    } catch {
      // erro já é tratado pelo store
    }
  }, [
    createNpc,
    campaignId,
    name,
    role,
    faction,
    disposition,
    status,
    homeLocationId,
    voice,
    appearance,
    dialogueQa,
    onClose,
    onSuccess,
  ]);

  const DISPOSITION_OPTIONS: Record<NpcDisposition, string> = {
    ALLY: 'Aliado',
    NEUTRAL: 'Neutro',
    HOSTIL: 'Hostil',
    UNKNOWN: 'Desconhecido',
  };

  const STATUS_OPTIONS: Record<NpcStatus, string> = {
    alive: 'Vivo',
    dead: 'Morto',
    missing: 'Desaparecido',
    captured: 'Preso',
  };

  return (
    <div className="bg-dm-bg-void/60 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="dm-bg-elevated dm-border-strong w-full max-w-md rounded-lg border p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="dm-font-display dm-text-base dm-text-primary">Novo NPC</h3>
          <button
            onClick={onClose}
            className="dm-text-muted hover:dm-text-primary rounded-sm p-1 transition-colors"
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Nome</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Garrick, o Ferreiro"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Ocupação / Título
            </label>
            <Input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Ex: Ferreiro-Mor"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Facção</label>
            <Input
              value={faction}
              onChange={(e) => setFaction(e.target.value)}
              placeholder="Ex: Guilda dos Ferreiros"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Disposição</label>
            <Select
              value={disposition}
              onChange={(e) => setDisposition(e.target.value as NpcDisposition)}
            >
              {Object.entries(DISPOSITION_OPTIONS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Status</label>
            <Select value={status} onChange={(e) => setStatus(e.target.value as NpcStatus)}>
              {Object.entries(STATUS_OPTIONS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Lugar de residência
            </label>
            <Select
              value={homeLocationId ?? ''}
              onChange={(e) => setHomeLocationId(e.target.value || null)}
            >
              <option value="">Nenhum</option>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Voz e Trejeitos
            </label>
            <Input
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              placeholder="Ex: Voz grave e trejeitos com o martelo"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Aparência</label>
            <Input
              value={appearance}
              onChange={(e) => setAppearance(e.target.value)}
              placeholder="Ex: Braçal forte, avental de couro"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
              Roteiro Q&A (JSON)
            </label>
            <Textarea
              value={dialogueQa}
              onChange={(e) => setDialogueQa(e.target.value)}
              rows={3}
              placeholder='[{"question":"...","answer":"...","topic":"Segredos"}]'
            />
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary-gold" size="sm" onClick={handleSubmit} disabled={!name.trim()}>
              Criar NPC
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
