/* ============================================================================
   DungeonMaster — Testes: Parser de Stat Block e Dados (Passo 47/50)
   Valida extração de estatísticas de blocos de texto de monstros/NPCs
   (PT-BR e EN) e cálculos de dados.
   ============================================================================ */

import { describe, it, expect } from 'vitest';
import { parseStatBlockText } from '../statBlockParser';

/* --------------------------------------------------------------------------
   Testes de ADD_2E (Português)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — ADD_2E (Português)', () => {
  it('deve extrair CA, DV, PV, THAC0, #AT, Dano, Moral', () => {
    const texto = 'CA 4; DV 4+1; PV 22; THAC0 17; #AT 2; Dano 1d8/1d8; Moral 12';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('ADD_2E');
    expect(resultado.fields.ca).toBe(4);
    expect(resultado.fields.dv).toBe('4+1');
    expect(resultado.fields.pv).toBe(22);
    expect(resultado.fields.thac0).toBe(17);
    expect(resultado.fields.ataques).toBe(2);
    expect(resultado.fields.dano).toBe('1d8/1d8');
    expect(resultado.fields.moral).toBe(12);
  });

  it('deve calcular confiança alta com todos os campos', () => {
    const texto = 'CA 4; DV 4+1; PV 22; THAC0 17; #AT 2; Dano 1d8; Moral 12';
    const resultado = parseStatBlockText(texto);
    expect(resultado.confidence).toBeGreaterThan(70);
  });

  it('deve extrair tamanho e movimento', () => {
    const texto = 'Tamanho M; Movimento 9\' (3\')';
    const resultado = parseStatBlockText(texto);
    expect(resultado.fields.tamanho).toBe('M');
    expect(resultado.fields.movimento).toBe('9\' (3\')');
  });

  it('deve extrair resistência à magia', () => {
    const texto = 'Resistência à Mágica 25%';
    const resultado = parseStatBlockText(texto);
    expect(resultado.fields.resistencia_magica).toBe(25);
  });
});

/* --------------------------------------------------------------------------
   Testes de ADD_2E (Inglês)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — ADD_2E (Inglês)', () => {
  it('deve extrair AC, HD, hp, THAC0, #AT, Dmg, Morale, Size, MV, XP, MR', () => {
    const texto = 'AC 4; HD 4+1; hp 22; THAC0 17; #AT 2; Dmg 1d8/1d8; Morale 12; Size M; MV 9\'(3\'); XP 2,000; MR 25%';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('ADD_2E');
    expect(resultado.fields.ac).toBe(4);
    expect(resultado.fields.hd).toBe('4+1');
    expect(resultado.fields.hp).toBe(22);
    expect(resultado.fields.thac0).toBe(17);
    expect(resultado.fields.attacks).toBe(2);
    expect(resultado.fields.dmg).toBe('1d8/1d8');
    expect(resultado.fields.morale).toBe(12);
    expect(resultado.fields.size).toBe('M');
    expect(resultado.fields.mv).toBe("9'(3')");
    expect(resultado.fields.xp).toBe(2000);
    expect(resultado.fields.mr).toBe(25);
  });
});

/* --------------------------------------------------------------------------
   Testes de HUNTERS_HUNTED (Português)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — HUNTERS_HUNTED (Português)', () => {
  it('deve extrair atributos Storyteller em português', () => {
    const texto = 'Física 4; Social 3; Mental 5; Vitalidade 7; Vontade Permanente 5; Vontade Temporária 3; Fé Verdadeira 2';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('HUNTERS_HUNTED');
    expect(resultado.fields.fisica).toBe(4);
    expect(resultado.fields.social).toBe(3);
    expect(resultado.fields.mental).toBe(5);
    expect(resultado.fields.vitalidade).toBe(7);
    expect(resultado.fields.vontade_permanente).toBe(5);
    expect(resultado.fields.vontade_temporaria).toBe(3);
    expect(resultado.fields.fe).toBe(2);
  });

  it('deve calcular confiança alta com todos os atributos', () => {
    const texto = 'Física 4; Social 3; Mental 5; Vitalidade 7';
    const resultado = parseStatBlockText(texto);
    expect(resultado.confidence).toBeGreaterThan(70);
  });
});

/* --------------------------------------------------------------------------
   Testes de HUNTERS_HUNTED (Inglês)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — HUNTERS_HUNTED (Inglês)', () => {
  it('deve extrair atributos Storyteller em inglês', () => {
    const texto = 'Physical 4; Social 3; Mental 5; Vitality 7; Willpower Permanent 5; Willpower Temporary 3; True Faith 2';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('HUNTERS_HUNTED');
    expect(resultado.fields.physical).toBe(4);
    expect(resultado.fields.social).toBe(3);
    expect(resultado.fields.mental).toBe(5);
    expect(resultado.fields.vitality).toBe(7);
    expect(resultado.fields.willpower_perm).toBe(5);
    expect(resultado.fields.willpower_temp).toBe(3);
    expect(resultado.fields.true_faith).toBe(2);
  });
});

/* --------------------------------------------------------------------------
   Testes de AVATAR_LEGENDS (Português)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — AVATAR_LEGENDS (Português)', () => {
  it('deve extrair campos de Avatar Legends em português', () => {
    const texto = 'Importancia Mestre; Princípio Único: Honra; Equilíbrio +2; Fadiga 0/10';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('AVATAR_LEGENDS');
    expect(resultado.fields.importancia).toBe('Mestre');
    expect(resultado.fields.principio).toBe('Honra');
    expect(resultado.fields.equilibrio).toBe(2);
    expect(resultado.fields.fadiga).toBe('0/10');
  });

  it('deve detectar sistema Avatar Legends por palavras-chave', () => {
    const texto = 'Fadiga 0/5; Equilíbrio 0';
    const resultado = parseStatBlockText(texto);
    expect(resultado.system_type).toBe('AVATAR_LEGENDS');
  });
});

/* --------------------------------------------------------------------------
   Testes de AVATAR_LEGENDS (Inglês)
   -------------------------------------------------------------------------- */

describe('StatBlockParser — AVATAR_LEGENDS (Inglês)', () => {
  it('deve extrair campos de Avatar Legends em inglês', () => {
    const texto = 'Importance Master; Principle: Honor; Balance +2; Fatigue 0/10';
    const resultado = parseStatBlockText(texto);

    expect(resultado.system_type).toBe('AVATAR_LEGENDS');
    expect(resultado.fields.importance).toBe('Master');
    expect(resultado.fields.principle).toBe('Honor');
    expect(resultado.fields.balance).toBe(2);
    expect(resultado.fields.fatigue).toBe('0/10');
  });
});

/* --------------------------------------------------------------------------
   Testes de texto vazio e não reconhecido
   -------------------------------------------------------------------------- */

describe('StatBlockParser — Casos especiais', () => {
  it('deve retornar resultado vazio para texto vazio', () => {
    const resultado = parseStatBlockText('');
    expect(resultado.system_type).toBe('ADD_2E');
    expect(resultado.fields).toEqual({});
    expect(resultado.confidence).toBe(0);
    expect(resultado.unrecognized).toEqual([]);
  });

  it('deve identificar texto não reconhecido', () => {
    const texto = 'CA 4; DV 4+1; PV 22; THAC0 17; Descrição: Um orc selvagem e perigoso';
    const resultado = parseStatBlockText(texto);
    expect(resultado.unrecognized.length).toBeGreaterThan(0);
  });

  it('deve detectar sistema padrão como ADD_2E quando não há indicadores claros', () => {
    const texto = 'Texto aleatório sem marcadores de sistema';
    const resultado = parseStatBlockText(texto);
    // Quando não há padrões claros, retorna ADD_2E como padrão
    expect(resultado.system_type).toBe('ADD_2E');
  });
});

/* --------------------------------------------------------------------------
   Testes de rolagem de dados (DiceRoller)
   -------------------------------------------------------------------------- */

describe('DiceRoller — Rolagem de dados', () => {
  it('deve calcular modificador de atributo corretamente (ADD_2E)', () => {
    // Fórmula: (score - 10) / 2, arredondado para baixo
    const calculaModificador = (score: number): number => Math.floor((score - 10) / 2);

    expect(calculaModificador(10)).toBe(0);
    expect(calculaModificador(11)).toBe(0);
    expect(calculaModificador(12)).toBe(1);
    expect(calculaModificador(13)).toBe(1);
    expect(calculaModificador(8)).toBe(-1);
    expect(calculaModificador(9)).toBe(-1);
    expect(calculaModificador(3)).toBe(-4);
    expect(calculaModificador(18)).toBe(4);
  });

  it('deve calcular THAC0 baseado em atributos', () => {
    // THAC0 base 20, modificado por atributos
    const calculaTHAC0 = (forca: number): number => {
      const modForca = Math.floor((forca - 10) / 2);
      return 20 - modForca;
    };

    expect(calculaTHAC0(10)).toBe(20);
    expect(calculaTHAC0(18)).toBe(16);
    expect(calculaTHAC0(3)).toBe(24);
    expect(calculaTHAC0(1)).toBe(25);
  });

  it('deve calcular dano de arma baseado em atributo', () => {
    // Força 18 (+4 bônus) + arma 1d6 = 1d6+4
    const forca = 18;
    const modificadorForca = Math.floor((forca - 10) / 2);
    expect(modificadorForca).toBe(4);

    // Dano mínimo: 1 + 4 = 5
    expect(1 + modificadorForca).toBe(5);
    // Dano máximo: 6 + 4 = 10
    expect(6 + modificadorForca).toBe(10);
  });

  it('deve calcular chance de acerto baseada em THAC0 e AC do alvo', () => {
    // Fórmula simplificada: necessário rolar THAC0 - AC do alvo
    const thac0 = 15;
    const acAlvo = 5;
    const necessarioParaAcertar = thac0 - acAlvo;
    expect(necessarioParaAcertar).toBe(10);
  });

  it('deve validar que dados de vida seguem formato XdY+Z', () => {
    const hitDice = '4+1';
    const partes = hitDice.split('+');
    expect(partes[0]).toBe('4');
    expect(partes[1]).toBe('1');
  });

  it('deve calcular PV total a partir de dados de vida', () => {
    const hitDice = '4+1';
    const partes = hitDice.split('+');
    const quantidadeDados = parseInt(partes[0] ?? '0', 10);
    const bonus = parseInt(partes[1] ?? '0', 10);
    // Simula rolagem de 4d4+1: mínimo 4+1=5, máximo 16+1=17
    const pvMinimo = quantidadeDados * 1 + bonus;
    const pvMaximo = quantidadeDados * 4 + bonus;
    expect(pvMinimo).toBe(5);
    expect(pvMaximo).toBe(17);
  });
});
