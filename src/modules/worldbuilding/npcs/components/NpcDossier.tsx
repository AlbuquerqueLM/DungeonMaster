/* ============================================================================
   DungeonMaster — NpcDossier (Passo 21/50)
   Dossiê de interpretação do NPC com cabeçalho de identidade visual (retrato +
   token de batalha), metadados de interpretação, roteiro Q&A de diálogos e
   atributos de combate.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useNpcStore } from '../store';
import { Button, Input, Textarea } from '@shared/components/ui';
import { Panel } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { Copy } from 'lucide-react';
import type { Npc, NpcTab, DialogueQaEntry } from '../types';
import { NpcCombatStatBlock } from './NpcCombatStatBlock';

const TAB_LABELS: Record<NpcTab, string> = {
  identidade: 'Identidade',
  dialogo: 'Diálogo Q&A',
  combate: 'Combate',
};

interface NpcDossierProps {
  className?: string;
}

export function NpcDossier({ className }: NpcDossierProps) {
  const {
    details,
    activeNpc,
    isLoading,
    fetchDetails,
    updateNpc,
    statBlock,
    isStatBlockLoading,
    fetchStatBlock,
    spawnNpcInBattle,
    spawnResult,
    isSpawning,
  } = useNpcStore((s) => ({
    details: s.details,
    activeNpc: s.activeNpc,
    isLoading: s.isLoading,
    fetchDetails: s.fetchDetails,
    updateNpc: s.updateNpc,
    statBlock: s.statBlock,
    isStatBlockLoading: s.isStatBlockLoading,
    fetchStatBlock: s.fetchStatBlock,
    spawnNpcInBattle: s.spawnNpcInBattle,
    spawnResult: s.spawnResult,
    isSpawning: s.isSpawning,
  }));
  const spawnError = useNpcStore((s) => s.error);

  const currentNpc: Npc = details?.npc ?? activeNpc!;

  const [activeTab, setActiveTab] = useState<NpcTab>('identidade');
  const [editMode, setEditMode] = useState(false);
  const [localName, setLocalName] = useState('');
  const [localRole, setLocalRole] = useState('');
  const [localFaction, setLocalFaction] = useState('');
  const [localVoice, setLocalVoice] = useState('');
  const [localAppearance, setLocalAppearance] = useState('');
  const [localPersonality, setLocalPersonality] = useState('');
  const [localMotivations, setLocalMotivations] = useState('');
  const [localGmSecrets, setLocalGmSecrets] = useState('');
  const [localDisposition, setLocalDisposition] = useState<
    'ALLY' | 'NEUTRAL' | 'HOSTIL' | 'UNKNOWN'
  >('UNKNOWN');
  const [localStatus, setLocalStatus] = useState<'alive' | 'dead' | 'missing' | 'captured'>(
    'alive'
  );

  useEffect(() => {
    if (!activeNpc) return;
    setLocalName(activeNpc.name);
    setLocalRole(activeNpc.role_or_title ?? '');
    setLocalFaction(activeNpc.faction ?? '');
    setLocalVoice(activeNpc.voice_and_mannerisms ?? '');
    setLocalAppearance(activeNpc.appearance_summary ?? '');
    setLocalPersonality(activeNpc.personality_traits ?? '');
    setLocalMotivations(activeNpc.motivations ?? '');
    setLocalGmSecrets(activeNpc.gm_secret_notes ?? '');
    setLocalDisposition(activeNpc.disposition);
    setLocalStatus(activeNpc.status);
    // Carrega os detalhes hidratados (Q&A, local, missões).
    fetchDetails(activeNpc.id);
  }, [activeNpc, fetchDetails]);

  // Carrega o stat block quando a aba de Combate é aberta.
  useEffect(() => {
    if (activeTab === 'combate' && activeNpc) {
      fetchStatBlock(activeNpc.id);
    }
  }, [activeTab, activeNpc, fetchStatBlock]);

  const handleUpdate = useCallback(async () => {
    if (!currentNpc) return;
    try {
      await updateNpc({
        id: currentNpc.id,
        name: localName,
        ...(localRole ? { role_or_title: localRole } : {}),
        ...(localFaction ? { faction: localFaction } : {}),
        disposition: localDisposition,
        status: localStatus,
        ...(localVoice ? { voice_and_mannerisms: localVoice } : {}),
        ...(localAppearance ? { appearance_summary: localAppearance } : {}),
        ...(localPersonality ? { personality_traits: localPersonality } : {}),
        ...(localMotivations ? { motivations: localMotivations } : {}),
        ...(localGmSecrets ? { gm_secret_notes: localGmSecrets } : {}),
      });
      setEditMode(false);
    } catch {
      // erro já é tratado pelo store
    }
  }, [
    updateNpc,
    currentNpc,
    localName,
    localRole,
    localFaction,
    localDisposition,
    localStatus,
    localVoice,
    localAppearance,
    localPersonality,
    localMotivations,
    localGmSecrets,
  ]);

  const handleProjectPortrait = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('dm:live-project-image', {
        detail: {
          imageUrl: activeNpc?.portrait_path ?? '',
          title: activeNpc?.name ?? '',
          type: 'portrait',
        },
      })
    );
  }, [activeNpc]);

  const handleCopyText = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
  }, []);

  const dialogueQa = details?.dialogue_qa ?? [];

  if (!activeNpc) {
    return (
      <div
        className={[
          'dm-bg-obsidian dm-border-subtle flex flex-col gap-3 rounded-md border p-4',
          className,
        ]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-flex dm-items-center mb-2 gap-2">
          <span className="dm-text-[10px] dm-text-muted uppercase">Dossiê de NPC</span>
        </div>
        <div className="dm-text-muted dm-text-xs text-center">
          Selecione um NPC no catálogo à esquerda para ver seus detalhes.
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className={['dm-bg-obsidian dm-border-subtle rounded-md border p-4', className]
          .filter(Boolean)
          .join('')}
      >
        <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando dossiê...</div>
      </div>
    );
  }

  // Após o early return acima, activeNpc é garantido não-nulo.

  const dispositionCfg = {
    ALLY: { label: 'Aliado', color: '#10B981' },
    NEUTRAL: { label: 'Neutro', color: '#F59E0B' },
    HOSTIL: { label: 'Hostil', color: '#DC2626' },
    UNKNOWN: { label: 'Desconhecido', color: '#9CA3AF' },
  }[currentNpc.disposition];

  return (
    <div
      className={['dm-bg-obsidian dm-border-subtle flex h-full flex-col overflow-hidden', className]
        .filter(Boolean)
        .join('')}
    >
      {/* Cabeçalho de identidade visual */}
      <div className="dm-border-subtle flex items-center justify-between border-b px-4 py-3">
        <div className="dm-flex dm-items-center gap-3">
          <h2 className="dm-font-display dm-text-base dm-text-primary">{currentNpc.name}</h2>
          <span className="dm-flex dm-items-center dm-text-[10px] dm-text-muted gap-1">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: dispositionCfg.color }}
            />
            <span>{dispositionCfg.label}</span>
          </span>
        </div>
        <div className="dm-flex dm-items-center gap-2">
          <button
            onClick={() => setEditMode(!editMode)}
            className="dm-text-xs dm-text-muted hover:dm-text-primary"
          >
            {editMode ? 'Concluir' : 'Editar'}
          </button>
          <button
            onClick={() => {
              if (details?.home_location) {
                window.dispatchEvent(
                  new CustomEvent('dm:open-location', {
                    detail: { locationId: details.home_location.id },
                  })
                );
              }
            }}
            className="dm-text-xs dm-text-muted hover:dm-text-primary"
            disabled={!details?.home_location}
          >
            Ir para o Lugar
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <Panel header="Identidade Visual">
          <div className="dm-flex dm-items-start gap-4">
            {/* Retrato */}
            <div className="dm-flex dm-flex-col dm-items-center gap-3">
              {currentNpc.portrait_path ? (
                <img
                  src={currentNpc.portrait_path}
                  alt={currentNpc.name}
                  className="dm-w-40 dm-h-40 dm-rounded-full dm-border-strong dm-border-gold object-cover"
                />
              ) : (
                <div className="dm-w-40 dm-h-40 dm-rounded-full dm-bg-interactive dm-border-subtle dm-border dm-flex dm-items-center dm-justify-center">
                  <RpgIcon
                    name="game-icons:hooded-figure"
                    size="lg"
                    variant="default"
                    className="dm-text-muted"
                  />
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleProjectPortrait}
                disabled={!currentNpc.portrait_path}
              >
                Projetar Retrato no Live
              </Button>
            </div>

            {/* Token de batalha */}
            <div className="dm-flex dm-flex-col dm-items-center gap-3">
              {currentNpc.token_path ? (
                <img
                  src={currentNpc.token_path}
                  alt={`Token: ${currentNpc.name}`}
                  className="dm-w-24 dm-h-24 dm-rounded dm-border-strong dm-border-gold object-cover"
                />
              ) : (
                <div className="dm-w-24 dm-h-24 dm-rounded dm-bg-interactive dm-border-subtle dm-border dm-flex dm-items-center dm-justify-center">
                  <RpgIcon
                    name="game-icons:pawn"
                    size="md"
                    variant="default"
                    className="dm-text-muted"
                  />
                </div>
              )}
              <Button variant="outline" size="sm">
                Abrir Forja de Token
              </Button>
            </div>
          </div>

          {editMode && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Nome</label>
                <Input value={localName} onChange={(e) => setLocalName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">
                  Ocupação / Título
                </label>
                <Input value={localRole} onChange={(e) => setLocalRole(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="dm-block dm-text-[10px] dm-text-muted uppercase">Facção</label>
                <Input value={localFaction} onChange={(e) => setLocalFaction(e.target.value)} />
              </div>
              <div className="dm-flex dm-justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleUpdate}
                  disabled={!localName.trim()}
                >
                  Salvar
                </Button>
              </div>
            </div>
          )}
        </Panel>

        {/* Metadados de interpretação */}
        <div className="mt-4 space-y-4">
          <div className="dm-grid dm-grid-cols-1 md:dm-grid-cols-2 gap-4">
            <Panel header="Voz, Trejeitos & Aparência">
              <div className="dm-flex dm-flex-col gap-2">
                <div className="dm-text-[10px] dm-text-muted uppercase">Voz e Trejeitos</div>
                {editMode ? (
                  <Textarea
                    value={localVoice}
                    onChange={(e) => setLocalVoice(e.target.value)}
                    rows={3}
                  />
                ) : (
                  <p className="dm-text-xs dm-text-secondary italic">
                    {localVoice || 'Não definido'}
                  </p>
                )}
                <div className="dm-text-[10px] dm-text-muted uppercase">Aparência</div>
                {editMode ? (
                  <Textarea
                    value={localAppearance}
                    onChange={(e) => setLocalAppearance(e.target.value)}
                    rows={3}
                  />
                ) : (
                  <p className="dm-text-xs dm-text-secondary italic">
                    {localAppearance || 'Não definido'}
                  </p>
                )}
              </div>
            </Panel>

            <Panel header="Personalidade, Motivações & Segredos">
              <div className="dm-flex dm-flex-col gap-2">
                <div className="dm-text-[10px] dm-text-muted uppercase">Personalidade</div>
                {editMode ? (
                  <Textarea
                    value={localPersonality}
                    onChange={(e) => setLocalPersonality(e.target.value)}
                    rows={3}
                  />
                ) : (
                  <p className="dm-text-xs dm-text-secondary italic">
                    {localPersonality || 'Não definido'}
                  </p>
                )}
                <div className="dm-text-[10px] dm-text-muted uppercase">Motivações</div>
                {editMode ? (
                  <Textarea
                    value={localMotivations}
                    onChange={(e) => setLocalMotivations(e.target.value)}
                    rows={3}
                  />
                ) : (
                  <p className="dm-text-xs dm-text-secondary italic">
                    {localMotivations || 'Não definido'}
                  </p>
                )}
                <div className="dm-text-[10px] dm-text-muted uppercase">Segredos do Mestre</div>
                <Textarea
                  value={localGmSecrets}
                  onChange={(e) => setLocalGmSecrets(e.target.value)}
                  rows={3}
                  className="dm-bg-accent-crimson/5 dm-border-crimson/20 dm-text-xs dm-text-primary focus:dm-outline-none rounded border"
                />
              </div>
            </Panel>
          </div>

          <div className="dm-flex dm-justify-end mt-2">
            {editMode && (
              <>
                <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary-gold"
                  size="sm"
                  onClick={handleUpdate}
                  disabled={!localName.trim()}
                >
                  Salvar Alterações
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Abas de conteúdo */}
        <div className="dm-border-subtle mb-4 flex gap-4 overflow-x-auto border-b px-4 py-2">
          {(['identidade', 'dialogo', 'combate'] as NpcTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={[
                'dm-flex dm-items-center dm-px-3 dm-py-2 dm-rounded-md dm-text-xs dm-font-ui gap-2 transition-colors',
                activeTab === tab
                  ? 'dm-bg-accent-gold/10 dm-border-gold dm-text-primary'
                  : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-elevated',
              ].join('')}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>

        {/* Conteúdo da aba */}
        <div className="space-y-4">
          {activeTab === 'identidade' && (
            <div className="dm-bg-obsidian dm-border-subtle rounded-md border p-4">
              <div className="dm-text-muted dm-text-xs py-8 text-center">
                Use a aba "Identidade Visual" acima para editar os dados do NPC.
              </div>
            </div>
          )}
          {activeTab === 'dialogo' && (
            <NpcDialogueQaSection
              entries={dialogueQa}
              onCopy={handleCopyText}
              npcName={currentNpc.name}
            />
          )}
          {activeTab === 'combate' && (
            <NpcCombatStatBlock
              npc={currentNpc}
              systemType="ADD_2E"
              statBlock={statBlock}
              isStatBlockLoading={isStatBlockLoading}
              spawnResult={spawnResult}
              isSpawning={isSpawning}
              spawnError={spawnError}
              onSpawn={(campaignId, npcId, quantity) =>
                spawnNpcInBattle(campaignId, npcId, quantity)
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   NpcDialogueQaSection — Roteiro de Perguntas & Respostas
   ============================================================================ */

function NpcDialogueQaSection({
  entries,
  onCopy,
  npcName,
}: {
  entries: DialogueQaEntry[];
  onCopy: (text: string) => void;
  npcName: string;
}) {
  const [query, setQuery] = useState('');

  const filtered = entries.filter(
    (e) =>
      !query ||
      e.question.toLowerCase().includes(query.toLowerCase()) ||
      e.answer.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="dm-bg-obsidian dm-border-subtle rounded-md border p-4">
      <div className="dm-flex dm-items-center mb-3 gap-2">
        <span className="dm-text-[10px] dm-text-muted flex-1 uppercase">
          Roteiro de Diálogo Q&A
        </span>
        <span className="dm-text-[10px] dm-accent-gold">{filtered.length} pergunta(s)</span>
      </div>

      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar pergunta ou resposta..."
        className="dm-text-xs"
      />

      <div className="mt-3 space-y-2">
        {filtered.length === 0 ? (
          <div className="dm-text-muted dm-text-[10px] py-4 text-center">
            Nenhuma pergunta cadastrada para este NPC.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="dm-bg-interactive dm-border-subtle rounded-md border p-3 transition-colors"
            >
              <div className="dm-flex dm-items-center dm-justify-between mb-2">
                <span className="dm-text-[10px] dm-font-mono dm-text-primary">
                  {entry.question}
                </span>
                {entry.topic && (
                  <span className="dm-text-[10px] dm-font-mono dm-text-muted">#{entry.topic}</span>
                )}
                {entry.reveal_condition && (
                  <span className="dm-text-[10px] dm-text-accent-crimson dm-font-mono">
                    ⚠ {entry.reveal_condition}
                  </span>
                )}
              </div>
              <div className="dm-text-sm dm-text-secondary mb-2">"{entry.answer}"</div>
              <div className="dm-flex dm-items-center gap-2">
                <button
                  onClick={() => onCopy(entry.answer)}
                  className="dm-text-[10px] dm-text-primary hover:underline"
                >
                  <Copy className="mr-1 h-3 w-3" />
                  Copiar Fala
                </button>
                <button
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('dm:live-send-message', {
                        detail: {
                          speaker: npcName,
                          message: entry.answer,
                        },
                      })
                    );
                  }}
                  className="dm-text-[10px] dm-accent-gold hover:dm-text-accent-gold-hover"
                >
                  Enviar no Live
                </button>
                <span className="dm-text-[10px] dm-font-mono">
                  {entry.revealed ? '✓ Revelado' : '○ Oculto'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   Fim do NpcDossier
   ============================================================================ */
