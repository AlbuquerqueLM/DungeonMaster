/* ============================================================================
   DungeonMaster — Ficha Avatar Legends: The Roleplaying Game
   Template completo, fiel ao sistema Powered by the Apocalypse (PbtA), com
   estetica Elemental Scroll (oriental refinada). Integrado ao
   DiceRollerEngine (Passo 40/50) para rolagens 2d6 + Atributo.
   ============================================================================ */

import { useCallback, useMemo, useState } from 'react';
import {
  Button,
  Card,
  CardHeader,
  Input,
  NumberStepper,
  Select,
  Textarea,
} from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { CharacterSheet } from '@modules/campaign/spreadsheets';
import {
  createDefaultAvatarLegendsSheetData,
  validateBalanceValue,
  validateFatigueValue,
  validateStatValue,
  type AvatarLegendsCombatTechnique,
  type AvatarLegendsConnection,
  type AvatarLegendsCondition,
  type AvatarLegendsMove,
  type AvatarLegendsSheetData,
  type AvatarLegendsStat,
  type AvatarLegendsStance,
  type AvatarLegendsTraining,
  type AvatarLegendsMastery,
  AVATAR_LEGENDS_CONDITIONS,
  AVATAR_LEGENDS_CONDITION_LABELS,
  AVATAR_LEGENDS_CONDITION_PENALTIES,
  AVATAR_LEGENDS_MASTERY_LABELS,
  AVATAR_LEGENDS_STATS,
  AVATAR_LEGENDS_STAT_LABELS,
  AVATAR_LEGENDS_STANCES,
  AVATAR_LEGENDS_STANCE_LABELS,
  AVATAR_LEGENDS_TRAININGS,
  AVATAR_LEGENDS_TRAINING_ICONS,
  AVATAR_LEGENDS_TRAINING_LABELS,
} from './index';
import { rollDice } from '@modules/dice';
import type { RollDiceCommandDto } from '@modules/dice';

/* ============================================================================
   DADOS PADRAO
   ============================================================================ */

function parseSheetData(systemDataJson: string): AvatarLegendsSheetData {
  try {
    const parsed = JSON.parse(systemDataJson || '{}');
    const defaultData = createDefaultAvatarLegendsSheetData();
    return {
      ...defaultData,
      ...parsed,
      character_info: {
        ...defaultData.character_info,
        ...parsed.character_info,
      },
      training: {
        ...defaultData.training,
        ...parsed.training,
      },
      stats: {
        ...defaultData.stats,
        ...parsed.stats,
      },
      conditions: {
        ...defaultData.conditions,
        ...parsed.conditions,
      },
      balance: {
        ...defaultData.balance,
        ...parsed.balance,
      },
      fatigue: {
        ...defaultData.fatigue,
        ...parsed.fatigue,
      },
    } as AvatarLegendsSheetData;
  } catch {
    return createDefaultAvatarLegendsSheetData();
  }
}

/* ============================================================================
   COMPONENTES AUXILIARES
   ============================================================================ */

interface StatButtonProps {
  stat: AvatarLegendsStat;
  value: number;
  onRoll: () => void;
}

function StatButton({ stat, value, onRoll }: StatButtonProps) {
  const label = AVATAR_LEGENDS_STAT_LABELS[stat];
  const sign = value >= 0 ? '+' : '';
  return (
    <button
      onClick={() => onRoll()}
      className="hover:border-dm-gold flex flex-col items-center justify-center gap-1 rounded border border-[#3d3d4a] bg-[#17171e] p-3 transition-all duration-200 hover:bg-[#1a1a2e] hover:shadow-[0_0_10px_rgba(212,175,55,0.2)]"
    >
      <span className="text-dm-gold text-xl font-bold">
        {sign}
        {value}
      </span>
      <span className="text-center text-[10px] leading-tight text-dm-muted">{label}</span>
    </button>
  );
}

interface ConditionCheckboxProps {
  condition: AvatarLegendsCondition;
  active: boolean;
  onToggle: (condition: AvatarLegendsCondition) => void;
}

function ConditionCheckbox({ condition, active, onToggle }: ConditionCheckboxProps) {
  const label = AVATAR_LEGENDS_CONDITION_LABELS[condition];
  const penalty = AVATAR_LEGENDS_CONDITION_PENALTIES[condition];
  return (
    <div
      onClick={() => onToggle(condition)}
      className={`flex cursor-pointer items-center gap-2 rounded border p-2 transition-colors ${
        active
          ? 'border-[#dc2626]/50 bg-[#2a1a1a] text-dm-accent-crimson'
          : 'border-[#3d3d4a]/50 bg-[#17171e] text-dm-muted hover:bg-[#2a2a3a]'
      }`}
    >
      <input
        type="checkbox"
        checked={active}
        readOnly
        className="text-dm-gold h-4 w-4 rounded border-[#3d3d4a] focus:ring-0"
      />
      <div className="flex-1">
        <span className="text-xs font-medium">{label}</span>
        <span className="mt-0.5 block text-[9px] text-dm-muted">{penalty}</span>
      </div>
    </div>
  );
}

function BalanceTrack({
  balance,
  onChange,
}: {
  balance: {
    center: number;
    current: number;
    principle_negative: string;
    principle_positive: string;
  };
  onChange: (value: number) => void;
}) {
  const positions = [-3, -2, -1, 0, 1, 2, 3];
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[10px] text-dm-muted">{balance.principle_negative}</span>
        <span className="text-[10px] text-dm-muted">{balance.principle_positive}</span>
      </div>
      <div className="flex items-center gap-0.5">
        {positions.map((pos) => {
          const isCenter = pos === balance.center;
          const isCurrent = pos === balance.current;
          return (
            <button
              key={pos}
              onClick={() => onChange(pos)}
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                isCurrent
                  ? 'bg-dm-gold text-[#0a0a0a] shadow-[0_0_8px_rgba(212,175,55,0.6)]'
                  : isCenter
                    ? 'border border-[#3d3d4a] bg-[#2a2a3a] text-dm-muted'
                    : 'border border-transparent bg-[#17171e] text-dm-muted hover:border-[#3d3d4a] hover:bg-[#2a2a3a]'
              }`}
            >
              {pos === 0 ? '0' : pos > 0 ? `+${pos}` : pos}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[9px] text-dm-muted">
        <span>-3</span>
        <span>Centro</span>
        <span>+3</span>
      </div>
    </div>
  );
}

function getBalanceStatusText(balance: { center: number; current: number }): string {
  const diff = balance.current - balance.center;
  if (diff === 0) return 'Em equilíbrio';
  if (diff > 0) return `Desequilibrado para o lado positivo (+${diff})`;
  return `Desequilibrado para o lado negativo (${diff})`;
}

/* ============================================================================
   COMPONENTE PRINCIPAL
   ============================================================================ */

interface AvatarLegendsSheetProps {
  sheet: CharacterSheet;
  onSave?: (data: AvatarLegendsSheetData) => void;
}

export function AvatarLegendsSheet({ sheet, onSave }: AvatarLegendsSheetProps) {
  const [data, setData] = useState<AvatarLegendsSheetData>(() =>
    parseSheetData(sheet.system_data_json)
  );

  const activeConditionsCount = useMemo(
    () => Object.values(data.conditions).filter((c) => c.active).length,
    [data.conditions]
  );

  const saveData = useCallback(() => {
    if (onSave) {
      onSave(data);
    }
  }, [data, onSave]);

  /* --- Informações Identitárias --- */

  const handleInfoChange = useCallback(
    (field: keyof AvatarLegendsSheetData['character_info'], value: string) => {
      setData((prev) => ({
        ...prev,
        character_info: { ...prev.character_info, [field]: value },
      }));
    },
    []
  );

  /* --- Treinamento --- */

  const handleTrainingChange = useCallback(
    (field: 'training' | 'fighting_style', value: string) => {
      setData((prev) => ({
        ...prev,
        training: { ...prev.training, [field]: value },
      }));
    },
    []
  );

  /* --- Atributos (2d6) --- */

  const handleStatChange = useCallback((stat: AvatarLegendsStat, newValue: number) => {
    const validated = validateStatValue(newValue);
    setData((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        [stat]: { value: validated },
      },
    }));
  }, []);

  const handleRollStat = useCallback(() => {
    const input: RollDiceCommandDto = {
      expression: '2d6',
      system_type: 'AVATAR_LEGENDS',
      difficulty: undefined,
      is_specialized: false,
      broadcast_to_live: false,
      battle_id: undefined,
      combatant_id: undefined,
      roller_name: data.character_info.player,
    };
    void rollDice(input);
  }, [data.character_info.player]);

  /* --- Fadiga --- */

  const handleFatigueChange = useCallback((newValue: number) => {
    setData((prev) => ({
      ...prev,
      fatigue: { boxes: validateFatigueValue(newValue) },
    }));
  }, []);

  /* --- Condições Emocionais --- */

  const handleConditionToggle = useCallback((condition: AvatarLegendsCondition) => {
    setData((prev) => ({
      ...prev,
      conditions: {
        ...prev.conditions,
        [condition]: { active: !prev.conditions[condition]?.active },
      },
    }));
  }, []);

  /* --- Equilíbrio --- */

  const handleBalanceChange = useCallback((value: number) => {
    setData((prev) => ({
      ...prev,
      balance: { ...prev.balance, current: validateBalanceValue(value) },
    }));
  }, []);

  const handleBalanceCenterChange = useCallback((newValue: number) => {
    setData((prev) => ({
      ...prev,
      balance: {
        ...prev.balance,
        center: validateBalanceValue(newValue),
      },
    }));
  }, []);

  const handlePrincipleChange = useCallback(
    (field: 'principle_negative' | 'principle_positive', value: string) => {
      setData((prev) => ({
        ...prev,
        balance: { ...prev.balance, [field]: value },
      }));
    },
    []
  );

  /* --- Movimentos --- */

  const [moves, setMoves] = useState<AvatarLegendsMove[]>(data.moves);

  const handleAddMove = useCallback(() => {
    const newMove: AvatarLegendsMove = {
      id: crypto.randomUUID(),
      name: 'Novo Movimento',
      description: '',
      stat_used: 'focus',
    };
    setMoves((prev) => [...prev, newMove]);
    setData((prev) => ({ ...prev, moves: [...prev.moves, newMove] }));
  }, []);

  const handleRemoveMove = useCallback((id: string) => {
    setMoves((prev) => prev.filter((m) => m.id !== id));
    setData((prev) => ({
      ...prev,
      moves: prev.moves.filter((m) => m.id !== id),
    }));
  }, []);

  const handleMoveChange = useCallback((id: string, field: string, value: string) => {
    setMoves((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
    setData((prev) => ({
      ...prev,
      moves: prev.moves.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    }));
  }, []);

  /* --- Técnicas de Combate --- */

  const [techniques, setTechniques] = useState<AvatarLegendsCombatTechnique[]>(
    data.combat_techniques
  );

  const handleAddTechnique = useCallback(() => {
    const newTech: AvatarLegendsCombatTechnique = {
      id: crypto.randomUUID(),
      name: 'Nova Técnica',
      stance: 'defend_and_maneuver',
      mastery: 'aprendida',
    };
    setTechniques((prev) => [...prev, newTech]);
    setData((prev) => ({
      ...prev,
      combat_techniques: [...prev.combat_techniques, newTech],
    }));
  }, []);

  const handleRemoveTechnique = useCallback((id: string) => {
    setTechniques((prev) => prev.filter((t) => t.id !== id));
    setData((prev) => ({
      ...prev,
      combat_techniques: prev.combat_techniques.filter((t) => t.id !== id),
    }));
  }, []);

  const handleTechniqueChange = useCallback((id: string, field: string, value: string) => {
    setTechniques((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
    setData((prev) => ({
      ...prev,
      combat_techniques: prev.combat_techniques.map((t) =>
        t.id === id ? { ...t, [field]: value } : t
      ),
    }));
  }, []);

  /* --- Conexões --- */

  const [connections, setConnections] = useState<AvatarLegendsConnection[]>(data.connections);

  const handleAddConnection = useCallback(() => {
    const newConn: AvatarLegendsConnection = {
      id: crypto.randomUUID(),
      character_name: '',
      relationship: '',
      note: '',
    };
    setConnections((prev) => [...prev, newConn]);
    setData((prev) => ({
      ...prev,
      connections: [...prev.connections, newConn],
    }));
  }, []);

  const handleRemoveConnection = useCallback((id: string) => {
    setConnections((prev) => prev.filter((c) => c.id !== id));
    setData((prev) => ({
      ...prev,
      connections: prev.connections.filter((c) => c.id !== id),
    }));
  }, []);

  const handleConnectionChange = useCallback((id: string, field: string, value: string) => {
    setConnections((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
    setData((prev) => ({
      ...prev,
      connections: prev.connections.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
    }));
  }, []);

  return (
    <div className="dm-bg-[#0d0a12] text-dm-primary flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho Identitário */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Identidade do Arquétipo" icon="🌀" />
        <div className="grid gap-3 p-4 md:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Nome</label>
            <Input
              value={data.character_info.name}
              onChange={(e) => handleInfoChange('name', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Jogador</label>
            <Input
              value={data.character_info.player}
              onChange={(e) => handleInfoChange('player', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Arquétipo (Playbook)
            </label>
            <Input
              value={data.character_info.playbook}
              onChange={(e) => handleInfoChange('playbook', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Nação / Origem
            </label>
            <Select
              value={data.character_info.nation}
              onChange={(e) => handleInfoChange('nation', e.target.value)}
            >
              <option value="">Escolha uma nação</option>
              {[
                'Nação do Fogo',
                'Reino da Terra',
                'Tribos da Água',
                'Nômades do Ar',
                'Cidade República',
              ].map((nation) => (
                <option key={nation} value={nation}>
                  {nation}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Era</label>
            <Input
              value={data.character_info.era}
              onChange={(e) => handleInfoChange('era', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Aparência</label>
            <Input
              value={data.character_info.appearance}
              onChange={(e) => handleInfoChange('appearance', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">História</label>
            <Textarea
              value={data.character_info.history}
              onChange={(e) => handleInfoChange('history', e.target.value)}
              rows={2}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Treinamento e Estilo de Luta */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Treinamento Elementar" icon="🥋" />
        <div className="grid gap-4 p-4 md:grid-cols-3">
          <div className="flex flex-col gap-2 rounded border border-[#3d2b4a] bg-[#0d0a12] p-3">
            <div className="mb-2 flex items-center justify-between border-b border-[#3d2b4a]/50 pb-1">
              <span className="text-dm-gold text-[10px] font-bold uppercase">Treinamento</span>
            </div>
            <Select
              value={data.training.training}
              onChange={(e) =>
                handleTrainingChange('training', e.target.value as AvatarLegendsTraining)
              }
            >
              <option value="">Escolha um treinamento</option>
              {AVATAR_LEGENDS_TRAININGS.map((t) => (
                <option key={t} value={t}>
                  <span className="flex items-center gap-2">
                    <RpgIcon name={AVATAR_LEGENDS_TRAINING_ICONS[t]} size={14} variant="default" />
                    {AVATAR_LEGENDS_TRAINING_LABELS[t]}
                  </span>
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Estilo de Luta
            </label>
            <Input
              value={data.training.fighting_style}
              onChange={(e) => handleTrainingChange('fighting_style', e.target.value)}
              className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
              placeholder="Ex: Estilo da Garça, Forma do Tigre..."
            />
          </div>
        </div>
      </Card>

      {/* Os 4 Atributos Fundamentais */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Atributos Fundamentais (2d6)" icon="🎲" />
        <div className="grid gap-3 p-4 md:grid-cols-2">
          {AVATAR_LEGENDS_STATS.map((stat) => (
            <StatButton
              key={stat}
              stat={stat}
              value={data.stats[stat]?.value ?? 0}
              onRoll={handleRollStat}
            />
          ))}
        </div>
        <div className="mt-4 rounded border border-[#3d2b4a]/50 bg-[#0d0a12] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] text-dm-muted">Valor (-2 a +3):</span>
            <span className="text-dm-gold text-[10px]">
              Clique em qualquer atributo para rolar 2d6 + Atributo
            </span>
          </div>
          {AVATAR_LEGENDS_STATS.map((stat) => (
            <div key={stat} className="mb-1 flex items-center justify-between gap-2">
              <span className="w-24 text-[10px] text-dm-muted">
                {AVATAR_LEGENDS_STAT_LABELS[stat]}
              </span>
              <NumberStepper
                value={data.stats[stat]?.value ?? 0}
                min={-2}
                max={3}
                step={1}
                onChange={(v) => handleStatChange(stat, v)}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Trilha de Fadiga e Condições Emocionais */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="dm-bg-[#1a1424] border-[#3d2b4a]">
          <CardHeader title="Trilha de Fadiga (0/5)" icon="😴" />
          <div className="p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="text-[10px] text-dm-muted">Caixas preenchidas:</span>
              <NumberStepper
                value={data.fatigue.boxes}
                min={0}
                max={5}
                step={1}
                onChange={handleFatigueChange}
              />
              {data.fatigue.boxes >= 5 && (
                <span className="text-[10px] font-bold text-dm-accent-crimson">EXAUSTO</span>
              )}
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <button
                  key={i}
                  className={`flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold transition-colors ${
                    i < data.fatigue.boxes
                      ? 'border-dm-accent-crimson bg-dm-accent-crimson text-[#0d0a12]'
                      : 'border-[#3d2b4a] bg-[#0d0a12] text-dm-muted hover:bg-[#1a1424]'
                  }`}
                >
                  ▪
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="dm-bg-[#1a1424] border-[#3d2b4a]">
          <CardHeader title="Condições Emocionais" icon="💔" />
          <div className="space-y-2 p-4">
            {AVATAR_LEGENDS_CONDITIONS.map((cond) => {
              const state = data.conditions[cond];
              return (
                <ConditionCheckbox
                  key={cond}
                  condition={cond}
                  active={state?.active ?? false}
                  onToggle={handleConditionToggle}
                />
              );
            })}
            <div className="mt-2 border-t border-[#3d2b4a]/50 pt-2">
              <span className="text-[10px] text-dm-muted">
                {activeConditionsCount} condição(s) ativa(s)
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Trilha de Equilíbrio */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Trilha de Equilíbrio" icon="⚖️" />
        <div className="p-4">
          <BalanceTrack balance={data.balance} onChange={handleBalanceChange} />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-wider text-dm-muted">
                Centro (marcador de referência):
              </label>
              <NumberStepper
                value={data.balance.center}
                min={-3}
                max={3}
                step={1}
                onChange={handleBalanceCenterChange}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase tracking-wider text-dm-muted">
                Equilíbrio Atual:
              </label>
              <span className="text-dm-gold text-lg font-bold">
                {data.balance.current > 0 ? '+' : ''}
                {data.balance.current}
              </span>
            </div>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-dm-muted">
                Princípio Negativo:
              </label>
              <Input
                value={data.balance.principle_negative}
                onChange={(e) => handlePrincipleChange('principle_negative', e.target.value)}
                className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-dm-muted">
                Princípio Positivo:
              </label>
              <Input
                value={data.balance.principle_positive}
                onChange={(e) => handlePrincipleChange('principle_positive', e.target.value)}
                className="dm-bg-[#0d0a12] rounded border-[#3d2b4a] px-2 py-1 text-xs"
              />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-dm-muted">{getBalanceStatusText(data.balance)}</div>
        </div>
      </Card>

      {/* Movimentos do Arquétipo */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Movimentos do Arquétipo" icon="📜" />
        <div className="p-4">
          <div className="space-y-2">
            {moves.map((move) => (
              <div
                key={move.id}
                className="flex items-center justify-between gap-2 rounded border border-[#3d2b4a]/50 bg-[#0d0a12] p-2"
              >
                <div className="flex-1">
                  <Input
                    value={move.name}
                    onChange={(e) => handleMoveChange(move.id, 'name', e.target.value)}
                    className="dm-bg-transparent text-dm-primary w-full border-none text-xs font-medium focus:ring-0"
                  />
                  <Input
                    value={move.description}
                    onChange={(e) => handleMoveChange(move.id, 'description', e.target.value)}
                    className="dm-bg-transparent mt-1 w-full border-none text-[10px] text-dm-muted focus:ring-0"
                    placeholder="Descrição do movimento..."
                  />
                  <Select
                    value={move.stat_used}
                    onChange={(e) =>
                      handleMoveChange(move.id, 'stat_used', e.target.value as AvatarLegendsStat)
                    }
                  >
                    <option value="">Atributo</option>
                    {AVATAR_LEGENDS_STATS.map((s) => (
                      <option key={s} value={s}>
                        {AVATAR_LEGENDS_STAT_LABELS[s]}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  variant="danger-crimson"
                  size="sm"
                  onClick={() => handleRemoveMove(move.id)}
                >
                  ×
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddMove} leftIcon="✚">
              Adicionar Movimento
            </Button>
          </div>
        </div>
      </Card>

      {/* Técnicas de Combate */}
      <Card className="dm-bg-[#1a1424] mb-4 border-[#3d2b4a]">
        <CardHeader title="Técnicas de Combate" icon="⚔️" />
        <div className="p-4">
          <div className="space-y-2">
            {techniques.map((tech) => (
              <div
                key={tech.id}
                className="flex items-center justify-between gap-2 rounded border border-[#3d2b4a]/50 bg-[#0d0a12] p-2"
              >
                <div className="flex-1">
                  <Input
                    value={tech.name}
                    onChange={(e) => handleTechniqueChange(tech.id, 'name', e.target.value)}
                    className="dm-bg-transparent text-dm-primary w-full border-none text-xs font-medium focus:ring-0"
                  />
                  <div className="mt-1 flex gap-2">
                    <Select
                      value={tech.stance}
                      onChange={(e) =>
                        handleTechniqueChange(
                          tech.id,
                          'stance',
                          e.target.value as AvatarLegendsStance
                        )
                      }
                    >
                      <option value="">Postura</option>
                      {AVATAR_LEGENDS_STANCES.map((s) => (
                        <option key={s} value={s}>
                          {AVATAR_LEGENDS_STANCE_LABELS[s]}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={tech.mastery}
                      onChange={(e) =>
                        handleTechniqueChange(
                          tech.id,
                          'mastery',
                          e.target.value as AvatarLegendsMastery
                        )
                      }
                    >
                      <option value="">Domínio</option>
                      {['aprendida', 'praticada', 'dominada'].map((m) => (
                        <option key={m} value={m}>
                          {
                            AVATAR_LEGENDS_MASTERY_LABELS[
                              m as keyof typeof AVATAR_LEGENDS_MASTERY_LABELS
                            ]
                          }
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <Button
                  variant="danger-crimson"
                  size="sm"
                  onClick={() => handleRemoveTechnique(tech.id)}
                >
                  ×
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddTechnique} leftIcon="✚">
              Adicionar Técnica
            </Button>
          </div>
        </div>
      </Card>

      {/* Conexões */}
      <Card className="dm-bg-[#1a1424] border-[#3d2b4a]">
        <CardHeader title="Conexões com a Party" icon="🤝" />
        <div className="p-4">
          <div className="space-y-2">
            {connections.map((conn) => (
              <div
                key={conn.id}
                className="flex items-center justify-between gap-2 rounded border border-[#3d2b4a]/50 bg-[#0d0a12] p-2"
              >
                <div className="flex-1">
                  <Input
                    value={conn.character_name}
                    onChange={(e) =>
                      handleConnectionChange(conn.id, 'character_name', e.target.value)
                    }
                    className="dm-bg-transparent text-dm-primary w-full border-none text-xs font-medium focus:ring-0"
                    placeholder="Nome do personagem"
                  />
                  <Input
                    value={conn.relationship}
                    onChange={(e) =>
                      handleConnectionChange(conn.id, 'relationship', e.target.value)
                    }
                    className="dm-bg-transparent mt-1 w-full border-none text-[10px] text-dm-muted focus:ring-0"
                    placeholder="Relacionamento"
                  />
                  <Input
                    value={conn.note}
                    onChange={(e) => handleConnectionChange(conn.id, 'note', e.target.value)}
                    className="dm-bg-transparent mt-1 w-full border-none text-[10px] text-dm-muted focus:ring-0"
                    placeholder="Observações"
                  />
                </div>
                <Button
                  variant="danger-crimson"
                  size="sm"
                  onClick={() => handleRemoveConnection(conn.id)}
                >
                  ×
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddConnection} leftIcon="✚">
              Adicionar Conexão
            </Button>
          </div>
        </div>
      </Card>

      <div className="mt-4 flex justify-end">
        <Button variant="primary-gold" size="sm" onClick={saveData} leftIcon="💾">
          Salvar Ficha
        </Button>
      </div>
    </div>
  );
}
