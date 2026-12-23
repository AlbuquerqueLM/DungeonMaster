/* ============================================================================
   DungeonMaster — Ficha Caçadores Caçados (Hunters Hunted V1–V3)
   Template completo, fiel ao Storyteller System, com estetica gótica-urbana
   escura (Dark Urban). Acoplado ao container polimorfico da aba Fichas
   (Passo 15/50) e integrado ao DiceRollerEngine (Passo 40/50).
   ============================================================================ */

import { useCallback, useMemo, useState } from 'react';
import { Button, Card, CardHeader, Input, NumberStepper } from '@shared/components/ui';
import type { CharacterSheet } from '@modules/campaign/spreadsheets';
import {
  calculateHealthPenalty,
  cycleHealthBoxDamage,
  createDefaultHuntersHuntedSheetData,
  validateAttributeValue,
  validateHealthBoxes,
  validateHumanityValue,
  validateSkillValue,
  validateTrueFaithValue,
  validateVirtueValue,
  validateWillpowerPermanent,
  validateWillpowerTemporary,
  type HuntersHuntedAttribute,
  type HuntersHuntedAttributeRating,
  type HuntersHuntedBackground,
  type HuntersHuntedHealthBox,
  type HuntersHuntedSheetData,
  type HuntersHuntedSkill,
  type HuntersHuntedSkillRating,
  type HuntersHuntedVirtue,
  HealthDamageType,
  HEALTH_DAMAGE_LABELS,
  HEALTH_STATE_LABELS,
  HUNTERS_HUNTED_ATTRIBUTE_LABELS,
  HUNTERS_HUNTED_BACKGROUND_LABELS,
  HUNTERS_HUNTED_BACKGROUNDS,
  HUNTERS_HUNTED_MENTAL_ATTRIBUTES,
  HUNTERS_HUNTED_PHYSICAL_ATTRIBUTES,
  HUNTERS_HUNTED_SKILL_LABELS,
  HUNTERS_HUNTED_SKILLS,
  HUNTERS_HUNTED_SOCIAL_ATTRIBUTES,
  HUNTERS_HUNTED_TALENTS,
  HUNTERS_HUNTED_KNOWLEDGES,
  HUNTERS_HUNTED_VIRTUE_LABELS,
  HUNTERS_HUNTED_VIRTUES,
} from './index';
import { rollDice } from '@modules/dice';
import type { RollDiceCommandDto } from '@modules/dice';

/* ============================================================================
   DADOS PADRAO
   ============================================================================ */

function parseSheetData(systemDataJson: string): HuntersHuntedSheetData {
  try {
    const parsed = JSON.parse(systemDataJson || '{}');
    return {
      ...createDefaultHuntersHuntedSheetData(),
      ...parsed,
      attributes: {
        ...createDefaultHuntersHuntedSheetData().attributes,
        ...parsed.attributes,
      },
      skills: {
        ...createDefaultHuntersHuntedSheetData().skills,
        ...parsed.skills,
      },
      backgrounds: {
        ...createDefaultHuntersHuntedSheetData().backgrounds,
        ...parsed.backgrounds,
      },
      virtues: {
        ...createDefaultHuntersHuntedSheetData().virtues,
        ...parsed.virtues,
      },
      health_boxes: validateHealthBoxes(parsed.health_boxes),
      willpower: {
        permanent: validateWillpowerPermanent(parsed.willpower?.permanent ?? 5),
        temporary: validateWillpowerTemporary(parsed.willpower?.temporary ?? 5),
      },
      humanity: validateHumanityValue(parsed.humanity ?? 7),
      true_faith: validateTrueFaithValue(parsed.true_faith ?? 0),
    } as HuntersHuntedSheetData;
  } catch {
    return createDefaultHuntersHuntedSheetData();
  }
}

/* ============================================================================
   COMPONENTES AUXILIARES
   ============================================================================ */

interface DotRatingProps {
  label: string;
  max: number;
  value: number;
  onChange: (value: number) => void;
  specialization?: string | null;
  onSpecializationChange?: (value: string) => void;
}

function DotRating({
  label,
  max,
  value,
  onChange,
  specialization,
  onSpecializationChange,
}: DotRatingProps) {
  const [hover, setHover] = useState<number | null>(null);
  const activeFill = Math.max(hover ?? value, 0);

  const handleDotClick = (newValue: number) => {
    onChange(newValue);
  };

  const handleSpecChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onSpecializationChange) {
      onSpecializationChange(e.target.value);
    }
  };

  const showSpec = value >= 4;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="w-16 text-xs font-medium text-dm-muted">{label}</span>
        <div className="flex gap-1">
          {Array.from({ length: max }).map((_, i) => {
            const dotIndex = i + 1;
            const isFilled = dotIndex <= activeFill;
            const isSpecialization = showSpec && dotIndex > 5;
            return (
              <button
                key={dotIndex}
                onClick={() => handleDotClick(dotIndex)}
                onMouseEnter={() => setHover(dotIndex)}
                onMouseLeave={() => setHover(null)}
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-100 ${
                  isFilled
                    ? isSpecialization
                      ? 'bg-dm-gold text-[#0a0a0a]'
                      : 'bg-dm-gold text-[#0a0a0a]'
                    : 'border border-[#3d3d4a] bg-[#17171e] text-dm-muted hover:bg-[#2a2a3a]'
                }`}
                title={label}
              >
                {isSpecialization ? '☆' : '●'}
              </button>
            );
          })}
        </div>
        <span className="w-8 text-right text-[10px] text-dm-muted">{value}</span>
      </div>
      {showSpec && specialization !== undefined && (
        <div className="flex items-center gap-2 pl-20">
          <label className="text-[10px] text-dm-muted">Especialização:</label>
          <input
            value={specialization ?? ''}
            onChange={handleSpecChange}
            placeholder="Ex: Força Bruta"
            className="dm-bg-obsidian dm-border-subtle text-dm-primary focus:dm-border-gold w-32 rounded border px-2 py-1 text-xs"
          />
        </div>
      )}
    </div>
  );
}

interface HealthBoxProps {
  box: HuntersHuntedHealthBox;
  onCycle: (box: HuntersHuntedHealthBox) => void;
}

function HealthBox({ box, onCycle }: HealthBoxProps) {
  const label = HEALTH_STATE_LABELS[box.state].label;
  const penalty = HEALTH_STATE_LABELS[box.state].penalty;

  const getDamageIcon = (damage: HealthDamageType): string => {
    switch (damage) {
      case 'bashing':
        return '/';
      case 'lethal':
        return '×';
      case 'aggravated':
        return '*';
      default:
        return '';
    }
  };

  const getDamageColor = (damage: HealthDamageType): string => {
    switch (damage) {
      case 'bashing':
        return 'text-dm-accent-amber';
      case 'lethal':
        return 'text-dm-accent-crimson';
      case 'aggravated':
        return 'text-dm-accent-purple';
      default:
        return 'text-dm-muted';
    }
  };

  return (
    <button
      onClick={() => onCycle(box)}
      className={`flex h-6 w-full items-center justify-center gap-1 rounded border text-xs font-bold transition-colors ${
        box.damage === 'none'
          ? 'border-[#3d3d4a] bg-[#17171e] text-dm-muted hover:border-[#5d5d6a] hover:bg-[#2a2a3a]'
          : box.damage === 'bashing'
            ? 'border-[#b45309] bg-[#1a1a1a] text-amber-400'
            : box.damage === 'lethal'
              ? 'border-[#dc2626] bg-[#1a1a1a] text-red-400'
              : 'border-[#a855f7] bg-[#1a1a1a] text-fuchsia-400'
      }`}
      title={`${label} — ${box.damage !== 'none' ? HEALTH_DAMAGE_LABELS[box.damage] : 'Vazio'}`}
    >
      <span className={`font-mono ${getDamageColor(box.damage)}`}>{getDamageIcon(box.damage)}</span>
      <span className="text-[9px] text-dm-muted">{label}</span>
      {penalty !== 0 && (
        <span className="text-[9px] font-bold text-dm-accent-crimson">-{Math.abs(penalty)}</span>
      )}
    </button>
  );
}

/* ============================================================================
   COMPONENTE PRINCIPAL
   ============================================================================ */

interface HuntersHuntedSheetProps {
  sheet: CharacterSheet;
  onSave?: (data: HuntersHuntedSheetData) => void;
}

export function HuntersHuntedSheet({ sheet, onSave }: HuntersHuntedSheetProps) {
  const [data, setData] = useState<HuntersHuntedSheetData>(() =>
    parseSheetData(sheet.system_data_json)
  );

  const healthPenalty = useMemo(
    () => calculateHealthPenalty(data.health_boxes),
    [data.health_boxes]
  );

  const saveData = useCallback(() => {
    if (onSave) {
      onSave(data);
    }
  }, [data, onSave]);

  /* --- Atributos --- */

  const handleAttributeChange = useCallback((attr: HuntersHuntedAttribute, newValue: number) => {
    const validated = validateAttributeValue(newValue);
    setData((prev) => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [attr]: {
          ...prev.attributes[attr],
          value: validated,
        } as HuntersHuntedAttributeRating,
      },
    }));
  }, []);

  const handleAttributeSpecChange = useCallback((attr: HuntersHuntedAttribute, value: string) => {
    setData((prev) => ({
      ...prev,
      attributes: {
        ...prev.attributes,
        [attr]: {
          ...prev.attributes[attr],
          specialization: value || null,
        } as HuntersHuntedAttributeRating,
      },
    }));
  }, []);

  /* --- Habilidades --- */

  const handleSkillChange = useCallback((skill: HuntersHuntedSkill, newValue: number) => {
    const validated = validateSkillValue(newValue);
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [skill]: {
          ...prev.skills[skill],
          value: validated,
        } as HuntersHuntedSkillRating,
      },
    }));
  }, []);

  const handleSkillSpecChange = useCallback((skill: HuntersHuntedSkill, value: string) => {
    setData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [skill]: {
          ...prev.skills[skill],
          specialization: value || null,
        } as HuntersHuntedSkillRating,
      },
    }));
  }, []);

  /* --- Backgrounds --- */

  const handleBackgroundChange = useCallback((bg: HuntersHuntedBackground, newValue: number) => {
    setData((prev) => ({
      ...prev,
      backgrounds: {
        ...prev.backgrounds,
        [bg]: { value: Math.min(5, Math.max(0, newValue)) },
      },
    }));
  }, []);

  /* --- Virtudes --- */

  const handleVirtueChange = useCallback((virtue: HuntersHuntedVirtue, newValue: number) => {
    const validated = validateVirtueValue(newValue);
    setData((prev) => ({
      ...prev,
      virtues: {
        ...prev.virtues,
        [virtue]: { value: validated },
      },
    }));
  }, []);

  /* --- Humanidade / Vontade / Fé --- */

  const handleHumanityChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setData((prev) => ({
      ...prev,
      humanity: validateHumanityValue(Number(e.target.value) || 7),
    }));
  }, []);

  const handleWillpowerPermanentChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setData((prev) => ({
      ...prev,
      willpower: {
        ...prev.willpower,
        permanent: validateWillpowerPermanent(Number(e.target.value) || 5),
      },
    }));
  }, []);

  const handleWillpowerTemporaryChange = useCallback((index: number, checked: boolean) => {
    setData((prev) => {
      const newTemp = checked
        ? Math.min(prev.willpower.permanent, prev.willpower.temporary + 1)
        : Math.max(0, prev.willpower.temporary - 1);
      return {
        ...prev,
        willpower: { ...prev.willpower, temporary: newTemp },
      };
    });
  }, []);

  const handleTrueFaithChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setData((prev) => ({
      ...prev,
      true_faith: validateTrueFaithValue(Number(e.target.value) || 0),
    }));
  }, []);

  /* --- Saude --- */

  const handleHealthCycle = useCallback((box: HuntersHuntedHealthBox) => {
    setData((prev) => ({
      ...prev,
      health_boxes: prev.health_boxes.map((b) =>
        b.index === box.index ? cycleHealthBoxDamage(b) : b
      ),
    }));
  }, []);

  /* --- Rolagem de dados --- */

  const handleRollAttribute = useCallback(
    (attr: HuntersHuntedAttribute) => {
      const value = data.attributes[attr]?.value ?? 1;
      const expression = `${value}d10`;
      const input: RollDiceCommandDto = {
        expression,
        system_type: 'HUNTERS_HUNTED',
        difficulty: undefined,
        is_specialized: false,
        broadcast_to_live: false,
        battle_id: undefined,
        combatant_id: undefined,
        roller_name: data.character_info.player,
      };
      void rollDice(input);
    },
    [data.attributes, data.character_info.player]
  );

  const handleRollSkill = useCallback(
    (skill: HuntersHuntedSkill) => {
      const attrValue = 1; // seria vinculado ao atributo da habilidade
      const skillValue = data.skills[skill]?.value ?? 0;
      const pool = attrValue + skillValue;
      const expression = `${pool}d10`;
      const input: RollDiceCommandDto = {
        expression,
        system_type: 'HUNTERS_HUNTED',
        difficulty: undefined,
        is_specialized: false,
        broadcast_to_live: false,
        battle_id: undefined,
        combatant_id: undefined,
        roller_name: data.character_info.player,
      };
      void rollDice(input);
    },
    [data.skills, data.character_info.player]
  );

  /* --- Armas --- */

  const [weapons, setWeapons] = useState<typeof data.weapons>(data.weapons);

  const handleAddWeapon = useCallback(() => {
    const newWeapon: (typeof data.weapons)[number] = {
      id: crypto.randomUUID(),
      name: 'Nova Arma',
      difficulty: 6,
      damage: 'Str+1',
      range: 'Corpo a corpo',
      rate_of_fire: 1,
      ammo: 0,
      clip: 0,
      description: '',
    };
    setWeapons((prev) => [...prev, newWeapon]);
    setData((prev) => ({ ...prev, weapons: [...prev.weapons, newWeapon] }));
  }, [data]);

  const handleRemoveWeapon = useCallback((id: string) => {
    setWeapons((prev) => prev.filter((w) => w.id !== id));
    setData((prev) => ({
      ...prev,
      weapons: prev.weapons.filter((w) => w.id !== id),
    }));
  }, []);

  const handleWeaponChange = useCallback((id: string, field: string, value: string | number) => {
    setWeapons((prev) => prev.map((w) => (w.id === id ? { ...w, [field]: value } : w)));
    setData((prev) => ({
      ...prev,
      weapons: prev.weapons.map((w) => (w.id === id ? { ...w, [field]: value } : w)),
    }));
  }, []);

  return (
    <div className="dm-bg-[#0a0a0a] text-dm-primary flex h-full w-full flex-col overflow-hidden">
      {/* Cabeçalho Identitário */}
      <Card className="dm-bg-[#111114] mb-4 border-[#2a2a3a]">
        <CardHeader title="Identidade do Caçador" icon="🕯️" />
        <div className="grid gap-3 p-4 md:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Nome</label>
            <Input
              value={data.character_info.name}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, name: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Jogador</label>
            <Input
              value={data.character_info.player}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, player: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Crônica</label>
            <Input
              value={data.character_info.chronicle}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, chronicle: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Idade</label>
            <Input
              type="number"
              value={String(data.character_info.age || 25)}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: {
                    ...prev.character_info,
                    age: Math.max(0, Number(e.target.value) || 25),
                  },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Natureza</label>
            <Input
              value={data.character_info.nature}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, nature: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Comportamento
            </label>
            <Input
              value={data.character_info.demeanor}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, demeanor: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Conceito</label>
            <Input
              value={data.character_info.concept}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, concept: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">
              Sociedade / Organização
            </label>
            <Input
              value={data.character_info.society}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, society: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-dm-muted">Santuário</label>
            <Input
              value={data.character_info.sanctuary}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  character_info: { ...prev.character_info, sanctuary: e.target.value },
                }))
              }
              className="dm-bg-[#0a0a0a] rounded border-[#2a2a3a] px-2 py-1 text-xs"
            />
          </div>
        </div>
      </Card>

      {/* Atributos */}
      <Card className="dm-bg-[#111114] mb-4 border-[#2a2a3a]">
        <CardHeader title="Matriz de Atributos" icon="💪" />
        <div className="grid gap-4 p-4 md:grid-cols-3">
          {[
            {
              title: 'Físicos',
              attributes: HUNTERS_HUNTED_PHYSICAL_ATTRIBUTES,
            },
            {
              title: 'Sociais',
              attributes: HUNTERS_HUNTED_SOCIAL_ATTRIBUTES,
            },
            {
              title: 'Mentais',
              attributes: HUNTERS_HUNTED_MENTAL_ATTRIBUTES,
            },
          ].map((group) => (
            <div
              key={group.title}
              className="flex flex-col gap-2 rounded border border-[#2a2a3a] bg-[#0a0a0a] p-3"
            >
              <div className="mb-2 flex items-center justify-between border-b border-[#2a2a3a]/50 pb-1">
                <span className="text-dm-gold text-[10px] font-bold uppercase">{group.title}</span>
              </div>
              {group.attributes.map((attr) => {
                const rating = data.attributes[attr];
                return (
                  <DotRating
                    key={attr}
                    label={HUNTERS_HUNTED_ATTRIBUTE_LABELS[attr]}
                    max={5}
                    value={rating?.value ?? 1}
                    onChange={(v) => handleAttributeChange(attr, v)}
                    specialization={rating?.specialization ?? null}
                    onSpecializationChange={(v) => handleAttributeSpecChange(attr, v)}
                  />
                );
              })}
              <div className="mt-2 border-t border-[#2a2a3a]/50 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Rolar o atributo mais alto do grupo como teste rápido
                    const bestAttr = group.attributes.reduce(
                      (best, attr) =>
                        (data.attributes[attr]?.value ?? 0) > (data.attributes[best]?.value ?? 0)
                          ? attr
                          : best,
                      group.attributes[0] as HuntersHuntedAttribute
                    ) as HuntersHuntedAttribute;
                    handleRollAttribute(bestAttr);
                  }}
                  leftIcon="🎲"
                >
                  Rolar Teste Rápido
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Habilidades */}
      <Card className="dm-bg-[#111114] mb-4 border-[#2a2a3a]">
        <CardHeader title="Matriz de Habilidades" icon="📚" />
        <div className="grid gap-4 p-4 md:grid-cols-3">
          {[
            {
              title: 'Talentos',
              skills: HUNTERS_HUNTED_TALENTS,
            },
            {
              title: 'Perícias',
              skills: HUNTERS_HUNTED_SKILLS,
            },
            {
              title: 'Conhecimentos',
              skills: HUNTERS_HUNTED_KNOWLEDGES,
            },
          ].map((group) => (
            <div
              key={group.title}
              className="flex flex-col gap-2 rounded border border-[#2a2a3a] bg-[#0a0a0a] p-3"
            >
              <div className="mb-2 flex items-center justify-between border-b border-[#2a2a3a]/50 pb-1">
                <span className="text-dm-gold text-[10px] font-bold uppercase">{group.title}</span>
              </div>
              {group.skills.map((skill) => {
                const rating = data.skills[skill];
                return (
                  <DotRating
                    key={skill}
                    label={HUNTERS_HUNTED_SKILL_LABELS[skill]}
                    max={5}
                    value={rating?.value ?? 0}
                    onChange={(v) => handleSkillChange(skill, v)}
                    specialization={rating?.specialization ?? null}
                    onSpecializationChange={(v) => handleSkillSpecChange(skill, v)}
                  />
                );
              })}
              <div className="mt-2 border-t border-[#2a2a3a]/50 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Rolar a primeira habilidade do grupo como teste rápido
                    const firstSkill = group.skills[0] as HuntersHuntedSkill;
                    handleRollSkill(firstSkill);
                  }}
                  leftIcon="🎲"
                >
                  Rolar Teste Rápido
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Vantagens, Virtudes e Poderes Sobrenaturais */}
      <Card className="dm-bg-[#111114] mb-4 border-[#2a2a3a]">
        <CardHeader title="Vantagens, Virtudes & Sobrenatural" icon="✨" />
        <div className="grid gap-4 p-4 md:grid-cols-3">
          {/* Backgrounds */}
          <div className="flex flex-col gap-2 rounded border border-[#2a2a3a] bg-[#0a0a0a] p-3">
            <div className="mb-2 flex items-center justify-between border-b border-[#2a2a3a]/50 pb-1">
              <span className="text-dm-gold text-[10px] font-bold uppercase">Antecedentes</span>
            </div>
            {HUNTERS_HUNTED_BACKGROUNDS.map((bg) => (
              <div key={bg} className="flex items-center justify-between gap-2">
                <span className="w-24 truncate text-[10px] text-dm-muted">
                  {HUNTERS_HUNTED_BACKGROUND_LABELS[bg]}
                </span>
                <NumberStepper
                  value={data.backgrounds[bg]?.value ?? 0}
                  min={0}
                  max={5}
                  step={1}
                  onChange={(v) => handleBackgroundChange(bg, v)}
                />
              </div>
            ))}
          </div>

          {/* Virtudes */}
          <div className="flex flex-col gap-2 rounded border border-[#2a2a3a] bg-[#0a0a0a] p-3">
            <div className="mb-2 flex items-center justify-between border-b border-[#2a2a3a]/50 pb-1">
              <span className="text-dm-gold text-[10px] font-bold uppercase">Virtudes</span>
            </div>
            {HUNTERS_HUNTED_VIRTUES.map((virtue) => (
              <div key={virtue} className="flex items-center justify-between gap-2">
                <span className="w-24 truncate text-[10px] text-dm-muted">
                  {HUNTERS_HUNTED_VIRTUE_LABELS[virtue]}
                </span>
                <NumberStepper
                  value={data.virtues[virtue]?.value ?? 1}
                  min={1}
                  max={5}
                  step={1}
                  onChange={(v) => handleVirtueChange(virtue, v)}
                />
              </div>
            ))}
          </div>

          {/* Humanidade / Vontade / Fé */}
          <div className="flex flex-col gap-3 rounded border border-[#2a2a3a] bg-[#0a0a0a] p-3">
            <div className="mb-2 flex items-center justify-between border-b border-[#2a2a3a]/50 pb-1">
              <span className="text-dm-gold text-[10px] font-bold uppercase">Trilhas Pessoais</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-24 text-[10px] text-dm-muted">Humanidade (1-10):</span>
              <Input
                type="number"
                value={String(data.humanity)}
                onChange={handleHumanityChange}
                className="dm-bg-[#0a0a0a] w-16 rounded border-[#2a2a3a] px-2 py-1 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-24 text-[10px] text-dm-muted">Vontade Perm:</span>
              <Input
                type="number"
                value={String(data.willpower.permanent)}
                onChange={handleWillpowerPermanentChange}
                className="dm-bg-[#0a0a0a] w-16 rounded border-[#2a2a3a] px-2 py-1 text-xs"
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-24 text-[10px] text-dm-muted">Vontade Temp:</span>
              <div className="flex gap-1">
                {Array.from({ length: data.willpower.permanent }).map((_, i) => {
                  const isFilled = i < data.willpower.temporary;
                  return (
                    <button
                      key={i}
                      onClick={() => handleWillpowerTemporaryChange(i, !isFilled)}
                      className={`h-4 w-4 rounded border text-[10px] font-bold transition-colors ${
                        isFilled
                          ? 'bg-dm-gold border-dm-gold text-[#0a0a0a]'
                          : 'border-[#3d3d4a] bg-[#17171e] text-dm-muted hover:bg-[#2a2a3a]'
                      }`}
                    >
                      ▪
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-24 text-[10px] text-dm-muted">Fé Verdadeira (0-5):</span>
              <Input
                type="number"
                value={String(data.true_faith)}
                onChange={handleTrueFaithChange}
                className="dm-bg-[#0a0a0a] w-16 rounded border-[#2a2a3a] px-2 py-1 text-xs"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Trilha de Vitalidade */}
      <Card className="dm-bg-[#111114] mb-4 border-[#2a2a3a]">
        <CardHeader title="Trilha de Vitalidade (7 Níveis)" icon="❤️" />
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10px] text-dm-muted">Penalidade Atual:</span>
            <span
              className={`text-lg font-bold ${
                healthPenalty.is_incapacitated
                  ? 'text-dm-accent-crimson'
                  : healthPenalty.penalty < 0
                    ? 'text-dm-accent-crimson'
                    : 'text-dm-emerald'
              }`}
            >
              {healthPenalty.is_incapacitated
                ? 'INCAPACITADO'
                : healthPenalty.penalty < 0
                  ? `-${Math.abs(healthPenalty.penalty)}`
                  : '0 (Saudável)'}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {data.health_boxes.map((box) => (
              <HealthBox key={box.index} box={box} onCycle={handleHealthCycle} />
            ))}
          </div>
          <div className="mt-2 flex flex-col gap-1 text-[10px] text-dm-muted">
            <div className="flex items-center gap-1">
              <span className="text-dm-accent-amber">/</span> <span>Contusivo</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-dm-accent-crimson">×</span> <span>Letal</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-dm-accent-purple">*</span> <span>Agravado</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Arsenal de Caça */}
      <Card className="dm-bg-[#111114] border-[#2a2a3a]">
        <CardHeader title="Arsenal de Caça" icon="🔫" />
        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr className="border-b border-[#2a2a3a] text-dm-muted">
                  <th className="pb-2">Nome</th>
                  <th className="w-16 pb-2">Dific.</th>
                  <th className="w-20 pb-2">Dano</th>
                  <th className="w-20 pb-2">Alcance</th>
                  <th className="w-16 pb-2">Cadência</th>
                  <th className="w-16 pb-2">Munição</th>
                  <th className="w-16 pb-2">Pente</th>
                  <th className="w-24 pb-2">Descrição</th>
                  <th className="w-10 pb-2">Ação</th>
                </tr>
              </thead>
              <tbody>
                {weapons.map((weapon) => (
                  <tr key={weapon.id} className="border-b border-[#2a2a3a]/50 hover:bg-[#17171e]">
                    <td className="py-2">
                      <Input
                        value={weapon.name}
                        onChange={(e) => handleWeaponChange(weapon.id, 'name', e.target.value)}
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="number"
                        value={String(weapon.difficulty)}
                        onChange={(e) =>
                          handleWeaponChange(weapon.id, 'difficulty', Number(e.target.value) || 6)
                        }
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        value={weapon.damage}
                        onChange={(e) => handleWeaponChange(weapon.id, 'damage', e.target.value)}
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        value={weapon.range}
                        onChange={(e) => handleWeaponChange(weapon.id, 'range', e.target.value)}
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="number"
                        value={String(weapon.rate_of_fire)}
                        onChange={(e) =>
                          handleWeaponChange(weapon.id, 'rate_of_fire', Number(e.target.value) || 1)
                        }
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="number"
                        value={String(weapon.ammo)}
                        onChange={(e) =>
                          handleWeaponChange(weapon.id, 'ammo', Number(e.target.value) || 0)
                        }
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        type="number"
                        value={String(weapon.clip)}
                        onChange={(e) =>
                          handleWeaponChange(weapon.id, 'clip', Number(e.target.value) || 0)
                        }
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        value={weapon.description}
                        onChange={(e) =>
                          handleWeaponChange(weapon.id, 'description', e.target.value)
                        }
                        className="dm-bg-transparent text-dm-primary w-full border-none text-xs focus:ring-0"
                      />
                    </td>
                    <td className="py-2">
                      <Button
                        variant="danger-crimson"
                        size="sm"
                        onClick={() => handleRemoveWeapon(weapon.id)}
                      >
                        ×
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex justify-end">
            <Button variant="outline" size="sm" onClick={handleAddWeapon} leftIcon="✚">
              Adicionar Arma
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
