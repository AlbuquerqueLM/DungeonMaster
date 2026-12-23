/* ============================================================================
   DungeonMaster — Testes: Parser de Stat Block em Texto Bruto (Passo 43/50)
   Valida a extração de blocos de texto em português e inglês para ADD_2E,
   HUNTERS_HUNTED e AVATAR_LEGENDS.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import { parseStatBlockText } from './statBlockParser';

describe('StatBlockTextParser — Detecção de Sistema', () => {
  it('detecta ADD_2E a partir de CA/DV/THAC0', () => {
    const result = parseStatBlockText('CA 4; DV 4+1; PV 22; THAC0 17');
    expect(result.system_type).toBe('ADD_2E');
  });

  it('detecta ADD_2E a partir de AC/HD/THAC0 (inglês)', () => {
    const result = parseStatBlockText('AC 4; HD 4+1; hp 22; THAC0 17');
    expect(result.system_type).toBe('ADD_2E');
  });

  it('detecta HUNTERS_HUNTED a partir de Física/Social/Mental', () => {
    const result = parseStatBlockText('Física 4; Social 3; Mental 2');
    expect(result.system_type).toBe('HUNTERS_HUNTED');
  });

  it('detecta HUNTERS_HUNTED a partir de Physical/Social/Mental (inglês)', () => {
    const result = parseStatBlockText('Physical 4; Social 3; Mental 2');
    expect(result.system_type).toBe('HUNTERS_HUNTED');
  });

  it('detecta AVATAR_LEGENDS a partir de Fadiga/Equilíbrio', () => {
    const result = parseStatBlockText('Fadiga 0/5; Equilíbrio 0');
    expect(result.system_type).toBe('AVATAR_LEGENDS');
  });

  it('detecta AVATAR_LEGENDS a partir de Fatigue/Balance (inglês)', () => {
    const result = parseStatBlockText('Fatigue 0/5; Balance 0');
    expect(result.system_type).toBe('AVATAR_LEGENDS');
  });
});

describe('StatBlockTextParser — ADD_2E (Português)', () => {
  it('extrai campos básicos de stat block em português', () => {
    const text = 'CA 4; DV 4+1; PV 22; THAC0 17; #AT 2; Dano 1d8/1d8; Moral 12';
    const result = parseStatBlockText(text);

    expect(result.fields.ca).toBe(4);
    expect(result.fields.dv).toBe('4+1');
    expect(result.fields.pv).toBe(22);
    expect(result.fields.thac0).toBe(17);
    expect(result.fields.ataques).toBe(2);
    expect(result.fields.dano).toBe('1d8/1d8');
    expect(result.fields.moral).toBe(12);
  });

  it('calcula confiança alta quando todos os campos estão presentes', () => {
    const text = 'CA 4; DV 4+1; PV 22; THAC0 17; #AT 2; Dano 1d8; Moral 12';
    const result = parseStatBlockText(text);
    expect(result.confidence).toBeGreaterThan(70);
  });

  it('retorna confiança zero para texto vazio', () => {
    const result = parseStatBlockText('');
    expect(result.confidence).toBe(0);
    expect(result.fields).toEqual({});
  });
});

describe('StatBlockTextParser — ADD_2E (Inglês)', () => {
  it('extrai campos básicos de stat block em inglês', () => {
    const text = 'AC 4; HD 4+1; hp 22; THAC0 17; #AT 2; Dmg 1d8/1d8; Morale 12';
    const result = parseStatBlockText(text);

    expect(result.fields.ac).toBe(4);
    expect(result.fields.hd).toBe('4+1');
    expect(result.fields.hp).toBe(22);
    expect(result.fields.thac0).toBe(17);
    expect(result.fields.attacks).toBe(2);
    expect(result.fields.dmg).toBe('1d8/1d8');
    expect(result.fields.morale).toBe(12);
  });
});

describe('StatBlockTextParser — HUNTERS_HUNTED (Português)', () => {
  it('extrai atributos Storyteller em português', () => {
    const text =
      'Física 4; Social 3; Mental 5; Vitalidade 7; Vontade Permanente 5; Vontade Temporária 3; Fé Verdadeira 2';
    const result = parseStatBlockText(text);

    expect(result.fields.fisica).toBe(4);
    expect(result.fields.social).toBe(3);
    expect(result.fields.mental).toBe(5);
    expect(result.fields.vitalidade).toBe(7);
    expect(result.fields.vontade_permanente).toBe(5);
    expect(result.fields.vontade_temporaria).toBe(3);
    expect(result.fields.fe).toBe(2);
  });
});

describe('StatBlockTextParser — HUNTERS_HUNTED (Inglês)', () => {
  it('extrai atributos Storyteller em inglês', () => {
    const text =
      'Physical 4; Social 3; Mental 5; Vitality 7; Willpower Permanent 5; Willpower Temporary 3; True Faith 2';
    const result = parseStatBlockText(text);

    expect(result.fields.physical).toBe(4);
    expect(result.fields.social).toBe(3);
    expect(result.fields.mental).toBe(5);
    expect(result.fields.vitality).toBe(7);
    expect(result.fields.willpower_perm).toBe(5);
    expect(result.fields.willpower_temp).toBe(3);
    expect(result.fields.true_faith).toBe(2);
  });
});

describe('StatBlockTextParser — AVATAR_LEGENDS (Português)', () => {
  it('extrai campos de Avatar Legends em português', () => {
    const text = 'Importancia Mestre; Princípio Único: Honra; Equilíbrio +2; Fadiga 0/10';
    const result = parseStatBlockText(text);

    expect(result.fields.importancia).toBe('Mestre');
    expect(result.fields.principio).toBe('Honra');
    expect(result.fields.equilibrio).toBe(2);
    expect(result.fields.fadiga).toBe('0/10');
  });
});

describe('StatBlockTextParser — AVATAR_LEGENDS (Inglês)', () => {
  it('extrai campos de Avatar Legends em inglês', () => {
    const text = 'Importance Master; Principle: Honor; Balance +2; Fatigue 0/10';
    const result = parseStatBlockText(text);

    expect(result.fields.importance).toBe('Master');
    expect(result.fields.principle).toBe('Honor');
    expect(result.fields.balance).toBe(2);
    expect(result.fields.fatigue).toBe('0/10');
  });
});

describe('StatBlockTextParser — Não Reconhecidos', () => {
  it('identifica linhas não reconhecidas', () => {
    const text = 'CA 4; DV 4+1; PV 22; THAC0 17; Descrição: Um orc selvagem e perigoso';
    const result = parseStatBlockText(text);
    expect(result.unrecognized.length).toBeGreaterThan(0);
  });
});
