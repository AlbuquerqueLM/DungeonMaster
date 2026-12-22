/* ============================================================================
   DungeonMaster — Modal de Criacao/Edicao de Ficha (Passo 15/50)
   ============================================================================ */

import { useState } from 'react';
import type { CreateCharacterSheetCommand, UpdateCharacterSheetCommand } from '../types';
import { Button, Input, Select } from '@shared/components/ui';

export interface CharacterSheetFormModalProps {
  mode: 'create' | 'edit';
  input: Partial<CreateCharacterSheetCommand> & Partial<UpdateCharacterSheetCommand>;
  onSave: (values: {
    title: string;
    player_name: string;
    is_npc: boolean;
    system_type: string;
  }) => void;
  onClose: () => void;
}

const SYSTEM_TYPES: { value: string; label: string }[] = [
  { value: 'ADD_2E', label: 'ADD 2e - Dungeons & Dragons' },
  { value: 'HUNTERS_HUNTED', label: 'Hunters & Hunted' },
  { value: 'AVATAR_LEGENDS', label: 'Avatar: Legends' },
];

export function CharacterSheetFormModal({
  mode,
  input,
  onSave,
  onClose,
}: CharacterSheetFormModalProps) {
  const [title, setTitle] = useInputState(input.title ?? '');
  const [playerName, setPlayerName] = useInputState(input.player_name ?? '');
  const [isNpc, setIsNpc] = useState<boolean>(Boolean(input.is_npc));
  const [systemType, setSystemType] = useInputState(input.system_type ?? SYSTEM_TYPES[0]!.value);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title,
      player_name: playerName,
      is_npc: isNpc,
      system_type: systemType,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted mb-1">Nome da ficha</label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>
      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted mb-1">Nome do jogador</label>
        <Input value={playerName} onChange={(e) => setPlayerName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted mb-1">Tipo</label>
        <div className="flex items-center gap-2">
          <input
            id="is-npc"
            type="checkbox"
            checked={isNpc}
            onChange={(e) => setIsNpc(e.target.checked)}
            className="dm-bg-interactive dm-border dm-text-crimson focus:dm-ring-gold rounded"
          />
          <label htmlFor="is-npc" className="dm-text-sm dm-text-primary">
            Personagem Nao-Jogador (NPC)
          </label>
        </div>
      </div>
      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted mb-1">Sistema de regras</label>
        <Select value={systemType} onChange={(e) => setSystemType(e.target.value)}>
          {SYSTEM_TYPES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="primary-gold" size="sm" type="submit" disabled={!title.trim()}>
          {mode === 'create' ? 'Criar Ficha' : 'Salvar Alteracoes'}
        </Button>
      </div>
    </form>
  );
}

function useInputState(initial: string) {
  const [value, setValue] = useState(initial);
  return [value, setValue] as const;
}
