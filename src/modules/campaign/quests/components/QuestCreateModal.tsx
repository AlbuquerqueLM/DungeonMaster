/* ============================================================================
   DungeonMaster — QuestCreateModal (Passo 13/50)
   Modal de criação de missão com validação de título, prioridade,
   dificuldade e status inicial.
   ============================================================================ */

import { useCallback, useState } from 'react';
import { Modal } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { Select } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import type {
  QuestDifficulty,
  QuestPriority,
  QuestStatus,
} from '../types';
import { QUEST_STATUSES, QUEST_PRIORITIES, QUEST_DIFFICULTIES } from '../types';

interface QuestCreateModalProps {
  campaignId: string;
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; status: QuestStatus; priority?: QuestPriority; difficulty?: QuestDifficulty }) => void;
}

export function QuestCreateModal({
  campaignId,
  isOpen,
  onClose,
  onCreate,
}: QuestCreateModalProps) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<QuestStatus>('BACKLOG');
  const [priority, setPriority] = useState<QuestPriority>('MEDIUM');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>('MODERATE');

  const handleSubmit = useCallback(() => {
    if (!title.trim()) return;
    onCreate({ title: title.trim(), status, priority, difficulty });
  }, [title, status, priority, difficulty, onCreate]);

  return (
    <Modal open={isOpen} onClose={onClose} title="Nova Missão">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <RpgIcon name="game-icons:quest-flag" size="sm" variant="default" />
          <label className="dm-text-xs dm-font-ui dm-text-secondary">Título da missão</label>
        </div>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Recuperar o Cristal da Luz"
          className="text-sm"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
        />

        <div className="grid gap-2 md:grid-cols-3">
          <div>
            <label className="dm-text-xs dm-font-ui dm-text-secondary mb-1 block">Status inicial</label>
            <Select
              value={status}
              onValueChange={(value: QuestStatus) => setStatus(value)}
            >
              {QUEST_STATUSES.map((s) => (
                <Select.Item key={s.id} value={s.id}>
                  {s.label}
                </Select.Item>
              ))}
            </Select>
          </div>
          <div>
            <label className="dm-text-xs dm-font-ui dm-text-secondary mb-1 block">Prioridade</label>
            <Select
              value={priority}
              onValueChange={(value: QuestPriority) => setPriority(value)}
            >
              {QUEST_PRIORITIES.map((p) => (
                <Select.Item key={p.id} value={p.id}>
                  {p.label}
                </Select.Item>
              ))}
            </Select>
          </div>
          <div>
            <label className="dm-text-xs dm-font-ui dm-text-secondary mb-1 block">Dificuldade</label>
            <Select
              value={difficulty}
              onValueChange={(value: QuestDifficulty) => setDifficulty(value)}
            >
              {QUEST_DIFFICULTIES.map((d) => (
                <Select.Item key={d.id} value={d.id}>
                  {d.label}
                </Select.Item>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary-gold" size="sm" onClick={handleSubmit} disabled={!title.trim()}>
            Criar Missão
          </Button>
        </div>
      </div>
    </Modal>
  );
}
