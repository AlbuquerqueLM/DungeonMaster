/* ============================================================================
   DungeonMaster — Pagina de Fichas de Personagens (Passo 15/50)
   Galeria de fichas, cadastro/edicao, estudio de retrato/token, controle de
   XP/evolucao e anotacoes secretas do GM, integrado ao RuleSystem ativo.
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { useCampaignStore } from '@core/campaigns';
import { useActiveRuleSystem } from '@core/ruleSystems';
import {
  useCharacterSheetStore,
  type CharacterSheetSummary,
  type CreateCharacterSheetCommand,
} from '@modules/campaign/spreadsheets';
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
} from '@shared/components/ui';
import { CharacterSheetGallery } from './CharacterSheetGallery';
import { CharacterSheetFormModal } from './CharacterSheetFormModal';
import { TokenForgeModal } from './TokenForgeModal';
import { XpTracker } from './XpTracker';
import { MasterNotesEditor } from './MasterNotesEditor';
import { Add2eCharacterSheet } from '@modules/campaign/sheets/systems/add2e';
import { HuntersHuntedSheet } from '@modules/campaign/sheets/systems/hunters_hunted';
import { AvatarLegendsSheet } from '@modules/campaign/sheets/systems/avatar_legends';

export function CharacterSheetPage() {
  const { activeCampaignId } = useCampaignStore();
  const {
    sheets,
    activeSheet,
    isLoading,
    error,
    fetchSheets,
    createSheet,
    updateSheet,
    deleteSheet,
    selectSheet,
    appendEvolutionLog,
    setActiveSheet,
  } = useCharacterSheetStore();
  const { system_type, adapter, isLoaded, label } = useActiveRuleSystem();

  const [view, setView] = useState<'gallery' | 'detail'>('gallery');
  const [openForm, setOpenForm] = useState(false);
  const [openTokenForge, setOpenTokenForge] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formInput, setFormInput] = useState<Partial<CreateCharacterSheetCommand>>({});

  useEffect(() => {
    if (activeCampaignId) {
      fetchSheets(activeCampaignId);
    }
  }, [activeCampaignId, fetchSheets]);

  const handleNewSheet = useCallback(() => {
    setFormMode('create');
    setFormInput({
      campaign_id: activeCampaignId ?? '',
      title: '',
      player_name: '',
      is_npc: false,
      system_type: system_type ?? '',
    });
    setOpenForm(true);
  }, [activeCampaignId, system_type]);

  const handleEditSheet = useCallback((sheet: CharacterSheetSummary) => {
    setFormMode('edit');
    setFormInput({ title: sheet.name, player_name: sheet.player_name });
    setOpenForm(true);
  }, []);

  const handleSaveForm = useCallback(
    async (values: {
      title: string;
      player_name: string;
      is_npc: boolean;
      system_type: string;
    }) => {
      if (formMode === 'create') {
        const input: CreateCharacterSheetCommand = {
          campaign_id: activeCampaignId ?? '',
          title: values.title,
          player_name: values.player_name,
          is_npc: values.is_npc,
          system_type: values.system_type,
        };
        await createSheet(input);
      } else if (activeSheet) {
        await updateSheet({
          id: activeSheet.id,
          name: values.title,
          player_name: values.player_name,
        });
      }
      setOpenForm(false);
      setView('gallery');
    },
    [formMode, activeCampaignId, activeSheet, createSheet, updateSheet]
  );

  const handleDelete = useCallback(
    (id: string) => {
      if (window.confirm('Excluir esta ficha?')) {
        deleteSheet(id);
        setView('gallery');
        setActiveSheet(null);
      }
    },
    [deleteSheet, setActiveSheet]
  );

  const systemTypeLabel = label ?? system_type ?? 'Nao definido';

  if (!activeCampaignId) {
    return (
      <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon="🏰"
            title="Selecione uma Campanha"
            description="Escolha uma campanha para gerenciar suas fichas."
          />
        </div>
      </div>
    );
  }

  const isNpc = activeSheet?.is_npc;

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <header className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setView('gallery');
              setActiveSheet(null);
            }}
            className="dm-text-muted hover:dm-text-primary p-1 transition-colors"
            aria-label="Voltar"
          >
            ←
          </button>
          <div>
            <h1 className="dm-font-display dm-text-lg dm-text-primary">
              {view === 'detail' && activeSheet ? activeSheet.title : 'Fichas de Personagens'}
            </h1>
            <p className="dm-text-xs dm-text-muted">
              {activeCampaignId} • {systemTypeLabel}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {view === 'gallery' && (
            <Button variant="primary-gold" size="sm" onClick={handleNewSheet} leftIcon="✚">
              Nova Ficha
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        {view === 'gallery' ? (
          <div className="overflow-y-auto p-6">
            <CharacterSheetGallery
              sheets={sheets}
              isLoading={isLoading}
              error={error}
              onOpenDetail={(s) => selectSheet(s.id)}
              onEdit={handleEditSheet}
              onDelete={handleDelete}
            />
          </div>
        ) : (
          <div className="flex h-full w-full">
            <div className="dm-border-subtle dm-bg-slate hidden w-72 flex-col border-r md:flex">
              <div className="dm-border-subtle border-b p-4">
                <h2 className="dm-font-display dm-text-sm dm-text-primary mb-3">
                  Fichas da Campanha
                </h2>
                <CharacterSheetGallery
                  sheets={sheets}
                  isLoading={isLoading}
                  error={error}
                  onOpenDetail={(s) => selectSheet(s.id)}
                  compact
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {!activeSheet ? (
                <EmptyState
                  icon="📄"
                  title="Selecione uma Ficha"
                  description="Escolha uma ficha na lista ao lado para editar."
                />
              ) : (
                <>
                  <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="dm-font-display dm-text-xl dm-text-primary">
                        {activeSheet.title}
                      </h2>
                      <p className="dm-text-sm dm-text-muted">
                        {activeSheet.player_name} •{isNpc ? 'NPC' : 'PC'} •{' '}
                        {system_type ?? 'Sistema nao definido'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setOpenTokenForge(true)}
                        leftIcon="🎨"
                      >
                        Retrato / Token
                      </Button>
                      <Button
                        variant="danger-crimson"
                        size="sm"
                        onClick={() => handleDelete(activeSheet.id)}
                        leftIcon="🗑️"
                      >
                        Excluir
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-3">
                    <Card>
                      <CardHeader title="Ficha do Sistema" icon="🧾" />
                      <div className="space-y-4 p-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <label className="dm-block dm-text-xs dm-text-muted mb-1">Nome</label>
                            <Input
                              value={activeSheet.title}
                              onChange={(e) => {
                                void updateSheet({ id: activeSheet.id, name: e.target.value });
                              }}
                            />
                          </div>
                          <div>
                            <label className="dm-block dm-text-xs dm-text-muted mb-1">
                              Jogador
                            </label>
                            <Input
                              value={activeSheet.player_name}
                              onChange={(e) => {
                                void updateSheet({
                                  id: activeSheet.id,
                                  player_name: e.target.value,
                                });
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <label className="dm-block dm-text-xs dm-text-muted mb-1">
                            Sistema de Regras
                          </label>
                          <Select value={system_type ?? ''} disabled>
                            <option>{systemTypeLabel}</option>
                          </Select>
                          {!isLoaded && (
                            <p className="dm-text-xs dm-accent-crimson mt-1">
                              Sistema de regras nao carregado.
                            </p>
                          )}
                        </div>
                        <div className="col-span-2">
                          {system_type === 'ADD_2E' ? (
                            <Add2eCharacterSheet sheet={activeSheet!} />
                          ) : system_type === 'HUNTERS_HUNTED' ? (
                            <HuntersHuntedSheet sheet={activeSheet!} />
                          ) : system_type === 'AVATAR_LEGENDS' ? (
                            <AvatarLegendsSheet sheet={activeSheet!} />
                          ) : (
                            <>
                              <label className="dm-block dm-text-xs dm-text-muted mb-1">
                                Dados do Sistema (JSON)
                              </label>
                              <Textarea
                                value={activeSheet.system_data_json}
                                onChange={(e) => {
                                  void updateSheet({
                                    id: activeSheet.id,
                                    system_data_json: e.target.value,
                                  });
                                }}
                                rows={8}
                                placeholder="{}"
                              />
                              <div className="mt-2 flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={!adapter}
                                  onClick={async () => {
                                    try {
                                      const json = JSON.parse(activeSheet.system_data_json);
                                      await adapter!.validateSheetPayload(json);
                                      window.alert('Payload valido para o sistema de regras.');
                                    } catch (err) {
                                      window.alert(
                                        `Payload invalido: ${err instanceof Error ? err.message : err}`
                                      );
                                    }
                                  }}
                                  leftIcon="✅"
                                >
                                  Validar com Regra
                                </Button>
                                {adapter && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const tpl = adapter.getDefaultSheetTemplate();
                                      if (tpl) {
                                        void updateSheet({
                                          id: activeSheet.id,
                                          system_data_json: JSON.stringify(tpl, null, 2),
                                        });
                                      }
                                    }}
                                    leftIcon="📋"
                                  >
                                    Aplicar Modelo
                                  </Button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                        <div className="col-span-2">
                          <label className="dm-block dm-text-xs dm-text-muted mb-1">Retrato</label>
                          <div className="flex items-center gap-3">
                            {activeSheet.portrait_path ? (
                              <img
                                src={`dm-media://${activeSheet.portrait_path}`}
                                alt="Retrato"
                                className="border-subtle h-24 w-24 rounded-full border object-cover"
                              />
                            ) : (
                              <div className="border-subtle bg-elevated/30 text-muted flex h-24 w-24 items-center justify-center rounded-full border">
                                Sem retrato
                              </div>
                            )}
                            <span className="dm-text-xs dm-text-muted">
                              {activeSheet.portrait_path ?? 'Nenhum retrato definido'}
                            </span>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <label className="dm-block dm-text-xs dm-text-muted mb-1">
                            Token de Batalha
                          </label>
                          <div className="flex items-center gap-3">
                            {activeSheet.token_path ? (
                              <img
                                src={`dm-media://${activeSheet.token_path}`}
                                alt="Token"
                                className="border-subtle h-16 w-16 rounded border object-cover"
                              />
                            ) : (
                              <div className="border-subtle bg-elevated/30 text-muted flex h-16 w-16 items-center justify-center rounded border">
                                Sem token
                              </div>
                            )}
                            <span className="dm-text-xs dm-text-muted">
                              {activeSheet.token_path ?? 'Nenhum token definido'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>

                    <Card>
                      <CardHeader title="Evolucao & XP" icon="⭐" />
                      <div className="p-4">
                        <XpTracker sheet={activeSheet} onAppend={appendEvolutionLog} />
                      </div>
                    </Card>

                    <Card>
                      <CardHeader title="Anotacoes do Mestre" icon="🕵️" />
                      <div className="p-4">
                        <MasterNotesEditor sheet={activeSheet} />
                      </div>
                    </Card>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <Modal
        open={openForm}
        onClose={() => setOpenForm(false)}
        title={formMode === 'create' ? 'Nova Ficha' : 'Editar Ficha'}
        size="md"
      >
        <CharacterSheetFormModal
          mode={formMode}
          input={formInput}
          onSave={handleSaveForm}
          onClose={() => setOpenForm(false)}
        />
      </Modal>

      <Modal
        open={openTokenForge}
        onClose={() => setOpenTokenForge(false)}
        title="Estudio de Retrato / Token"
        size="xl"
      >
        <TokenForgeModal
          sheetId={activeSheet!.id}
          onClose={() => setOpenTokenForge(false)}
          onUploaded={() => {
            void fetchSheets(activeCampaignId!);
          }}
        />
      </Modal>
    </div>
  );
}
