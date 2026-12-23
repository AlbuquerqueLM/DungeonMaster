/* ============================================================================
   DungeonMaster — ConditionManagerPopover (Passo 29/50)
   Gerenciador de condições para um combatente.
   Permite aplicar, editar e remover condições com presets por sistema de RPG.
   ============================================================================ */

import { useMemo, useState } from 'react';
import { Button, Badge, Panel, Card, EmptyState } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import {
  Combatant,
  ConditionCategory,
  CONDITION_CATEGORIES,
  ConditionDurationType,
  CONDITION_DURATION_TYPES,
  ConditionTickTiming,
  CONDITION_TICK_TIMINGS,
} from '../types';
import { CONDITION_PRESETS_BY_SYSTEM } from './conditionPresets';

interface ConditionManagerPopoverProps {
  open: boolean;
  combatant: Combatant | null;
  campaignSystemType?: string;
  onClose: () => void;
  onApply: (input: {
    name: string;
    icon_name: string;
    color_hex: string;
    category: ConditionCategory;
    description: string;
    mechanical_effect_summary: string;
    duration_type: ConditionDurationType;
    duration_value: number | null;
    tick_timing: ConditionTickTiming;
    source_combatant_id: string | null;
    recurring_trigger: string | null;
  }) => void;
  onRemove: (conditionId: string) => void;
}

export function ConditionManagerPopover({
  open,
  combatant,
  campaignSystemType,
  onClose,
  onApply,
  onRemove,
}: ConditionManagerPopoverProps) {
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('game-icons:question-mark');
  const [newColor, setNewColor] = useState('#D4AF37');
  const [newCategory, setNewCategory] = useState<ConditionCategory>('NEUTRAL');
  const [newDescription, setNewDescription] = useState('');
  const [newEffect, setNewEffect] = useState('');
  const [newDurationType, setNewDurationType] = useState<ConditionDurationType>('INFINITE');
  const [newDurationValue, setNewDurationValue] = useState<number | null>(null);
  const [newTickTiming, setNewTickTiming] = useState<ConditionTickTiming>('START_OF_TARGET_TURN');
  const [newSourceTokenId, setNewSourceTokenId] = useState<string | null>(null);
  const [newRecurringTrigger, setNewRecurringTrigger] = useState<string | null>('');

  const presets = useMemo(() => {
    return CONDITION_PRESETS_BY_SYSTEM[campaignSystemType || 'ADD_2E'] || [];
  }, [campaignSystemType]);

  const applyPreset = (preset: (typeof CONDITION_PRESETS_BY_SYSTEM)[string][number]) => {
    setNewName(preset.name);
    setNewIcon(preset.icon_name);
    setNewColor(preset.color_hex);
    setNewCategory(preset.category as ConditionCategory);
    setNewDescription(preset.description);
    setNewEffect(preset.mechanical_effect_summary);
    setNewDurationType(preset.duration_type);
    setNewDurationValue(preset.default_duration);
    setNewTickTiming(preset.tick_timing);
    setNewRecurringTrigger(preset.recurring_trigger);
  };

  const handleApply = () => {
    if (!newName.trim()) return;
    onApply({
      name: newName.trim(),
      icon_name: newIcon,
      color_hex: newColor,
      category: newCategory,
      description: newDescription.trim(),
      mechanical_effect_summary: newEffect.trim(),
      duration_type: newDurationType,
      duration_value: newDurationValue,
      tick_timing: newTickTiming,
      source_combatant_id: newSourceTokenId || null,
      recurring_trigger: newRecurringTrigger || null,
    });
    setNewName('');
    setNewIcon('game-icons:question-mark');
    setNewColor('#D4AF37');
    setNewCategory('NEUTRAL');
    setNewDescription('');
    setNewEffect('');
    setNewDurationType('INFINITE');
    setNewDurationValue(null);
    setNewTickTiming('START_OF_TARGET_TURN');
    setNewSourceTokenId(null);
    setNewRecurringTrigger(null);
  };

  if (!open || !combatant) return null;

  const activeConditions = combatant.conditions || [];

  return (
    <Panel className="bg-dm-elevated fixed left-1/2 top-1/2 z-[100] w-96 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-dm-border-strong p-6 shadow-2xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-dm-primary text-lg font-bold">
          <RpgIcon name="game-icons:medal" size={20} className="mr-2" />
          Condições de {combatant.name}
        </h3>
        <button onClick={onClose} className="hover:text-dm-primary text-xs text-dm-muted">
          Fechar
        </button>
      </div>

      <div className="space-y-4">
        {/* Condições ativas */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-dm-muted">
            Condições Ativas ({activeConditions.length})
          </h4>
          {activeConditions.length === 0 ? (
            <EmptyState
              icon="game-icons:checkmark"
              title="Nenhuma condição ativa"
              description="Este combatente não possui condições ativas."
              className="mx-auto mt-2"
            />
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {activeConditions.map((cond) => (
                <Card
                  key={cond.id}
                  className="group cursor-pointer rounded border border-dm-border-subtle p-3 hover:border-dm-accent-gold"
                >
                  <div
                    className="mb-2 flex cursor-pointer items-center gap-2"
                    onClick={() => {
                      // Selecionar para editar
                    }}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white`}
                        style={{ backgroundColor: cond.color_hex }}
                      >
                        {cond.icon_name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-dm-primary text-sm font-medium">{cond.name}</span>
                          <Badge
                            variant={
                              cond.category === 'BUFF'
                                ? 'emerald'
                                : cond.category === 'DEBUFF'
                                  ? 'crimson'
                                  : cond.category === 'NEUTRAL'
                                    ? 'slate'
                                    : 'arcane'
                            }
                            className="text-[10px]"
                          >
                            {cond.category}
                          </Badge>
                        </div>
                        <div className="mt-1 text-[10px] text-dm-muted">{cond.description}</div>
                        <div className="mt-1 text-[10px] text-dm-muted">
                          {cond.remaining_duration !== null
                            ? `${cond.remaining_duration}${cond.duration_type === 'ROUNDS' ? 'r' : 't'}`
                            : '∞'}
                        </div>
                      </div>
                      <button
                        onClick={() => onRemove(cond.id)}
                        className="hover:text-dm-crimson text-[10px] text-dm-muted"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Criar nova condição */}
        <div className="border-t border-dm-border-subtle pt-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-dm-muted">
            Adicionar Condição
          </h4>

          {/* Presets rápidos */}
          {presets.length > 0 && (
            <div className="mb-4">
              <label className="mb-2 block text-xs text-dm-muted">Presets:</label>
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => applyPreset(p)}
                    className="text-dm-primary hover:bg-dm-accent-gold/10 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-[10px] hover:border-dm-accent-gold"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Nome:</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome da condição"
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Ícone:</label>
              <input
                type="text"
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                placeholder="game-icons:..."
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              />
              <span className="text-[10px] text-dm-muted">Ex: game-icons:poison-bottle</span>
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Cor:</label>
              <input
                type="color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Categoria:</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ConditionCategory)}
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              >
                {Object.entries(CONDITION_CATEGORIES).map(([key, info]) => (
                  <option key={key} value={key}>
                    {info.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Descrição:</label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Descrição da condição"
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Efeito:</label>
              <input
                type="text"
                value={newEffect}
                onChange={(e) => setNewEffect(e.target.value)}
                placeholder="Efeito mecânico"
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Duração:</label>
              <select
                value={newDurationType}
                onChange={(e) => {
                  setNewDurationType(e.target.value as ConditionDurationType);
                  if (e.target.value === 'INFINITE') setNewDurationValue(null);
                }}
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              >
                {Object.entries(CONDITION_DURATION_TYPES).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label}
                  </option>
                ))}
              </select>
              {newDurationType !== 'INFINITE' && (
                <input
                  type="number"
                  value={newDurationValue || ''}
                  onChange={(e) => setNewDurationValue(parseInt(e.target.value) || 0)}
                  placeholder="N"
                  className="text-dm-primary w-16 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Momento:</label>
              <select
                value={newTickTiming}
                onChange={(e) => setNewTickTiming(e.target.value as ConditionTickTiming)}
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              >
                {Object.entries(CONDITION_TICK_TIMINGS).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="w-24 text-xs text-dm-muted">Recorrência:</label>
              <input
                type="text"
                value={newRecurringTrigger || ''}
                onChange={(e) => setNewRecurringTrigger(e.target.value)}
                placeholder="Ex: Sofre 1d6 dano"
                className="text-dm-primary flex-1 rounded border border-dm-border bg-dm-bg-interactive px-2 py-1 text-xs focus:border-dm-accent-gold focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end pt-3">
            <Button
              variant="primary-gold"
              size="sm"
              onClick={handleApply}
              disabled={!newName.trim()}
            >
              Aplicar Condição
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

export default ConditionManagerPopover;
