/* ============================================================================
   DungeonMaster — Ficha AD&D 2E (Passo 16/50)
   Template completo, fiel às regras clássicas e altamente automatizado de
   Advanced Dungeons & Dragons 2ª Edição. Acoplado ao container polimórfico
   da aba Fichas (Passo 15/50).
   ============================================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCharacterSheetStore, type CharacterSheet } from '@modules/campaign/spreadsheets';
import {
  Button,
  Input,
  Select,
  Textarea,
  Card,
  CardHeader,
  Badge,
  NumberStepper,
} from '@shared/components/ui';
import {
  calculateAllAdjustments,
  calculateAC,
  calculateTHAC0,
  calculateEncumbrance,
  calculateInventoryWeight,
  type Add2eSheetData,
  type Add2eAttributes,
  type Add2eCombat,
  type Add2eSavingThrow,
  type Add2eWeapon,
  type Add2eProficiency,
  type Add2eSpellSlot,
  type Add2eSpell,
  type Add2eCoinage,
  type Add2eEquipment,
  SAVING_THROW_KEYS,
  SAVING_THROW_LABELS,
  SavingThrowKey,
  THIEF_SKILL_LABELS,
  WEAPON_TYPES,
  Add2eThiefSkills,
} from './index';
/* ============================================================================
   DADOS PADRAO (espelha Add2eAdapter.getDefaultSheetTemplate)
   ============================================================================ */

const DEFAULT_ATTRIBUTES: Add2eAttributes = {
  strength: 10,
  exceptional_strength: null,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

const DEFAULT_COMBAT: Add2eCombat = {
  hp_current: 10,
  hp_max: 10,
  hp_temp: 0,
  ac_base: 10,
  ac_armor_bonus: 0,
  ac_shield_bonus: 0,
  ac_dex_adj: 0,
  ac_magic_bonus: 0,
  ac_final: 10,
  ac_without_shield: 10,
  ac_surprise: 10,
  ac_touch: 10,
  thac0_base: 20,
  thac0_mod: 0,
  thac0_effective: 20,
};

const DEFAULT_SAVING_THROWS: Add2eSavingThrow[] = [
  {
    name: 'Paralisia, Veneno ou Morte Mágica',
    key: 'paralyzation_poison_death',
    base: 10,
    modifier: 0,
    final: 10,
  },
  { name: 'Bastões, Cajados ou Varinhas', key: 'rod_staff_wand', base: 11, modifier: 0, final: 11 },
  {
    name: 'Petrificação ou Polimorfismo',
    key: 'petrification_polymorph',
    base: 12,
    modifier: 0,
    final: 12,
  },
  { name: 'Sopro de Dragão', key: 'dragon_breath', base: 13, modifier: 0, final: 13 },
  { name: 'Magia (Feitiços)', key: 'spell_magic', base: 14, modifier: 0, final: 14 },
];

const DEFAULT_SPELL_SLOTS: Add2eSpellSlot[] = [
  { level: 1, max: 0, current: 0 },
  { level: 2, max: 0, current: 0 },
  { level: 3, max: 0, current: 0 },
  { level: 4, max: 0, current: 0 },
  { level: 5, max: 0, current: 0 },
  { level: 6, max: 0, current: 0 },
  { level: 7, max: 0, current: 0 },
  { level: 8, max: 0, current: 0 },
  { level: 9, max: 0, current: 0 },
];

const DEFAULT_COINAGE: Add2eCoinage = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };

const DEFAULT_SHEET_DATA: Add2eSheetData = {
  character_info: {
    race: 'Humano',
    class_primary: 'Guerreiro',
    class_secondary: null,
    kit: null,
    level_primary: 1,
    level_secondary: null,
    alignment: 'LN',
    deity: null,
    age: 20,
    height: '1,80 m',
    weight: 75,
    languages: ['Comum'],
  },
  attributes: DEFAULT_ATTRIBUTES,
  combat: DEFAULT_COMBAT,
  saving_throws: DEFAULT_SAVING_THROWS,
  movement: { base_adnd_units: 12 },
  weapons: [],
  proficiencies: [],
  thief_skills: null,
  turn_undead: null,
  spells: { slots: DEFAULT_SPELL_SLOTS, known: [] },
  inventory: {
    coins: DEFAULT_COINAGE,
    equipment: [],
    total_weight: 0,
    encumbrance_state: 'unencumbered',
  },
  xp_log: [],
  gm_secret_notes: null,
};

function parseSheetData(json: string | null): Add2eSheetData {
  try {
    if (!json) return { ...DEFAULT_SHEET_DATA };
    const parsed = JSON.parse(json);
    return {
      ...DEFAULT_SHEET_DATA,
      ...parsed,
      attributes: { ...DEFAULT_ATTRIBUTES, ...(parsed.attributes || {}) },
      combat: { ...DEFAULT_COMBAT, ...(parsed.combat || {}) },
      saving_throws: parsed.saving_throws || DEFAULT_SAVING_THROWS,
      spells: {
        ...{ slots: DEFAULT_SPELL_SLOTS },
        ...(parsed.spells || {}),
        slots: parsed.spells?.slots || DEFAULT_SPELL_SLOTS,
      },
      inventory: {
        ...{
          coins: DEFAULT_COINAGE,
          equipment: [],
          total_weight: 0,
          encumbrance_state: 'unencumbered',
        },
        ...(parsed.inventory || {}),
      },
    } as Add2eSheetData;
  } catch {
    return { ...DEFAULT_SHEET_DATA };
  }
}

/* ============================================================================
   COMPONENTE PRINCIPAL
   ============================================================================ */

export function Add2eCharacterSheet({ sheet }: { sheet: CharacterSheet }) {
  const { updateSheet } = useCharacterSheetStore();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [data, setData] = useState<Add2eSheetData>(() => parseSheetData(sheet.system_data_json));
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setData(parseSheetData(sheet.system_data_json));
    setIsDirty(false);
  }, [sheet.system_data_json]);

  const scheduleSave = useCallback(
    (next: Add2eSheetData) => {
      setData(next);
      setIsDirty(true);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        void updateSheet({
          id: sheet.id,
          system_data_json: JSON.stringify(next),
        });
        setIsDirty(false);
        debounceRef.current = null;
      }, 800);
    },
    [sheet.id, updateSheet]
  );

  const setField = useCallback(
    (path: string[], value: unknown) => {
      const next = JSON.parse(JSON.stringify(data)) as Add2eSheetData;
      let obj: unknown = next;
      for (let i = 0; i < path.length - 1; i++) {
        obj = (obj as Record<string, unknown>)[path[i]!];
      }
      (obj as Record<string, unknown>)[path[path.length - 1]!] = value;
      scheduleSave(next);
    },
    [data, scheduleSave]
  );

  /* --------------------------------------------------------------------------
     CALCULADOS
     -------------------------------------------------------------------------- */
  const rules = useMemo(
    () => calculateAllAdjustments(data.attributes, data.character_info.class_primary),
    [data.attributes, data.character_info.class_primary]
  );
  const combatWithAC = useMemo(
    () => calculateAC(data.combat, rules.dexterity.defensive_adj),
    [data.combat, rules.dexterity.defensive_adj]
  );
  const combatFinal = useMemo(() => calculateTHAC0(combatWithAC), [combatWithAC]);
  const weight = useMemo(
    () => calculateInventoryWeight(data.inventory.coins, data.inventory.equipment),
    [data.inventory.coins, data.inventory.equipment]
  );
  const encumbrance = useMemo(
    () => calculateEncumbrance(weight, rules.strength.weight_allow),
    [weight, rules.strength.weight_allow]
  );

  const hpPercent =
    data.combat.hp_max > 0 ? (data.combat.hp_current / data.combat.hp_max) * 100 : 0;

  const isThief = ['ladino', 'thief', 'assassino', 'assassin', 'bardo', 'bard'].some((w) =>
    data.character_info.class_primary.toLowerCase().includes(w)
  );
  const isClericOrPaladin = ['clérigo', 'cleric', 'paladino', 'paladin', 'druida', 'druid'].some(
    (w) => data.character_info.class_primary.toLowerCase().includes(w)
  );

  /* --------------------------------------------------------------------------
     HANDLERS DE ROLAGEM
     -------------------------------------------------------------------------- */
  const rollSavingThrow = useCallback((st: Add2eSavingThrow) => {
    const roll = 1 + Math.floor(Math.random() * 20);
    const success = roll >= (st.final ?? 0);
    window.alert(
      `Jogada de Proteção: ${st.name ?? ''}\n` +
        `Rolagem: 1d20 = ${roll}\n` +
        `Valor alvo: ${st.final ?? 0}\n` +
        `${success ? 'SUCESSO' : 'FALHA'}`
    );
  }, []);

  const rollThiefSkill = useCallback((name: string, value: number) => {
    const roll = 1 + Math.floor(Math.random() * 100);
    const success = roll <= value;
    window.alert(
      `Habilidade: ${name}\n` +
        `Rolagem: d100 = ${roll}\n` +
        `Valor alvo: ${value}%\n` +
        `${success ? 'SUCESSO' : 'FALHA'}`
    );
  }, []);

  /* --------------------------------------------------------------------------
     HANDLERS DE ADICIONAR ITENS (extraídos para evitar problemas de parse JSX)
     -------------------------------------------------------------------------- */
  const addWeapon = useCallback(() => {
    const next: Add2eWeapon[] = [
      ...data.weapons,
      {
        id: crypto.randomUUID(),
        name: '',
        attacks_per_round: 1,
        to_hit_adj: 0,
        damage_vs_small: '1d6',
        damage_vs_large: '1d8',
        range: '',
        type: 'P',
        speed_factor: 0,
      },
    ];
    scheduleSave({ ...data, weapons: next });
  }, [data, scheduleSave]);

  const addNonweaponProficiency = useCallback(() => {
    const next: Add2eProficiency[] = [
      ...data.proficiencies,
      {
        id: crypto.randomUUID(),
        name: '',
        type: 'nonweapon',
        slots: 1,
        linked_attribute: 'dexterity',
        modifier: 0,
        target: 0,
      },
    ];
    scheduleSave({ ...data, proficiencies: next });
  }, [data, scheduleSave]);

  const addWeaponProficiency = useCallback(() => {
    const next: Add2eProficiency[] = [
      ...data.proficiencies,
      {
        id: crypto.randomUUID(),
        name: '',
        type: 'weapon',
        slots: 1,
        linked_attribute: '',
        modifier: 0,
        target: 0,
      },
    ];
    scheduleSave({ ...data, proficiencies: next });
  }, [data, scheduleSave]);

  const addSpell = useCallback(() => {
    const next: Add2eSpell[] = [
      ...data.spells.known,
      {
        id: crypto.randomUUID(),
        name: '',
        level: 1,
        type: 'arcane',
        memorized: false,
        cast: false,
      },
    ];
    scheduleSave({ ...data, spells: { ...data.spells, known: next } });
  }, [data, scheduleSave]);

  const addEquipment = useCallback(() => {
    const next: Add2eEquipment[] = [
      ...data.inventory.equipment,
      { id: crypto.randomUUID(), name: '', weight: 0, quantity: 1 },
    ];
    scheduleSave({ ...data, inventory: { ...data.inventory, equipment: next } });
  }, [data, scheduleSave]);

  const restoreSpells = useCallback(() => {
    const next = {
      ...data.spells,
      slots: data.spells.slots.map((sl) => ({ ...sl, current: sl.max })),
    };
    scheduleSave({ ...data, spells: next });
    window.alert('Magias restauradas após descanso completo.');
  }, [data, scheduleSave]);

  /* --------------------------------------------------------------------------
     RENDERIZACAO DE ATRIBUTO
     -------------------------------------------------------------------------- */
  const ATTRIBUTE_FIELDS: Array<{ key: keyof Add2eAttributes; label: string; short: string }> = [
    { key: 'strength', label: 'Força', short: 'FOR' },
    { key: 'dexterity', label: 'Destreza', short: 'DES' },
    { key: 'constitution', label: 'Constituição', short: 'CON' },
    { key: 'intelligence', label: 'Inteligência', short: 'INT' },
    { key: 'wisdom', label: 'Sabedoria', short: 'SAI' },
    { key: 'charisma', label: 'Carisma', short: 'CAR' },
  ];

  const getAttributeAdjustments = (key: keyof Add2eAttributes): React.ReactNode => {
    if (key === 'strength') {
      const s = rules.strength;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">
            Hit Prob: {s.hit_prob >= 0 ? '+' : ''}
            {s.hit_prob}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Dano: {s.dmg_adj >= 0 ? '+' : ''}
            {s.dmg_adj}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Peso Permitido: {s.weight_allow} lb
          </div>
          <div className="dm-text-[10px] dm-text-secondary">Carga Máx: {s.max_press} lb</div>
          <div className="dm-text-[10px] dm-text-secondary">Abrir Portas: {s.open_door} em 6</div>
          <div className="dm-text-[10px] dm-text-secondary">Dobrar Barras: {s.bend_bars}%</div>
          {data.attributes.exceptional_strength != null && (
            <div className="dm-text-[10px] dm-text-accent-gold mt-1">
              18/{data.attributes.exceptional_strength}
            </div>
          )}
        </div>
      );
    }
    if (key === 'dexterity') {
      const d = rules.dexterity;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">
            Reação: {d.reaction_adj >= 0 ? '+' : ''}
            {d.reaction_adj}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Ataque Dist: {d.missile_attack_adj >= 0 ? '+' : ''}
            {d.missile_attack_adj}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            CA Defensiva: {d.defensive_adj >= 0 ? '+' : ''}
            {d.defensive_adj}
          </div>
        </div>
      );
    }
    if (key === 'constitution') {
      const c = rules.constitution;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">
            PV/HD: {c.hp_per_hd >= 0 ? '+' : ''}
            {c.hp_per_hd}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">Choque: {c.system_shock}%</div>
          <div className="dm-text-[10px] dm-text-secondary">
            Ressurreição: {c.resurrection_survival}%
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Veneno: {c.poison_save_adj >= 0 ? '+' : ''}
            {c.poison_save_adj}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">Regeneração: {c.regeneration}</div>
        </div>
      );
    }
    if (key === 'intelligence') {
      const i = rules.intelligence;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">
            Idiomas Adic.: {i.additional_languages}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Máx. Nível Magia: {i.max_spell_level}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Aprender Magia: {i.learn_spell_chance}%
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Magias/Nível: {i.max_spells_per_level}
          </div>
          {i.illusion_immunity && (
            <div className="dm-text-[10px] dm-text-emerald mt-1">Imune a Ilusões</div>
          )}
        </div>
      );
    }
    if (key === 'wisdom') {
      const w = rules.wisdom;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">
            Defesa Mágica: {w.magical_defense_adj >= 0 ? '+' : ''}
            {w.magical_defense_adj}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Magias Divinas Bônus: {w.bonus_spells.filter((b) => b > 0).join(', ') || '—'}
          </div>
          <div className="dm-text-[10px] dm-text-secondary">
            Falha Magia: {w.spell_failure_chance}%
          </div>
          {w.mental_spell_immunity && (
            <div className="dm-text-[10px] dm-text-emerald mt-1">Imune a Magias Mentais</div>
          )}
        </div>
      );
    }
    if (key === 'charisma') {
      const ch = rules.charisma;
      return (
        <div className="space-y-1 pt-2">
          <div className="dm-text-[10px] dm-text-secondary">Máx. Seguidores: {ch.max_henchmen}</div>
          <div className="dm-text-[10px] dm-text-secondary">Lealdade Base: {ch.loyalty_base}%</div>
          <div className="dm-text-[10px] dm-text-secondary">
            Reação: {ch.reaction_adj >= 0 ? '+' : ''}
            {ch.reaction_adj}
          </div>
        </div>
      );
    }
    return null;
  };

  /* --------------------------------------------------------------------------
     ENCUMBRANCE BADGE VARIANT
     -------------------------------------------------------------------------- */
  const encumbranceBadgeVariant = useMemo(() => {
    switch (encumbrance.state) {
      case 'unencumbered':
        return 'emerald';
      case 'light':
        return 'slate';
      case 'moderate':
        return 'gold';
      case 'heavy':
        return 'crimson';
      case 'severe':
        return 'crimson';
    }
  }, [encumbrance.state]);

  const encumbranceLabel = useMemo(() => {
    switch (encumbrance.state) {
      case 'unencumbered':
        return 'Sem Carga';
      case 'light':
        return 'Leve';
      case 'moderate':
        return 'Moderada';
      case 'heavy':
        return 'Pesada';
      case 'severe':
        return 'Severa';
    }
  }, [encumbrance.state]);

  return (
    <div className="dm-bg-obsidian flex h-full w-full flex-col overflow-hidden">
      <div className="overflow-y-auto p-6">
        {/* Cabeçalho Identitário */}
        <Card className="mb-6">
          <CardHeader title="Identidade do Personagem" icon="🧾" />
          <div className="grid gap-4 p-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Raça</label>
              <Input
                value={data.character_info.race}
                onChange={(e) => setField(['character_info', 'race'], e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Classe Primária</label>
              <Input
                value={data.character_info.class_primary}
                onChange={(e) => setField(['character_info', 'class_primary'], e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Classe Secundária</label>
              <Input
                value={data.character_info.class_secondary ?? ''}
                onChange={(e) =>
                  setField(['character_info', 'class_secondary'], e.target.value || null)
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Kit / Especialização</label>
              <Input
                value={data.character_info.kit ?? ''}
                onChange={(e) => setField(['character_info', 'kit'], e.target.value || null)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Nível Primário</label>
              <NumberStepper
                value={data.character_info.level_primary}
                onChange={(v) => setField(['character_info', 'level_primary'], v)}
                min={1}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Nível Secundário</label>
              <NumberStepper
                value={data.character_info.level_secondary ?? 0}
                onChange={(v) => setField(['character_info', 'level_secondary'], v || null)}
                min={0}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Tendência (Alinhamento)</label>
              <Select
                value={data.character_info.alignment}
                onChange={(e) => setField(['character_info', 'alignment'], e.target.value)}
              >
                <option value="LD">LG — Leal Bom</option>
                <option value="LN">LN — Leal Neutro</option>
                <option value="LE">LE — Leal Mau</option>
                <option value="ND">NG — Neutro Bom</option>
                <option value="NN">NN — Neutro Verdadeiro</option>
                <option value="NE">NE — Neutro Mau</option>
                <option value="CD">CG — Caótico Bom</option>
                <option value="CN">CN — Caótico Neutro</option>
                <option value="CE">CE — Caótico Mau</option>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Divindade</label>
              <Input
                value={data.character_info.deity ?? ''}
                onChange={(e) => setField(['character_info', 'deity'], e.target.value || null)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Idade</label>
              <NumberStepper
                value={data.character_info.age}
                onChange={(v) => setField(['character_info', 'age'], v)}
                min={1}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Altura</label>
              <Input
                value={data.character_info.height}
                onChange={(e) => setField(['character_info', 'height'], e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Peso (lb)</label>
              <NumberStepper
                value={data.character_info.weight}
                onChange={(v) => setField(['character_info', 'weight'], v)}
                min={1}
              />
            </div>
            <div className="col-span-2 flex flex-col gap-1">
              <label className="dm-block dm-text-xs dm-text-muted">Idiomas Conhecidos</label>
              <Input
                value={data.character_info.languages.join(', ')}
                onChange={(e) =>
                  setField(
                    ['character_info', 'languages'],
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
              />
            </div>
          </div>
        </Card>

        {/* Painel de Atributos */}
        <Card className="mb-6">
          <CardHeader title="Atributos e Ajustes" icon="💪" />
          <div className="grid gap-4 p-4 md:grid-cols-3 lg:grid-cols-6">
            {ATTRIBUTE_FIELDS.map((field) => {
              const val = data.attributes[field.key];
              return (
                <div
                  key={field.key}
                  className="dm-bg-slate dm-border-subtle flex flex-col items-center rounded-lg border p-3"
                >
                  <div className="dm-text-[10px] dm-text-muted mb-1 uppercase tracking-wider">
                    {field.short}
                  </div>
                  <div className="dm-font-display dm-text-2xl dm-text-primary mb-1 font-mono tabular-nums">
                    {val}
                  </div>
                  {data.attributes.exceptional_strength != null && field.key === 'strength' && (
                    <div className="dm-text-xs dm-text-accent-gold mb-1 font-mono">
                      18/{data.attributes.exceptional_strength}
                    </div>
                  )}
                  <div>{getAttributeAdjustments(field.key)}</div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Grid principal: Combate | Salvaguardas | Perícias */}
        <div className="grid gap-6 md:grid-cols-3">
          {/* Combate & Defesa */}
          <Card className="flex flex-1 flex-col">
            <CardHeader title="Combate & Defesa" icon="⚔️" />
            <div className="flex-1 space-y-4 overflow-auto p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PV Máximo</label>
                  <Input
                    type="number"
                    value={data.combat.hp_max}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      setField(['combat', 'hp_max'], v);
                      setField(['combat', 'hp_current'], Math.min(data.combat.hp_current, v));
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PV Atual</label>
                  <div className="flex items-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setField(['combat', 'hp_current'], Math.max(0, data.combat.hp_current - 1))
                      }
                    >
                      −1
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setField(['combat', 'hp_current'], Math.max(0, data.combat.hp_current - 5))
                      }
                    >
                      −5
                    </Button>
                    <Input
                      type="number"
                      value={data.combat.hp_current}
                      onChange={(e) =>
                        setField(['combat', 'hp_current'], Number(e.target.value) || 0)
                      }
                      className="w-16"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setField(['combat', 'hp_current'], data.combat.hp_current + 1)}
                    >
                      +1
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setField(['combat', 'hp_current'], data.combat.hp_current + 5)}
                    >
                      +5
                    </Button>
                  </div>
                  <div className="bg-dm-border-subtle/30 mt-1 h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="dm-bg-emerald h-full transition-all duration-300"
                      style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
                    />
                  </div>
                  <div className="dm-text-[10px] dm-text-muted text-right">
                    {data.combat.hp_current} / {data.combat.hp_max}
                  </div>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PV Temporários</label>
                  <Input
                    type="number"
                    value={data.combat.hp_temp}
                    onChange={(e) => setField(['combat', 'hp_temp'], Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="dm-border-subtle bg-dm-bg-elevated/30 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3 flex items-center gap-2">
                  <span>CA Descendente (−10 a 10)</span>
                  <Badge variant="slate">Quanto menor, melhor</Badge>
                </div>
                <div className="grid gap-2 text-sm md:grid-cols-4">
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">CA Base</div>
                    <div className="dm-font-mono dm-text-primary tabular-nums">
                      {combatFinal.ac_base}
                    </div>
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Armadura</div>
                    <Input
                      type="number"
                      value={data.combat.ac_armor_bonus}
                      onChange={(e) =>
                        setField(['combat', 'ac_armor_bonus'], Number(e.target.value) || 0)
                      }
                      className="w-full text-sm"
                    />
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Escudo</div>
                    <Input
                      type="number"
                      value={data.combat.ac_shield_bonus}
                      onChange={(e) =>
                        setField(['combat', 'ac_shield_bonus'], Number(e.target.value) || 0)
                      }
                      className="w-full text-sm"
                    />
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Destreza</div>
                    <div className="dm-font-mono tabular-nums">
                      {combatFinal.ac_dex_adj >= 0 ? '+' : ''}
                      {combatFinal.ac_dex_adj}
                    </div>
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Mágico</div>
                    <Input
                      type="number"
                      value={data.combat.ac_magic_bonus}
                      onChange={(e) =>
                        setField(['combat', 'ac_magic_bonus'], Number(e.target.value) || 0)
                      }
                      className="w-full text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <div className="dm-text-[10px] dm-text-muted">CA Final</div>
                    <div className="dm-font-display dm-text-lg dm-text-primary font-mono tabular-nums">
                      {combatFinal.ac_final}
                    </div>
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Sem Escudo</div>
                    <div className="dm-font-mono tabular-nums">{combatFinal.ac_without_shield}</div>
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Surpreso</div>
                    <div className="dm-font-mono tabular-nums">{combatFinal.ac_surprise}</div>
                  </div>
                  <div>
                    <div className="dm-text-[10px] dm-text-muted">Toque / Magia</div>
                    <div className="dm-font-mono tabular-nums">{combatFinal.ac_touch}</div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">THAC0 Base</label>
                  <Input
                    type="number"
                    value={data.combat.thac0_base}
                    onChange={(e) =>
                      setField(['combat', 'thac0_base'], Number(e.target.value) || 20)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">THAC0 Mod.</label>
                  <Input
                    type="number"
                    value={data.combat.thac0_mod}
                    onChange={(e) => setField(['combat', 'thac0_mod'], Number(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">THAC0 Efetivo</label>
                  <div className="dm-font-display dm-text-lg dm-text-primary font-mono tabular-nums">
                    {combatFinal.thac0_effective}
                  </div>
                </div>
              </div>

              {/* Tabela de Armas */}
              <div className="dm-border-subtle bg-dm-bg-elevated/30 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3 flex items-center gap-2">
                  <span>Armas Equipadas</span>
                  <Button variant="outline" size="sm" onClick={addWeapon}>
                    + Arma
                  </Button>
                </div>
                <div className="max-h-48 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="dm-border-subtle border-b">
                        <th className="dm-text-[10px] dm-text-muted pb-1 text-left">Nome</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Ataques/Rd
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Acerto
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-20 pb-1 text-center">
                          Dano (P vs. G)
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Alcance
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-center">Tipo</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Speed Factor
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.weapons.map((w, idx) => (
                        <tr
                          key={w.id}
                          className="dm-border-subtle hover:dm-bg-interactive/30 border-b"
                        >
                          <td className="py-1">
                            <Input
                              value={w.name}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={w.attacks_per_round}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = {
                                  ...next[idx],
                                  attacks_per_round: Number(e.target.value) || 1,
                                };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={w.to_hit_adj}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = {
                                  ...next[idx],
                                  to_hit_adj: Number(e.target.value) || 0,
                                };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <div className="flex gap-1">
                              <Input
                                value={w.damage_vs_small}
                                onChange={(e) => {
                                  const next = [...data.weapons];
                                  next[idx] = { ...next[idx], damage_vs_small: e.target.value };
                                  setField(['weapons'], next);
                                }}
                                className="w-full bg-transparent text-center text-sm"
                                placeholder="1d6"
                              />
                              <span className="dm-text-[10px] dm-text-muted">vs</span>
                              <Input
                                value={w.damage_vs_large}
                                onChange={(e) => {
                                  const next = [...data.weapons];
                                  next[idx] = { ...next[idx], damage_vs_large: e.target.value };
                                  setField(['weapons'], next);
                                }}
                                className="w-full bg-transparent text-center text-sm"
                                placeholder="1d8"
                              />
                            </div>
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              value={w.range}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = { ...next[idx], range: e.target.value };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Select
                              value={w.type}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = {
                                  ...next[idx],
                                  type: e.target.value as 'C' | 'P' | 'E',
                                };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-sm"
                            >
                              {Object.entries(WEAPON_TYPES).map(([val, label]) => (
                                <option key={val} value={val}>
                                  {String(label)}
                                </option>
                              ))}
                            </Select>
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={w.speed_factor}
                              onChange={(e) => {
                                const next = [...data.weapons];
                                next[idx] = {
                                  ...next[idx],
                                  speed_factor: Number(e.target.value) || 0,
                                };
                                setField(['weapons'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-right">
                            <Button
                              variant="danger-crimson"
                              size="sm"
                              onClick={() =>
                                setField(
                                  ['weapons'],
                                  data.weapons.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              ×
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="dm-text-[10px] dm-text-muted mt-2">
                  O Fator de Velocidade é integrado ao cálculo de iniciativa do combate (1d10 +
                  Speed Factor, ordem crescente).
                </p>
              </div>
            </div>
          </Card>

          {/* Jogadas de Proteção */}
          <Card className="flex flex-1 flex-col">
            <CardHeader title="Jogadas de Proteção" icon="🛡️" />
            <div className="flex-1 space-y-3 overflow-auto p-4">
              {data.saving_throws.map((st) => (
                <div
                  key={st.key ?? ''}
                  className="dm-bg-slate dm-border-subtle flex items-center justify-between rounded-md border p-2"
                >
                  <div>
                    <div className="dm-text-sm dm-text-primary">{st.name ?? ''}</div>
                    <div className="dm-text-[10px] dm-text-muted">
                      Base {st.base ?? 0} • Mod {(st.modifier ?? 0 >= 0) ? '+' : ''}
                      {st.modifier ?? 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="dm-font-display dm-text-lg dm-text-primary font-mono tabular-nums">
                      {st.final ?? 0}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => rollSavingThrow(st)}>
                      Rolar
                    </Button>
                  </div>
                </div>
              ))}
              <div className="dm-border-subtle/50 border-t pt-2">
                <label className="dm-block dm-text-[10px] dm-text-muted mb-1">
                  Modificadores (ex: bônus racial, Sabedoria vs Magia)
                </label>
                <div className="grid gap-2 md:grid-cols-2">
                  {SAVING_THROW_KEYS.map((key) => {
                    const k = key as SavingThrowKey;
                    return (
                      <div key={k} className="flex flex-col gap-1">
                        <label className="dm-text-[10px] dm-text-muted">
                          {SAVING_THROW_LABELS[k as keyof typeof SAVING_THROW_LABELS]}
                        </label>
                        <Input
                          type="number"
                          value={data.saving_throws.find((s) => s.key === k)?.modifier ?? 0}
                          onChange={(e) => {
                            const next = [...data.saving_throws];
                            const idx = next.findIndex((s) => s.key === k);
                            if (idx >= 0 && next[idx]) {
                              next[idx] = {
                                ...next[idx],
                                modifier: Number(e.target.value) || 0,
                                final: (next[idx].base ?? 0) + (Number(e.target.value) || 0),
                              };
                              setField(['saving_throws'], next);
                            }
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* Perícias & Talentos */}
          <Card className="flex flex-1 flex-col">
            <CardHeader title="Perícias & Talentos" icon="📜" />
            <div className="flex-1 space-y-4 overflow-auto p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">
                    Slots de Perícias com Armas
                  </label>
                  <div className="dm-text-xs dm-text-muted">Disponíveis vs. Gastos</div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">
                    Slots de Perícias Não-Armadas
                  </label>
                  <div className="dm-text-xs dm-text-muted">Disponíveis vs. Gastos</div>
                </div>
              </div>

              <div className="dm-border-subtle bg-dm-bg-elevated/30 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3">
                  Perícias com Armas (Nível: Proficiente / Especialização / Maestria)
                </div>
                <div className="max-h-40 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="dm-border-subtle border-b">
                        <th className="dm-text-[10px] dm-text-muted pb-1 text-left">Perícia</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Slots
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.proficiencies
                        .filter((p) => p.type === 'weapon')
                        .map((p, idx) => (
                          <tr
                            key={p.id ?? idx}
                            className="dm-border-subtle hover:dm-bg-interactive/30 border-b"
                          >
                            <td className="py-1">
                              <Input
                                value={p.name ?? ''}
                                onChange={(e) => {
                                  const next = [...data.proficiencies];
                                  next[idx] = { ...next[idx], name: e.target.value };
                                  setField(['proficiencies'], next);
                                }}
                                className="w-full bg-transparent text-sm"
                              />
                            </td>
                            <td className="py-1 text-center">
                              <NumberStepper
                                value={p.slots ?? 0}
                                onChange={(v) => {
                                  const next = [...data.proficiencies];
                                  if (next[idx]) {
                                    next[idx] = { ...next[idx], slots: v };
                                    setField(['proficiencies'], next);
                                  }
                                }}
                              />
                            </td>
                            <td className="py-1 text-right">
                              <Button
                                variant="danger-crimson"
                                size="sm"
                                onClick={() =>
                                  setField(
                                    ['proficiencies'],
                                    data.proficiencies.filter(
                                      (_, i) =>
                                        i !== idx || data.proficiencies[i]?.type !== 'weapon'
                                    )
                                  )
                                }
                              >
                                ×
                              </Button>
                            </td>
                          </tr>
                        ))}
                      <tr>
                        <td className="py-1">
                          <Button variant="outline" size="sm" onClick={addWeaponProficiency}>
                            + Perícia Arma
                          </Button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="dm-border-subtle bg-dm-bg-elevated/30 mt-3 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3">
                  Perícias Não-Armadas (Atributo vinculado + Modificador = Valor Alvo)
                </div>
                <div className="max-h-40 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="dm-border-subtle border-b">
                        <th className="dm-text-[10px] dm-text-muted pb-1 text-left">Perícia</th>
                        <th className="dm-text-[10px] dm-text-muted w-20 pb-1 text-center">
                          Atributo
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">Mod.</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">Alvo</th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.proficiencies
                        .filter((p) => p.type === 'nonweapon')
                        .map((p, idx) => (
                          <tr
                            key={p.id ?? idx}
                            className="dm-border-subtle hover:dm-bg-interactive/30 border-b"
                          >
                            <td className="py-1">
                              <Input
                                value={p.name ?? ''}
                                onChange={(e) => {
                                  const next = [...data.proficiencies];
                                  next[idx] = { ...next[idx], name: e.target.value };
                                  setField(['proficiencies'], next);
                                }}
                                className="w-full bg-transparent text-sm"
                              />
                            </td>
                            <td className="py-1 text-center">
                              <Select
                                value={p.linked_attribute ?? ''}
                                onChange={(e) => {
                                  const next = [...data.proficiencies];
                                  next[idx] = { ...next[idx], linked_attribute: e.target.value };
                                  setField(['proficiencies'], next);
                                }}
                                className="w-full bg-transparent text-sm"
                              >
                                <option value="strength">Força</option>
                                <option value="dexterity">Destreza</option>
                                <option value="constitution">Constituição</option>
                                <option value="intelligence">Inteligência</option>
                                <option value="wisdom">Sabedoria</option>
                                <option value="charisma">Carisma</option>
                              </Select>
                            </td>
                            <td className="py-1 text-center">
                              <Input
                                type="number"
                                value={p.modifier ?? 0}
                                onChange={(e) => {
                                  const next = [...data.proficiencies];
                                  if (next[idx]) {
                                    next[idx] = {
                                      ...next[idx],
                                      modifier: Number(e.target.value) || 0,
                                    };
                                    setField(['proficiencies'], next);
                                  }
                                }}
                                className="w-full bg-transparent text-center text-sm"
                              />
                            </td>
                            <td className="py-1 text-center">
                              <div className="dm-font-mono tabular-nums">{p.target ?? 0}</div>
                            </td>
                            <td className="py-1 text-right">
                              <Button
                                variant="danger-crimson"
                                size="sm"
                                onClick={() =>
                                  setField(
                                    ['proficiencies'],
                                    data.proficiencies.filter(
                                      (_, i) =>
                                        i !== idx || data.proficiencies[i]?.type !== 'nonweapon'
                                    )
                                  )
                                }
                              >
                                ×
                              </Button>
                            </td>
                          </tr>
                        ))}
                      <tr>
                        <td className="py-1">
                          <Button variant="outline" size="sm" onClick={addNonweaponProficiency}>
                            + Perícia Não-Arma
                          </Button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Habilidades de Ladino */}
              {isThief && (
                <div className="dm-border-subtle bg-dm-bg-elevated/30 mt-3 rounded-lg border p-3">
                  <div className="dm-font-display dm-text-xs dm-text-primary mb-3">
                    Habilidades de Ladino (%)
                  </div>
                  <div className="grid gap-3 md:grid-cols-4">
                    {(Object.keys(THIEF_SKILL_LABELS) as (keyof Add2eThiefSkills)[]).map((key) => {
                      const label = THIEF_SKILL_LABELS[key];
                      const value = data.thief_skills?.[key] ?? 0;
                      return (
                        <div key={key} className="flex flex-col gap-1">
                          <label className="dm-text-[10px] dm-text-muted">{label}</label>
                          <div className="dm-font-mono dm-text-primary tabular-nums">{value}</div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => rollThiefSkill(label, value)}
                          >
                            Rolar
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Expulsão de Mortos-Vivos */}
              {isClericOrPaladin && (
                <div className="dm-border-subtle bg-dm-bg-elevated/30 mt-3 rounded-lg border p-3">
                  <div className="dm-font-display dm-text-xs dm-text-primary mb-3 flex items-center gap-2">
                    <span>Expulsão de Mortos-Vivos (Turn Undead)</span>
                    <Badge variant="slate">Clérigo / Paladino</Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="dm-block dm-text-xs dm-text-muted">
                      Resultado da expulsão
                    </label>
                    <Input
                      value={data.turn_undead ?? ''}
                      onChange={(e) => setField(['turn_undead'], e.target.value || null)}
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Linha inferior: Magias | Inventário */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Grimório de Magias */}
          <Card className="flex flex-1 flex-col">
            <CardHeader title="Grimório de Magias" icon="📖" />
            <div className="flex-1 space-y-4 overflow-auto p-4">
              <div className="grid gap-2 md:grid-cols-3">
                {data.spells.slots.map((slot) => (
                  <div
                    key={slot.level}
                    className="dm-bg-slate dm-border-subtle flex flex-col items-center rounded-lg border p-2"
                  >
                    <div className="dm-text-[10px] dm-text-muted">{slot.level}º Círculo</div>
                    <div className="dm-text-xs dm-text-muted">Disponível</div>
                    <div className="dm-font-display dm-text-lg dm-text-primary font-mono tabular-nums">
                      {slot.current}
                    </div>
                    <div className="dm-text-[10px] dm-text-muted">de {slot.max}</div>
                    <div className="mt-1 flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const next = [...data.spells.slots];
                          const s = next.find((sl) => sl.level === slot.level);
                          if (s) s.current = Math.max(0, s.current - 1);
                          setField(['spells', 'slots'], next);
                        }}
                        disabled={slot.current <= 0}
                      >
                        −
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const next = [...data.spells.slots];
                          const s = next.find((sl) => sl.level === slot.level);
                          if (s) s.current = Math.min(s.max, s.current + 1);
                          setField(['spells', 'slots'], next);
                        }}
                        disabled={slot.current >= slot.max}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="dm-border-subtle bg-dm-bg-elevated/30 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3">
                  Magias Conhecidas
                </div>
                <div className="max-h-40 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="dm-border-subtle border-b">
                        <th className="dm-text-[10px] dm-text-muted pb-1 text-left">Nome</th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-center">
                          Nível
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">Tipo</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Memorizada
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Lançada
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.spells.known.map((s, idx) => (
                        <tr
                          key={s.id}
                          className="dm-border-subtle hover:dm-bg-interactive/30 border-b"
                        >
                          <td className="py-1">
                            <Input
                              value={s.name}
                              onChange={(e) => {
                                const next = [...data.spells.known];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setField(['spells', 'known'], next);
                              }}
                              className="w-full bg-transparent text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={s.level}
                              onChange={(e) => {
                                const next = [...data.spells.known];
                                next[idx] = { ...next[idx], level: Number(e.target.value) || 1 };
                                setField(['spells', 'known'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Select
                              value={s.type}
                              onChange={(e) => {
                                const next = [...data.spells.known];
                                next[idx] = {
                                  ...next[idx],
                                  type: e.target.value as 'arcane' | 'divine',
                                };
                                setField(['spells', 'known'], next);
                              }}
                              className="w-full bg-transparent text-sm"
                            >
                              <option value="arcane">Arcana</option>
                              <option value="divine">Divina</option>
                            </Select>
                          </td>
                          <td className="py-1 text-center">
                            <input
                              type="checkbox"
                              checked={s.memorized}
                              onChange={(e) => {
                                const next = [...data.spells.known];
                                next[idx] = { ...next[idx], memorized: e.target.checked };
                                setField(['spells', 'known'], next);
                              }}
                              className="dm-bg-interactive dm-border dm-text-crimson focus:dm-ring-gold rounded"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <input
                              type="checkbox"
                              checked={s.cast}
                              onChange={(e) => {
                                const next = [...data.spells.known];
                                next[idx] = { ...next[idx], cast: e.target.checked };
                                setField(['spells', 'known'], next);
                              }}
                              className="dm-bg-interactive dm-border dm-text-crimson focus:dm-ring-gold rounded"
                            />
                          </td>
                          <td className="py-1 text-right">
                            <Button
                              variant="danger-crimson"
                              size="sm"
                              onClick={() =>
                                setField(
                                  ['spells', 'known'],
                                  data.spells.known.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              ×
                            </Button>
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="col-span-5 py-1">
                          <Button variant="outline" size="sm" onClick={addSpell}>
                            + Magia
                          </Button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button variant="primary-gold" size="sm" onClick={restoreSpells}>
                    Descanso Completo (Restaurar Magias)
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Inventário & Carga */}
          <Card className="flex flex-1 flex-col">
            <CardHeader title="Inventário & Carga" icon="🎒" />
            <div className="flex-1 space-y-4 overflow-auto p-4">
              <div className="grid gap-4 md:grid-cols-5">
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PP (Platina)</label>
                  <Input
                    type="number"
                    value={data.inventory.coins.pp}
                    onChange={(e) =>
                      setField(['inventory', 'coins', 'pp'], Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PO (Ouro)</label>
                  <Input
                    type="number"
                    value={data.inventory.coins.gp}
                    onChange={(e) =>
                      setField(['inventory', 'coins', 'gp'], Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PE (Eletrum)</label>
                  <Input
                    type="number"
                    value={data.inventory.coins.ep}
                    onChange={(e) =>
                      setField(['inventory', 'coins', 'ep'], Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PS (Prata)</label>
                  <Input
                    type="number"
                    value={data.inventory.coins.sp}
                    onChange={(e) =>
                      setField(['inventory', 'coins', 'sp'], Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="dm-block dm-text-xs dm-text-muted">PC (Cobre)</label>
                  <Input
                    type="number"
                    value={data.inventory.coins.cp}
                    onChange={(e) =>
                      setField(['inventory', 'coins', 'cp'], Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>

              <div className="dm-border-subtle bg-dm-bg-elevated/30 rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-3">Equipamento</div>
                <div className="max-h-40 overflow-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="dm-border-subtle border-b">
                        <th className="dm-text-[10px] dm-text-muted pb-1 text-left">Item</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Peso Unit.
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">Qtd.</th>
                        <th className="dm-text-[10px] dm-text-muted w-16 pb-1 text-center">
                          Total
                        </th>
                        <th className="dm-text-[10px] dm-text-muted w-12 pb-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.inventory.equipment.map((e, idx) => (
                        <tr
                          key={e.id ?? idx}
                          className="dm-border-subtle hover:dm-bg-interactive/30 border-b"
                        >
                          <td className="py-1">
                            <Input
                              value={e.name ?? ''}
                              onChange={(ev) => {
                                const next = [...data.inventory.equipment];
                                next[idx] = { ...next[idx], name: ev.target.value };
                                setField(['inventory', 'equipment'], next);
                              }}
                              className="w-full bg-transparent text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={e.weight ?? 0}
                              onChange={(ev) => {
                                const next = [...data.inventory.equipment];
                                next[idx] = { ...next[idx], weight: Number(ev.target.value) || 0 };
                                setField(['inventory', 'equipment'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <Input
                              type="number"
                              value={e.quantity ?? 1}
                              onChange={(ev) => {
                                const next = [...data.inventory.equipment];
                                next[idx] = {
                                  ...next[idx],
                                  quantity: Number(ev.target.value) || 1,
                                };
                                setField(['inventory', 'equipment'], next);
                              }}
                              className="w-full bg-transparent text-center text-sm"
                            />
                          </td>
                          <td className="py-1 text-center">
                            <div className="dm-font-mono tabular-nums">
                              {(e.weight ?? 0) * (e.quantity ?? 1)}
                            </div>
                          </td>
                          <td className="py-1 text-right">
                            <Button
                              variant="danger-crimson"
                              size="sm"
                              onClick={() =>
                                setField(
                                  ['inventory', 'equipment'],
                                  data.inventory.equipment.filter((_, i) => i !== idx)
                                )
                              }
                            >
                              ×
                            </Button>
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="col-span-4 py-1">
                          <Button variant="outline" size="sm" onClick={addEquipment}>
                            + Item
                          </Button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-3">
                <div className="dm-font-display dm-text-xs dm-text-primary mb-2">
                  Estado de Carga
                </div>
                <div className="flex items-center gap-3">
                  <div className="dm-text-xs dm-text-muted">Peso Total Carregado:</div>
                  <div className="dm-font-mono dm-text-primary tabular-nums">
                    {weight.toFixed(1)} lb
                  </div>
                  <div className="dm-text-xs dm-text-muted">Peso Permitido (FOR):</div>
                  <div className="dm-font-mono dm-text-muted tabular-nums">
                    {rules.strength.weight_allow} lb
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant={encumbranceBadgeVariant}>{encumbranceLabel}</Badge>
                  <div className="dm-text-[10px] dm-text-muted">
                    Rácio: {encumbrance.ratio.toFixed(2)}x
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Notas Secretas do GM */}
        <Card className="mt-6">
          <CardHeader title="Anotações Secretas do Mestre" icon="🕵️" />
          <div className="p-4">
            <Textarea
              value={data.gm_secret_notes ?? ''}
              onChange={(e) => setField(['gm_secret_notes'], e.target.value || null)}
              rows={4}
              placeholder="Anotações privadas que apenas o mestre pode ver..."
            />
          </div>
        </Card>

        {isDirty && (
          <div className="dm-bg-crimson/10 dm-border-crimson/20 mt-4 rounded-lg border p-3">
            <div className="dm-text-xs dm-accent-crimson dm-font-mono">
              • Alterações não salvas — persistindo automaticamente em 800ms...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
