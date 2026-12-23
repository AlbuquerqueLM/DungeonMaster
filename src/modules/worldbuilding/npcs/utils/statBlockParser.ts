/* ============================================================================
   DungeonMaster — Parser de Stat Block em Texto Bruto (Passo 43/50)
   Parser heurístico via Regex estruturado para acelerar a preparação de
   aventuras. Permite colar texto de PDFs/livros de monstros e extrair
   automaticamente os campos reconhecidos.
   ============================================================================ */

import type { ParsedStatBlock } from '../types';

/* --------------------------------------------------------------------------
   Padrões de regex para ADD_2E (em português e inglês).
   -------------------------------------------------------------------------- */

const ADD2E_PT_PATTERNS: Record<string, RegExp> = {
  ca: /CA\s*(\d+)/i,
  dv: /DV\s*([\d+]+)/i,
  pv: /PV\s*(\d+)/i,
  thac0: /THAC0\s*(\d+)/i,
  ataques: /#AT\s*(\d+)/i,
  dano: /Dano\s*([\d+d/\-+]+)/i,
  moral: /Moral\s*(\d+)/i,
  tamanho: /Tamanho\s*([PMGEI])/i,
  movimento: /Mov(?:imento)?\s*([\d\s'"]+)/i,
  xp: /XP\s*(\d+)/i,
  resistencia_magica: /Resist[eê]ncia\s*(?:à\s*)?Magia\s*(\d+)%?/i,
};

const ADD2E_EN_PATTERNS: Record<string, RegExp> = {
  ac: /AC\s*(\d+)/i,
  hd: /HD\s*([\d+]+)/i,
  hp: /hp\s*(\d+)/i,
  thac0: /THAC0\s*(\d+)/i,
  attacks: /#AT\s*(\d+)/i,
  dmg: /Dmg\s*([\d+d/\-+]+)/i,
  morale: /Morale\s*(\d+)/i,
  size: /Size\s*([PMGEILS])\b/i,
  mv: /MV\s*([\d\s'"]+)/i,
  xp: /XP\s*(\d+)/i,
  mr: /MR\s*(\d+)%?/i,
};

/* --------------------------------------------------------------------------
   Padrões de regex para HUNTERS_HUNTED (em português e inglês).
   -------------------------------------------------------------------------- */

const HH_PT_PATTERNS: Record<string, RegExp> = {
  fisica: /F[ií]sica\s*(\d)/i,
  social: /Social\s*(\d)/i,
  mental: /Mental\s*(\d)/i,
  vitalidade: /Vitalidade\s*(\d)/i,
  vontade_permanente: /Vontade\s*Permanente\s*(\d)/i,
  vontade_temporaria: /Vontade\s*Tempor[áa]ria\s*(\d)/i,
  fe: /Fé\s*Verdadeira\s*(\d)/i,
};

const HH_EN_PATTERNS: Record<string, RegExp> = {
  physical: /Physical\s*(\d)/i,
  social: /Social\s*(\d)/i,
  mental: /Mental\s*(\d)/i,
  vitality: /Vitality\s*(\d)/i,
  willpower_perm: /Willpower\s*Permanent\s*(\d)/i,
  willpower_temp: /Willpower\s*Temporary\s*(\d)/i,
  true_faith: /True\s*Faith\s*(\d)/i,
};

/* --------------------------------------------------------------------------
   Padrões de regex para AVATAR_LEGENDS (em português e inglês).
   -------------------------------------------------------------------------- */

const AL_PT_PATTERNS: Record<string, RegExp> = {
  importancia: /Importancia\s*(Menor|Importante|Mestre)/i,
  principio: /Pr[ií]nc[ií]pio\s*(?:Único|Única)?\s*[:]\s*([^\n;]+)/i,
  equilibrio: /Equil[ií]brio\s*([-+]?\d)/i,
  fadiga: /Fadiga\s*(\d+)\s*\/\s*(\d+)/i,
};

const AL_EN_PATTERNS: Record<string, RegExp> = {
  importance: /Importance\s*(Minor|Major|Master)/i,
  principle: /Principle\s*[:]\s*([^\n;]+)/i,
  balance: /Balance\s*([-+]?\d)/i,
  fatigue: /Fatigue\s*(\d+)\s*\/\s*(\d+)/i,
};

/* --------------------------------------------------------------------------
   Parser principal.
   -------------------------------------------------------------------------- */

/**
 * Analisa um bloco de texto bruto (ex: copiado de um PDF de monstros) e
 * extrai os campos reconhecidos de stat block, retornando um preview
 * estruturado e o nível de confiança.
 *
 * Suporta ADD_2E, HUNTERS_HUNTED e AVATAR_LEGENDS em português e inglês.
 */
export function parseStatBlockText(rawText: string): ParsedStatBlock {
  const text = rawText.trim();
  if (!text) {
    return {
      system_type: 'ADD_2E',
      fields: {},
      confidence: 0,
      unrecognized: [],
    };
  }

  // Tenta detectar o sistema com base em palavras-chave (case-insensitive).
  const system = detectSystem(text);

  let fields: Record<string, string | number | boolean> = {};
  let confidence = 0;
  let unrecognized: string[] = [];

  switch (system) {
    case 'ADD_2E': {
      const pt = ADD2E_PT_PATTERNS;
      const en = ADD2E_EN_PATTERNS;
      fields = { ...extractFields(text, pt), ...extractFields(text, en) };
      confidence = calculateAdd2eConfidence(fields);
      unrecognized = findUnrecognized(text, [
        /CA|DV|PV|THAC0|#AT|Dano|Moral|Tamanho|Mov|XP|Resist/i,
        /AC|HD|hp|THAC0|#AT|Dmg|Morale|Size|MV|XP|MR/i,
      ]);
      break;
    }
    case 'HUNTERS_HUNTED': {
      const pt = HH_PT_PATTERNS;
      const en = HH_EN_PATTERNS;
      fields = { ...extractFields(text, pt), ...extractFields(text, en) };
      confidence = calculateHHConfidence(fields);
      unrecognized = findUnrecognized(text, [
        /F[ií]sica|Social|Mental|Vitalidade|Vontade|Fé/i,
        /Physical|Social|Mental|Vitality|Willpower|True\s*Faith/i,
      ]);
      break;
    }
    case 'AVATAR_LEGENDS': {
      const pt = AL_PT_PATTERNS;
      const en = AL_EN_PATTERNS;
      fields = { ...extractFields(text, pt), ...extractFields(text, en) };
      confidence = calculateALConfidence(fields);
      unrecognized = findUnrecognized(text, [
        /Importancia|Pr[ií]nc[ií]pio|Equil[ií]brio|Fadiga/i,
        /Importance|Principle|Balance|Fatigue/i,
      ]);
      break;
    }
  }

  // Para fadiga com dois grupos de captura, combina os valores.
  const fadigaVal = fields.fadiga;
  const fatigueVal = fields.fatigue;
  if (Array.isArray(fadigaVal)) {
    fields.fadiga = `${fadigaVal[0]}/${fadigaVal[1]}` as string;
  }
  if (Array.isArray(fatigueVal)) {
    fields.fatigue = `${fatigueVal[0]}/${fatigueVal[1]}` as string;
  }

  return { system_type: system, fields, confidence, unrecognized };
}

/* --------------------------------------------------------------------------
   Helpers internos.
   -------------------------------------------------------------------------- */

function detectSystem(text: string): 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS' {
  // Sinais fortes de Avatar Legends.
  if (/FADIGA|FATIGUE/i.test(text) && /EQUIL[ÍI]BRIO|BALANCE/i.test(text)) {
    return 'AVATAR_LEGENDS';
  }

  // Sinais fortes de Hunters Hunted (Storyteller).
  if (/F[ií]SICA|PHYSICAL/i.test(text) && /SOCIAL/i.test(text) && /MENTAL/i.test(text)) {
    return 'HUNTERS_HUNTED';
  }

  // Sinais fortes de ADD_2E.
  if (/CA|AC/i.test(text) && /DV|HD/i.test(text) && /THAC0/i.test(text)) {
    return 'ADD_2E';
  }

  // Padrão: ADD_2E (o sistema mais comum em stat blocks clássicos).
  return 'ADD_2E';
}

function extractFields(
  text: string,
  patterns: Record<string, RegExp>
): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const [key, re] of Object.entries(patterns)) {
    const match = text.match(re);
    if (match) {
      // Se houver múltiplos grupos de captura, retorna um array.
      const value = match.length > 2 ? match.slice(1) : match[1]?.trim();
      if (value !== undefined) {
        // Tenta converter para número quando aplicável.
        if (typeof value === 'string') {
          const num = Number(value);
          result[key] = !isNaN(num) && /^[\d+-]+$/.test(value) ? num : value;
        } else {
          result[key] = Array.isArray(value) ? value.join('/') : value;
        }
      }
    }
  }
  return result;
}

function findUnrecognized(text: string, recognizedPatterns: RegExp[]): string[] {
  const lines = text
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);
  const unrecognized: string[] = [];

  for (const line of lines) {
    const isRecognized = recognizedPatterns.some((re) => re.test(line));
    if (!isRecognized && line.length > 2) {
      unrecognized.push(line);
    }
  }

  return unrecognized.slice(0, 10); // Limita a 10 itens para preview.
}

function calculateAdd2eConfidence(fields: Record<string, string | number | boolean>): number {
  let score = 0;
  if (fields.ca !== undefined || fields.ac !== undefined) score += 25;
  if (fields.dv !== undefined || fields.hd !== undefined) score += 25;
  if (fields.pv !== undefined || fields.hp !== undefined) score += 20;
  if (fields.thac0 !== undefined) score += 20;
  if (fields.ataques !== undefined || fields.attacks !== undefined) score += 10;
  return Math.min(score, 100);
}

function calculateHHConfidence(fields: Record<string, string | number | boolean>): number {
  let score = 0;
  if (fields.fisica !== undefined || fields.physical !== undefined) score += 25;
  if (fields.social !== undefined) score += 25;
  if (fields.mental !== undefined) score += 25;
  if (fields.vitalidade !== undefined || fields.vitality !== undefined) score += 25;
  return Math.min(score, 100);
}

function calculateALConfidence(fields: Record<string, string | number | boolean>): number {
  let score = 0;
  if (fields.importancia !== undefined || fields.importance !== undefined) score += 30;
  if (fields.principio !== undefined || fields.principle !== undefined) score += 30;
  if (fields.equilibrio !== undefined || fields.balance !== undefined) score += 20;
  if (fields.fadiga !== undefined || fields.fatigue !== undefined) score += 20;
  return Math.min(score, 100);
}
