/* ============================================================================
   DungeonMaster — QuestDetailModal (Passo 14/50)
   Visao ampla e imersiva de detalhamento de missao (split drawer).
   Permite ao narrador compreender todos os detalhes, rastrear sub-objetivos,
   mapear consequencias e vincular entidades do mundo.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@shared/components/ui';
import { Input } from '@shared/components/ui';
import { Button } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import type { QuestDetailDto } from '../types';
import { QUEST_DIFFICULTIES, QUEST_PRIORITIES, QUEST_STATUSES } from '../types';
import { getQuestDetails, updateQuestDetails, resolveQuestOutcome } from '../ipc';
import { useQuestStore } from '../store';

interface QuestDetailModalProps {
  questId: string;
  isOpen: boolean;
  onClose: () => void;
  onQuestUpdated: (quest: QuestDetailDto) => void;
}

export function QuestDetailModal({
  questId,
  isOpen,
  onClose,
  onQuestUpdated,
}: QuestDetailModalProps) {
  const { selectedQuestDetail, setQuestDetail } = useQuestStore();
  const [isResolving, setIsResolving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    description: string;
    faction_or_patron: string;
    icon_name: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen && (!selectedQuestDetail || selectedQuestDetail.id !== questId)) {
      loadQuestDetail();
    }
    if (!isOpen) {
      setEditDraft(null);
      setIsEditing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, questId, selectedQuestDetail?.id, setQuestDetail]);

  const loadQuestDetail = async () => {
    try {
      const response = await getQuestDetails(questId);
      setQuestDetail(response.quest);
    } catch (err) {
      console.error('Erro ao carregar detalhes da missao:', err);
    }
  };

  const handleEditStart = useCallback(() => {
    setEditDraft({
      title: selectedQuestDetail?.title ?? '',
      description: selectedQuestDetail?.description ?? '',
      faction_or_patron: selectedQuestDetail?.faction_or_patron ?? '',
      icon_name: selectedQuestDetail?.icon_name ?? '',
    });
    setIsEditing(true);
  }, [selectedQuestDetail]);

  const handleEditCancel = useCallback(() => {
    setIsEditing(false);
    setEditDraft(null);
  }, []);

  const handleEditSave = useCallback(async () => {
    if (!editDraft || !selectedQuestDetail) return;
    try {
      const updatePayload: {
        id: string;
        title: string;
        description: string;
        faction_or_patron?: string;
        icon_name?: string;
      } = {
        id: selectedQuestDetail.id,
        title: editDraft.title,
        description: editDraft.description,
      };
      if (editDraft.faction_or_patron) {
        updatePayload.faction_or_patron = editDraft.faction_or_patron;
      }
      if (editDraft.icon_name) {
        updatePayload.icon_name = editDraft.icon_name;
      }
      const response = await updateQuestDetails(updatePayload);
      setQuestDetail(response.quest);
      onQuestUpdated(response.quest);
      setIsEditing(false);
      setEditDraft(null);
    } catch (err) {
      console.error('Erro ao atualizar missao:', err);
    }
  }, [selectedQuestDetail, editDraft, setQuestDetail, onQuestUpdated]);

  const handleResolve = useCallback(async () => {
    if (!selectedQuestDetail) return;
    setIsResolving(true);
    try {
      const response = await resolveQuestOutcome({
        id: selectedQuestDetail.id,
        resolution_status: 'COMPLETED',
        outcome_notes: '',
        applied_consequences_summary: '',
      });
      setQuestDetail(response.quest);
      onQuestUpdated(response.quest);
    } catch (err) {
      console.error('Erro ao resolver missao:', err);
    } finally {
      setIsResolving(false);
    }
  }, [selectedQuestDetail, setQuestDetail, onQuestUpdated]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderObjectiveRow = (obj: any, idx: number) => (
    <div key={idx} className="hover:bg-interactive/30 flex items-center gap-3 px-4 py-3">
      <input type="checkbox" className="dm-accent-gold" defaultChecked={obj.completed} readOnly />
      <div className="min-w-0 flex-1">
        <div
          className={`dm-text-sm ${obj.completed ? 'dm-text-muted line-through' : 'dm-text-primary'}`}
        >
          {obj.name ?? `Objetivo ${idx + 1}`}
        </div>
        {obj.description && (
          <div className="dm-text-xs dm-text-muted mt-0.5">{obj.description}</div>
        )}
      </div>
      <Badge variant={obj.optional ? 'arcane' : 'slate'} className="dm-text-[10px] px-2">
        {obj.optional ? 'Opcional' : 'Principal'}
      </Badge>
    </div>
  );

  if (!selectedQuestDetail || selectedQuestDetail.id !== questId || !isOpen) {
    return null;
  }

  const detail = selectedQuestDetail;
  const statusConfig = QUEST_STATUSES.find((s) => s.id === detail.status);
  const priorityConfig = QUEST_PRIORITIES.find((p) => p.id === detail.priority);
  const difficultyConfig = QUEST_DIFFICULTIES.find((d) => d.id === detail.difficulty);

  const resolved =
    detail.status === 'COMPLETED' || detail.status === 'FAILED' || detail.status === 'ARCHIVED';
  const latestOutcome = detail.outcome_history[0];

  const objectives = (() => {
    try {
      return JSON.parse(detail.objectives_json || '[]');
    } catch {
      return [];
    }
  })();

  const rewards = (() => {
    try {
      return JSON.parse(detail.rewards_json || '{}');
    } catch {
      return {};
    }
  })();

  return (
    <Modal open={isOpen} onClose={onClose} title={detail.title} size="xl">
      <div className="flex h-full w-full overflow-hidden">
        {/* Cabecalho de comando & status */}
        <div className="dm-bg-elevated dm-border-subtle flex flex-col gap-3 border-b px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <RpgIcon
                  name={detail.icon_name ?? 'game-icons:quest-flag'}
                  size="lg"
                  variant="glow-gold"
                />
                <span className="dm-font-display dm-text-xl dm-text-primary font-bold">
                  {isEditing ? (
                    <Input
                      value={editDraft?.title ?? detail.title}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, title: e.target.value } : null))
                      }
                      className="border-none bg-transparent text-sm font-bold"
                      autoFocus
                    />
                  ) : (
                    detail.title
                  )}
                </span>
              </div>
              {detail.faction_or_patron && (
                <div className="mt-1 flex items-center gap-2">
                  <RpgIcon
                    name="game-icons:users"
                    size="xs"
                    className="dm-text-muted"
                    variant="default"
                  />
                  <span className="dm-text-sm dm-text-muted max-w-[200px] truncate">
                    {detail.faction_or_patron}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  statusConfig?.color === '#10B981'
                    ? 'emerald'
                    : statusConfig?.color === '#DC2626'
                      ? 'crimson'
                      : 'slate'
                }
                className="dm-text-xs"
              >
                {statusConfig?.label ?? detail.status}
              </Badge>
              <Badge
                variant={
                  priorityConfig?.color === '#DC2626'
                    ? 'crimson'
                    : priorityConfig?.color === '#F59E0B'
                      ? 'gold'
                      : priorityConfig?.color === '#6366F1'
                        ? 'arcane'
                        : 'emerald'
                }
                className="dm-text-xs"
              >
                {priorityConfig?.label ?? detail.priority}
              </Badge>
              <Badge variant="arcane" className="dm-text-xs">
                {difficultyConfig?.label ?? detail.difficulty}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleEditStart} disabled={isEditing}>
              {isEditing ? 'Editando…' : 'Editar'}
            </Button>
            {isEditing && (
              <>
                <Button variant="ghost" size="sm" onClick={handleEditCancel}>
                  Cancelar
                </Button>
                <Button variant="primary-gold" size="sm" onClick={handleEditSave}>
                  Salvar
                </Button>
              </>
            )}
            {!resolved && (
              <Button
                variant="danger-crimson"
                size="sm"
                onClick={handleResolve}
                disabled={isResolving}
              >
                {isResolving ? 'Encerrando…' : 'Registrar Desfecho'}
              </Button>
            )}
            {resolved && (
              <Badge variant="emerald" className="dm-text-xs px-2 py-1">
                Desfecho registrado
              </Badge>
            )}
          </div>
        </div>

        {/* Corpo: coluna principal + painel lateral */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Coluna principal */}
          <div className="lg:mr-6 lg:w-3/4">
            {/* Briefing & Contexto */}
            <div className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="dm-font-display dm-text-lg dm-text-primary">Briefing & Contexto</h3>
                <span className="dm-text-xs dm-text-muted">
                  Narrativa da missao e segredos do mestre
                </span>
              </div>
              <div className="dm-bg-slate dm-border-subtle overflow-hidden rounded-lg border">
                <div className="border-subtle/50 flex items-center gap-2 border-b px-4 py-2">
                  <button onClick={() => {}} className="dm-text-xs dm-text-primary font-medium">
                    Editar
                  </button>
                  <button
                    onClick={() => {}}
                    className="dm-text-xs dm-text-muted hover:dm-text-primary"
                  >
                    Preview
                  </button>
                </div>
                <div className="dm-text-sm dm-text-secondary whitespace-pre-wrap break-words p-4">
                  {detail.description ?? 'Sem descricao definida.'}
                </div>
              </div>
            </div>

            {/* Checklist Interativo de Objetivos */}
            <div className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="dm-font-display dm-text-lg dm-text-primary">Objetivos da Missao</h3>
                <span className="dm-text-xs dm-text-muted">
                  {detail.objectives_completed}/{detail.objectives_total} concluidos
                </span>
              </div>
              <div className="dm-bg-slate dm-border-subtle overflow-hidden rounded-lg border">
                <div className="bg-slate/50 mb-3 h-1.5 w-full overflow-hidden rounded-full">
                  <div
                    className="bg-gold/50 h-full transition-all duration-500"
                    style={{
                      width:
                        detail.objectives_total > 0
                          ? Math.round(
                              (detail.objectives_completed / detail.objectives_total) * 100
                            ).toString() + '%'
                          : '0%',
                    }}
                  />
                </div>
                <div className="divide-subtle/50 divide-y">
                  {objectives.length === 0 ? (
                    <div className="dm-text-xs dm-text-muted/50 p-4 text-center">
                      Nenhum objetivo definido. Adicione sub-objetivos para acompanhar o progresso.
                    </div>
                  ) : (
                    objectives.map(renderObjectiveRow)
                  )}
                </div>
              </div>
            </div>

            {/* Painel lateral */}
            <div className="lg:w-1/4">
              {/* Recompensas Estruturadas */}
              <div className="mb-6">
                <h4 className="dm-font-display dm-text-sm dm-text-primary mb-3">Recompensas</h4>
                <div className="dm-bg-slate dm-border-subtle space-y-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <span className="dm-text-xs dm-font-mono dm-text-secondary">XP Total</span>
                    <span className="dm-text-sm dm-text-primary">{rewards.xp ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="dm-text-xs dm-font-mono dm-text-secondary">Ouro (PO)</span>
                    <span className="dm-text-sm dm-text-accent-gold">{rewards.gold ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="dm-text-xs dm-font-mono dm-text-secondary">
                      Itens / Favores
                    </span>
                    <span className="dm-text-sm dm-text-primary max-w-[120px] truncate">
                      {rewards.items ?? '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Entidades Vinculadas */}
              <div className="mb-6">
                <h4 className="dm-font-display dm-text-sm dm-text-primary mb-3">
                  Entidades Vinculadas
                </h4>
                <div className="dm-bg-slate dm-border-subtle rounded-lg border p-4">
                  {detail.linked_entities.length === 0 ? (
                    <div className="dm-text-xs dm-text-muted/50 py-4 text-center">
                      Nenhuma entidade vinculada.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {detail.linked_entities.map((ent) => (
                        <div
                          key={ent.entity_id}
                          className="border-subtle/50 hover:bg-interactive/30 flex cursor-pointer items-center gap-2 rounded-md border p-2"
                        >
                          <RpgIcon
                            name={
                              ent.entity_type === 'location'
                                ? 'game-icons:village'
                                : 'game-icons:hooded-figure'
                            }
                            size="xs"
                            variant="default"
                          />
                          <span className="dm-text-xs dm-text-primary flex-1 truncate">
                            {ent.name}
                          </span>
                          <span className="dm-text-[10px] dm-text-muted">{ent.entity_type}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Arquivo de Desfecho */}
                {resolved && (
                  <div className="mb-6">
                    <h4 className="dm-font-display dm-text-sm dm-text-primary mb-3">
                      Arquivo de Desfecho
                    </h4>
                    <div className="dm-bg-emerald/10 dm-border-emerald/20 border-emerald/30 rounded-lg border p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="dm-text-xs dm-font-mono dm-text-emerald">📜</span>
                        <span className="dm-text-xs dm-font-mono dm-text-emerald font-bold">
                          Resultado registrado
                        </span>
                      </div>
                      <div className="dm-text-sm dm-text-emerald/90 whitespace-pre-wrap break-words">
                        {detail.outcome_notes ?? 'Sem notas de desfecho.'}
                      </div>
                      {latestOutcome?.applied_consequences_summary && (
                        <div className="mt-3">
                          <span className="dm-text-xs dm-font-mono dm-text-emerald mb-1 block">
                            Consequencias aplicadas:
                          </span>
                          <div className="dm-text-sm dm-text-emerald/80 whitespace-pre-wrap">
                            {latestOutcome.applied_consequences_summary}
                          </div>
                        </div>
                      )}
                      {latestOutcome?.session_timestamp && (
                        <div className="dm-text-muted mt-2 text-[10px]">
                          {latestOutcome.session_timestamp}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Painel de Consequencias (largura total) */}
            <div className="dm-bg-slate/50 border-subtle border-t p-6">
              <h3 className="dm-font-display dm-text-lg dm-text-primary mb-6">
                Consequencias no Mundo
              </h3>
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Positivas */}
                <div className="dm-bg-emerald/10 dm-border-emerald/20 border-emerald/30 rounded-lg border p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="dm-text-emerald font-bold">✦</span>
                    <h4 className="dm-font-display dm-text-sm dm-text-emerald font-bold">
                      Consequencias Positivas
                    </h4>
                  </div>
                  <div className="dm-text-sm dm-text-emerald/90 whitespace-pre-wrap break-words">
                    {detail.positive_consequences ?? 'Nenhuma consequencia positiva definida.'}
                  </div>
                </div>
                {/* Negativas */}
                <div className="dm-bg-crimson/10 dm-border-crimson/20 border-crimson/30 rounded-lg border p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="dm-text-crimson font-bold">⚔</span>
                    <h4 className="dm-font-display dm-text-sm dm-text-crimson font-bold">
                      Consequencias Negativas
                    </h4>
                  </div>
                  <div className="dm-text-sm dm-text-crimson/90 whitespace-pre-wrap break-words">
                    {detail.negative_consequences ?? 'Nenhuma consequencia negativa definida.'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
