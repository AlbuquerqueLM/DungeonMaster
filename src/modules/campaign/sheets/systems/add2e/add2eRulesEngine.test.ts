/* ============================================================================
   DungeonMaster — Testes do Motor de Regras AD&D 2E (Passo 16/50)
   Casos extremos cobrindo Forca Excepcional, Constituição Guerreiro vs Mago,
   CA negativa e encumbrance.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import {
  calculateStrengthAdjustments,
  calculateDexterityAdjustments,
  calculateConstitutionAdjustments,
  calculateIntelligenceAdjustments,
  calculateWisdomAdjustments,
  calculateCharismaAdjustments,
  calculateAllAdjustments,
  calculateAC,
  calculateTHAC0,
  calculateEncumbrance,
  calculateInventoryWeight,
} from './add2eRulesEngine';
import type { Add2eAttributes, Add2eCombat } from './types';

const baseAttributes: Add2eAttributes = {
  strength: 10,
  exceptional_strength: null,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

describe('calculateStrengthAdjustments', () => {
  it('Forca 10 deve retornar ajustes neutros', () => {
    const r = calculateStrengthAdjustments({ ...baseAttributes, strength: 10 });
    expect(r).toEqual({
      hit_prob: 0,
      dmg_adj: 0,
      weight_allow: 150,
      max_press: 100,
      open_door: 1,
      bend_bars: 20,
    });
  });

  it('Forca 3 (minima) deve retornar penalidades maximas', () => {
    const r = calculateStrengthAdjustments({ ...baseAttributes, strength: 3 });
    expect(r.hit_prob).toBe(-3);
    expect(r.dmg_adj).toBe(-1);
    expect(r.weight_allow).toBe(50);
    expect(r.open_door).toBe(1);
    expect(r.bend_bars).toBe(1);
  });

  it('Forca 18/00 (maxima) deve retornar bonoes maximos', () => {
    const r = calculateStrengthAdjustments({
      ...baseAttributes,
      strength: 18,
      exceptional_strength: 100,
    });
    expect(r.hit_prob).toBe(3);
    expect(r.dmg_adj).toBe(3);
    expect(r.weight_allow).toBe(700);
    expect(r.max_press).toBe(1000);
    expect(r.open_door).toBe(6);
    expect(r.bend_bars).toBe(100);
  });

  it('Forca 18/51-75 deve usar faixa correta da tabela excepcional', () => {
    const r = calculateStrengthAdjustments({
      ...baseAttributes,
      strength: 18,
      exceptional_strength: 60,
    });
    expect(r.hit_prob).toBe(2);
    expect(r.dmg_adj).toBe(2);
    expect(r.weight_allow).toBe(550);
    expect(r.max_press).toBe(660);
    expect(r.bend_bars).toBe(97);
  });

  it('Forca 18/91-99 deve usar faixa correta da tabela excepcional', () => {
    const r = calculateStrengthAdjustments({
      ...baseAttributes,
      strength: 18,
      exceptional_strength: 95,
    });
    expect(r.hit_prob).toBe(3);
    expect(r.dmg_adj).toBe(3);
    expect(r.weight_allow).toBe(650);
    expect(r.max_press).toBe(880);
    expect(r.bend_bars).toBe(100);
  });

  it('Forca 18 sem excepcional deve usar linha padrao 18', () => {
    const r = calculateStrengthAdjustments({
      ...baseAttributes,
      strength: 18,
      exceptional_strength: null,
    });
    expect(r.hit_prob).toBe(2);
    expect(r.dmg_adj).toBe(1);
    expect(r.weight_allow).toBe(450);
    expect(r.max_press).toBe(440);
    expect(r.open_door).toBe(3);
    expect(r.bend_bars).toBe(90);
  });
});

describe('calculateDexterityAdjustments', () => {
  it('Destreza 10 deve retornar ajustes neutros', () => {
    const r = calculateDexterityAdjustments({ ...baseAttributes, dexterity: 10 });
    expect(r.reaction_adj).toBe(0);
    expect(r.missile_attack_adj).toBe(0);
    expect(r.defensive_adj).toBe(0);
  });

  it('Destreza 3 (minima) deve retornar penalidades', () => {
    const r = calculateDexterityAdjustments({ ...baseAttributes, dexterity: 3 });
    expect(r.reaction_adj).toBe(-4);
    expect(r.missile_attack_adj).toBe(-2);
    expect(r.defensive_adj).toBe(4);
  });

  it('Destreza 18 deve retornar bonoes', () => {
    const r = calculateDexterityAdjustments({ ...baseAttributes, dexterity: 18 });
    expect(r.reaction_adj).toBe(3);
    expect(r.missile_attack_adj).toBe(3);
    expect(r.defensive_adj).toBe(-4);
  });

  it('Destreza 25 (maxima) deve ser clampada ao teto da tabela', () => {
    const r = calculateDexterityAdjustments({ ...baseAttributes, dexterity: 25 });
    expect(r.reaction_adj).toBe(3);
    expect(r.missile_attack_adj).toBe(3);
    expect(r.defensive_adj).toBe(-4);
  });
});

describe('calculateConstitutionAdjustments', () => {
  it('Constituicao 10 deve retornar ajuste neutro de PV', () => {
    const r = calculateConstitutionAdjustments({ ...baseAttributes, constitution: 10 }, 'mago');
    expect(r.hp_per_hd).toBe(0);
    expect(r.system_shock).toBe(70);
    expect(r.resurrection_survival).toBe(65);
  });

  it('Guerreiro com CON 18 deve receber +3 de PV por HD', () => {
    const r = calculateConstitutionAdjustments(
      { ...baseAttributes, constitution: 18 },
      'guerreiro'
    );
    expect(r.hp_per_hd).toBe(3);
  });

  it('Nao-guerreiro com CON 18 deve ter PV limitado a +2', () => {
    const r = calculateConstitutionAdjustments({ ...baseAttributes, constitution: 18 }, 'mago');
    expect(r.hp_per_hd).toBe(2);
  });

  it('Nao-guerreiro com CON 17 deve ter PV limitado a +2', () => {
    const r = calculateConstitutionAdjustments({ ...baseAttributes, constitution: 17 }, 'mago');
    expect(r.hp_per_hd).toBe(2);
  });

  it('Guerreiro com CON 16 deve receber +2 de PV por HD', () => {
    const r = calculateConstitutionAdjustments(
      { ...baseAttributes, constitution: 16 },
      'guerreiro'
    );
    expect(r.hp_per_hd).toBe(2);
  });

  it('Constituicao 3 deve retornar -2 de PV por HD', () => {
    const r = calculateConstitutionAdjustments({ ...baseAttributes, constitution: 3 }, 'guerreiro');
    expect(r.hp_per_hd).toBe(-2);
  });
});

describe('calculateIntelligenceAdjustments', () => {
  it('Inteligencia 10 deve retornar 1 idioma adicional e sem magias', () => {
    const r = calculateIntelligenceAdjustments({ ...baseAttributes, intelligence: 10 });
    expect(r.additional_languages).toBe(1);
    expect(r.max_spell_level).toBe(0);
    expect(r.learn_spell_chance).toBe(35);
  });

  it('Inteligencia 16 deve permitir magias de 9o circulo', () => {
    const r = calculateIntelligenceAdjustments({ ...baseAttributes, intelligence: 16 });
    expect(r.max_spell_level).toBe(9);
    expect(r.learn_spell_chance).toBe(65);
    expect(r.max_spells_per_level).toBe(4);
  });

  it('Inteligencia 18 deve conceder 4 idiomas adicionais', () => {
    const r = calculateIntelligenceAdjustments({ ...baseAttributes, intelligence: 18 });
    expect(r.additional_languages).toBe(4);
    expect(r.max_spells_per_level).toBe(6);
  });

  it('Inteligencia 21 deve imunidade a ilusoes falsa (apenas 19+)', () => {
    const r = calculateIntelligenceAdjustments({ ...baseAttributes, intelligence: 21 });
    expect(r.illusion_immunity).toBe(false);
  });
});

describe('calculateWisdomAdjustments', () => {
  it('Sabedoria 10 deve retornar ajuste neutro de defesa magica', () => {
    const r = calculateWisdomAdjustments({ ...baseAttributes, wisdom: 10 });
    expect(r.magical_defense_adj).toBe(0);
    expect(r.spell_failure_chance).toBe(0);
  });

  it('Sabedoria 18 deve conceder 4 magias divinas bonus no 1o circulo', () => {
    const r = calculateWisdomAdjustments({ ...baseAttributes, wisdom: 18 });
    expect(r.magical_defense_adj).toBe(3);
    expect(r.bonus_spells[0]).toBe(4);
  });

  it('Sabedoria 19 deve conceder imunidade a magias mentais', () => {
    const r = calculateWisdomAdjustments({ ...baseAttributes, wisdom: 19 });
    expect(r.mental_spell_immunity).toBe(true);
  });

  it('Sabedoria 3 deve retornar -3 de defesa magica e 30% falha', () => {
    const r = calculateWisdomAdjustments({ ...baseAttributes, wisdom: 3 });
    expect(r.magical_defense_adj).toBe(-3);
    expect(r.spell_failure_chance).toBe(30);
  });
});

describe('calculateCharismaAdjustments', () => {
  it('Carisma 10 deve retornar 2 seguidores, lealdade 60, reacao 0', () => {
    const r = calculateCharismaAdjustments({ ...baseAttributes, charisma: 10 });
    expect(r.max_henchmen).toBe(2);
    expect(r.loyalty_base).toBe(60);
    expect(r.reaction_adj).toBe(0);
  });

  it('Carisma 18 deve retornar 7 seguidores, lealdade 100, reacao +3', () => {
    const r = calculateCharismaAdjustments({ ...baseAttributes, charisma: 18 });
    expect(r.max_henchmen).toBe(7);
    expect(r.loyalty_base).toBe(100);
    expect(r.reaction_adj).toBe(3);
  });

  it('Carisma 3 deve retornar 1 seguidor, lealdade 25, reacao -4', () => {
    const r = calculateCharismaAdjustments({ ...baseAttributes, charisma: 3 });
    expect(r.max_henchmen).toBe(1);
    expect(r.loyalty_base).toBe(25);
    expect(r.reaction_adj).toBe(-4);
  });
});

describe('calculateAllAdjustments', () => {
  it('deve calcular todos os ajustes de uma vez', () => {
    const attrs: Add2eAttributes = {
      strength: 18,
      exceptional_strength: 50,
      dexterity: 16,
      constitution: 16,
      intelligence: 14,
      wisdom: 14,
      charisma: 14,
    };
    const r = calculateAllAdjustments(attrs, 'guerreiro');
    expect(r.strength.hit_prob).toBe(2);
    expect(r.strength.dmg_adj).toBe(1);
    expect(r.dexterity.reaction_adj).toBe(2);
    expect(r.dexterity.defensive_adj).toBe(-3);
    expect(r.constitution.hp_per_hd).toBe(2); // guerreiro CON 16
    expect(r.intelligence.max_spell_level).toBe(7);
    expect(r.wisdom.magical_defense_adj).toBe(1);
    expect(r.charisma.max_henchmen).toBe(3);
  });
});

describe('calculateAC', () => {
  it('CA descendente deve calcular corretamente com destreza negativa', () => {
    const combat: Add2eCombat = {
      hp_current: 20,
      hp_max: 20,
      hp_temp: 0,
      ac_base: 10,
      ac_armor_bonus: 4, // armadura de malha
      ac_shield_bonus: 1, // escudo pequeno
      ac_dex_adj: 0,
      ac_magic_bonus: 0,
      ac_final: 0,
      ac_without_shield: 0,
      ac_surprise: 0,
      ac_touch: 0,
      thac0_base: 20,
      thac0_mod: 0,
      thac0_effective: 0,
    };
    const dexAdj = -1; // destreza 6
    const r = calculateAC(combat, dexAdj);
    // CA = 10 + 4 + 1 + (-1) + 0 = 14
    expect(r.ac_final).toBe(14);
    expect(r.ac_dex_adj).toBe(-1);
    expect(r.ac_without_shield).toBe(13); // 10 + 4 + 0 + (-1) + 0
    expect(r.ac_surprise).toBe(15); // 10 + 4 + 1 + 0 (sem destreza)
    expect(r.ac_touch).toBe(9); // 10 + (-1) + 0
  });

  it('CA negativa possivel com alta destreza e armadura magica', () => {
    const combat: Add2eCombat = {
      hp_current: 30,
      hp_max: 30,
      hp_temp: 0,
      ac_base: 10,
      ac_armor_bonus: -5, // armadura magica +5 (CA descendente)
      ac_shield_bonus: -2,
      ac_dex_adj: 0,
      ac_magic_bonus: -3,
      ac_final: 0,
      ac_without_shield: 0,
      ac_surprise: 0,
      ac_touch: 0,
      thac0_base: 15,
      thac0_mod: 0,
      thac0_effective: 0,
    };
    const r = calculateAC(combat, -4); // destreza 18
    // CA = 10 + (-5) + (-2) + (-4) + (-3) = -4
    expect(r.ac_final).toBe(-4);
    expect(r.ac_touch).toBe(3); // 10 + (-4) + (-3) = 3
  });
});

describe('calculateTHAC0', () => {
  it('THAC0 base 20 com modificador -2 deve resultar 18', () => {
    const combat: Add2eCombat = {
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
      thac0_mod: -2,
      thac0_effective: 0,
    };
    const r = calculateTHAC0(combat);
    expect(r.thac0_effective).toBe(18);
  });
});

describe('calculateEncumbrance', () => {
  it('peso abaixo do weight_allow deve ser Sem Carga', () => {
    const r = calculateEncumbrance(100, 150); // FOR 10 -> weight_allow 150
    expect(r.state).toBe('unencumbered');
    expect(r.ratio).toBeCloseTo(0.667, 2);
  });

  it('peso entre 1x e 1.5x deve ser Carga Leve', () => {
    const r = calculateEncumbrance(180, 150);
    expect(r.state).toBe('light');
    expect(r.ratio).toBe(1.2);
  });

  it('peso entre 1.5x e 2x deve ser Carga Moderada', () => {
    const r = calculateEncumbrance(250, 150);
    expect(r.state).toBe('moderate');
    expect(r.ratio).toBeCloseTo(1.667, 2);
  });

  it('peso entre 2x e 3x deve ser Carga Pesada', () => {
    const r = calculateEncumbrance(350, 150);
    expect(r.state).toBe('heavy');
    expect(r.ratio).toBeCloseTo(2.333, 2);
  });

  it('peso acima de 3x deve ser Carga Severa', () => {
    const r = calculateEncumbrance(500, 150);
    expect(r.state).toBe('severe');
    expect(r.ratio).toBeCloseTo(3.333, 2);
  });
});

describe('calculateInventoryWeight', () => {
  it('deve converter moedas para libras (10 moedas = 1 lb)', () => {
    const weight = calculateInventoryWeight(
      { pp: 10, gp: 10, ep: 10, sp: 10, cp: 10 }, // 50 moedas = 5 lb
      [{ weight: 5, quantity: 2 }] // 10 lb
    );
    expect(weight).toBe(15);
  });
});
