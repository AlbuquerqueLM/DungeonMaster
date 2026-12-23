/* ============================================================================
   DungeonMaster — Testes: Regras dos 3 Sistemas de RPG (Passo 47/50)
   Valida as regras de ADD_2E, HUNTERS_HUNTED e AVATAR_LEGENDS através
   dos adaptadores de sistema, garantindo consistência e correção das
   mecânicas de cada sistema.
   ============================================================================ */

import { describe, it, expect, beforeEach } from 'vitest';
import { Add2eAdapter, HuntersHuntedAdapter, AvatarLegendsAdapter } from '@core/ruleSystems';

/* --------------------------------------------------------------------------
   AD&D 2E
   -------------------------------------------------------------------------- */

describe('ADD_2E — Regras de D&D 2ª Edição', () => {
  let adapter: import('@core/ruleSystems').Add2eAdapter;

  beforeEach(() => {
    adapter = new Add2eAdapter();
  });

  it('deve retornar system_type correto', () => {
    expect(adapter.system_type()).toBe('ADD_2E');
  });

  it('deve retornar label correto', () => {
    expect(adapter.label()).toBe('Advanced Dungeons & Dragons 2E');
  });

  it('deve criar template padrão com atributos iniciais 10', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const attrs = tpl.template.attributes as Record<string, number>;
    expect(attrs.strength).toBe(10);
    expect(attrs.dexterity).toBe(10);
    expect(attrs.constitution).toBe(10);
    expect(attrs.intelligence).toBe(10);
    expect(attrs.wisdom).toBe(10);
    expect(attrs.charisma).toBe(10);
  });

  it('deve calcular THAC0 base 20 para personagem nível 1', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const combat = tpl.template.combat as Record<string, number>;
    expect(combat.thac0).toBe(20);
  });

  it('deve retornar SAVING_THROWS com 5 categorias', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const saves = tpl.template.saving_throws as Record<string, number>;
    expect(saves.paralyzation_poison_death).toBe(10);
    expect(saves.rod_staff_wand).toBe(11);
    expect(saves.petrification_polymorph).toBe(12);
    expect(saves.dragon_breath).toBe(13);
    expect(saves.spell_magic).toBe(14);
  });

  it('deve validar payload com atributos válidos', async () => {
    const validPayload = {
      attributes: {
        strength: 18,
        dexterity: 14,
        constitution: 12,
        intelligence: 10,
        wisdom: 13,
        charisma: 8,
      },
      combat: {
        hp_current: 24,
        hp_max: 24,
        thac0: 18,
      },
    };
    await expect(adapter.validateSheetPayload(validPayload)).resolves.toBeUndefined();
  });

  it('deve rejeitar payload com atributo ausente', async () => {
    const invalidPayload = {
      attributes: {
        strength: 18,
        dexterity: 14,
        constitution: 12,
        intelligence: 10,
        // wisdom ausente
        charisma: 8,
      },
      combat: {
        hp_current: 24,
        hp_max: 24,
        thac0: 18,
      },
    };
    await expect(adapter.validateSheetPayload(invalidPayload)).rejects.toThrow(
      "atributo obrigatório 'wisdom' ausente"
    );
  });

  it('deve rejeitar payload com atributo fora do range 3-25', async () => {
    const invalidPayload = {
      attributes: {
        strength: 30, // fora do range 3-25
        dexterity: 14,
        constitution: 12,
        intelligence: 10,
        wisdom: 13,
        charisma: 8,
      },
      combat: {
        hp_current: 24,
        hp_max: 24,
        thac0: 18,
      },
    };
    await expect(adapter.validateSheetPayload(invalidPayload)).rejects.toThrow(/fora do intervalo/);
  });
});

/* --------------------------------------------------------------------------
   HUNTERS_HUNTED
   -------------------------------------------------------------------------- */

describe('Hunters Hunted — Caçadores Caçados (Vampiro V1–V3)', () => {
  let adapter: import('@core/ruleSystems').HuntersHuntedAdapter;

  beforeEach(() => {
    adapter = new HuntersHuntedAdapter();
  });

  it('deve retornar system_type correto', () => {
    expect(adapter.system_type()).toBe('HUNTERS_HUNTED');
  });

  it('deve retornar label correto', () => {
    expect(adapter.label()).toBe('Caçadores Caçados (Vampiro: A Máscara V1–V3)');
  });

  it('deve criar template com atributos 1–5', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const attrs = tpl.template.attributes as Record<string, Record<string, number>>;
    expect(attrs.physical!.strength).toBe(1);
    expect(attrs.physical!.dexterity).toBe(1);
    expect(attrs.physical!.stamina).toBe(1);
    expect(attrs.social!.charisma).toBe(1);
    expect(attrs.social!.manipulation).toBe(1);
    expect(attrs.social!.appearance).toBe(1);
    expect(attrs.mental!.perception).toBe(1);
    expect(attrs.mental!.intelligence).toBe(1);
    expect(attrs.mental!.wits).toBe(1);
  });

  it('deve criar 7 níveis de vitalidade', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const health = tpl.template.health as Record<string, unknown>;
    const woundTrack = health.wound_track as Array<{ level: string; penalty: number | null }>;
    expect(woundTrack).toHaveLength(7);
    expect(woundTrack[0]!.level).toBe('bruised');
    expect(woundTrack[6]!.level).toBe('incapacitated');
  });

  it('deve ter Humanidade inicial 7', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    expect(tpl.template.humanity).toBe(7);
  });

  it('deve ter Willpower permanente e temporária 1', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const willpower = tpl.template.willpower as Record<string, number>;
    expect(willpower.permanent).toBe(1);
    expect(willpower.temporary).toBe(1);
  });

  it('deve validar payload com atributos válidos', async () => {
    const validPayload = {
      attributes: {
        physical: { strength: 3, dexterity: 2, stamina: 4 },
        social: { charisma: 2, manipulation: 3, appearance: 1 },
        mental: { perception: 3, intelligence: 2, wits: 4 },
      },
      health: {
        wound_track: [
          { level: 'bruised', damage_type: 'bashing' },
          { level: 'hurt', damage_type: null },
          { level: 'wounded', damage_type: null },
          { level: 'gravely_wounded', damage_type: null },
          { level: 'maimed', damage_type: null },
          { level: 'crippled', damage_type: null },
          { level: 'incapacitated', damage_type: null },
        ],
      },
    };
    await expect(adapter.validateSheetPayload(validPayload)).resolves.toBeUndefined();
  });

  it('deve rejeitar payload com atributo fora do range 1–5', async () => {
    const invalidPayload = {
      attributes: {
        physical: { strength: 0, dexterity: 2, stamina: 4 }, // strength 0 é inválido
        social: { charisma: 2, manipulation: 3, appearance: 1 },
        mental: { perception: 3, intelligence: 2, wits: 4 },
      },
      health: {
        wound_track: [
          { level: 'bruised', damage_type: null },
          { level: 'hurt', damage_type: null },
          { level: 'wounded', damage_type: null },
          { level: 'gravely_wounded', damage_type: null },
          { level: 'maimed', damage_type: null },
          { level: 'crippled', damage_type: null },
          { level: 'incapacitated', damage_type: null },
        ],
      },
    };
    await expect(adapter.validateSheetPayload(invalidPayload)).rejects.toThrow(/fora do intervalo/);
  });
});

/* --------------------------------------------------------------------------
   AVATAR_LEGENDS
   -------------------------------------------------------------------------- */

describe('Avatar Legends — The Roleplaying Game', () => {
  let adapter: import('@core/ruleSystems').AvatarLegendsAdapter;

  beforeEach(() => {
    adapter = new AvatarLegendsAdapter();
  });

  it('deve retornar system_type correto', () => {
    expect(adapter.system_type()).toBe('AVATAR_LEGENDS');
  });

  it('deve retornar label correto', () => {
    expect(adapter.label()).toBe('Avatar Legends: The Roleplaying Game');
  });

  it('deve criar atributos fundamentais em 0', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const attrs = tpl.template.attributes as Record<string, number>;
    expect(attrs.creativity).toBe(0);
    expect(attrs.focus).toBe(0);
    expect(attrs.harmony).toBe(0);
    expect(attrs.passion).toBe(0);
  });

  it('deve validar atributos entre -2 e +3', async () => {
    const validPayload = {
      attributes: {
        creativity: 3,
        focus: -2,
        harmony: 0,
        passion: 1,
      },
    };
    await expect(adapter.validateSheetPayload(validPayload)).resolves.toBeUndefined();
  });

  it('deve rejeitar atributo abaixo de -2', async () => {
    const invalidPayload = {
      attributes: {
        creativity: -3, // abaixo de -2
        focus: 0,
        harmony: 0,
        passion: 0,
      },
    };
    await expect(adapter.validateSheetPayload(invalidPayload)).rejects.toThrow(/entre -2 e \+3/);
  });

  it('deve rejeitar atributo acima de +3', async () => {
    const invalidPayload = {
      attributes: {
        creativity: 4, // acima de +3
        focus: 0,
        harmony: 0,
        passion: 0,
      },
    };
    await expect(adapter.validateSheetPayload(invalidPayload)).rejects.toThrow(/entre -2 e \+3/);
  });

  it('deve ter fadiga inicial 0', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const fatigue = tpl.template.fatigue as number;
    expect(fatigue).toBe(0);
  });

  it('deve ter equilíbrio inicial 0', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const balance = tpl.template.balance_track as number;
    expect(balance).toBe(0);
  });

  it('deve ter todas as 5 condições emocionais iniciais false', () => {
    const tpl = adapter.getDefaultSheetTemplate();
    const conditions = tpl.template.conditions as Record<string, boolean>;
    expect(conditions.afraid).toBe(false);
    expect(conditions.angry).toBe(false);
    expect(conditions.guilty).toBe(false);
    expect(conditions.insecure).toBe(false);
    expect(conditions.spooked).toBe(false);
  });
});
