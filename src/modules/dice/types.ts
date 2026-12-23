/* ============================================================================
   DungeonMaster — Tipos de Dados de Rolagem (Passo 40/50)
   Contratos TypeScript espelhando o backend Rust para o motor de rolagem
   de dados com avaliação polimórfica por sistema de RPG.
   ============================================================================ */

/* --------------------------------------------------------------------------
   Resultado de um dado individual.
   -------------------------------------------------------------------------- */

export interface DieRollResultDto {
  die_size: number;
  rolled_value: number;
  is_critical: boolean;
  is_fumble: boolean;
  is_exploded: boolean;
  kept: boolean;
  dropped: boolean;
}

/* --------------------------------------------------------------------------
   Resultado completo de uma rolagem de dados.
   -------------------------------------------------------------------------- */

export interface DiceRollResultDto {
  expression: string;
  total: number;
  rolls: DieRollResultDto[];
  modifier_sum: number;
  is_critical_success: boolean;
  is_critical_failure: boolean;
  kept_count: number;
  dropped_count: number;
}

/* --------------------------------------------------------------------------
   Resultado classificado para HUNTERS_HUNTED.
   -------------------------------------------------------------------------- */

export type HuntersHuntedResultDto = 'Botch' | 'Failure' | { type: 'Success'; value: number };

/* --------------------------------------------------------------------------
   Resultado classificado para AVATAR_LEGENDS.
   -------------------------------------------------------------------------- */

export type AvatarLegendsResultDto = 'StrongHit' | 'WeakHit' | 'Miss';

/* --------------------------------------------------------------------------
   Resultado da avaliação de um sistema de RPG específico.
   -------------------------------------------------------------------------- */

export interface RuleSystemRollResultDto {
  dice_roll: DiceRollResultDto;
  system_type: string;
  evaluation: DiceEvaluationResultDto;
}

/* --------------------------------------------------------------------------
   Resultado da avaliação de um sistema de RPG.
   -------------------------------------------------------------------------- */

export interface DiceEvaluationResultDto {
  type: 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS';
  // ADD_2E
  target_value?: number;
  roll_value?: number;
  success?: boolean;
  ac_hit?: number;
  // HUNTERS_HUNTED
  pool_size?: number;
  difficulty?: number;
  is_specialized?: boolean;
  successes?: number;
  botch?: boolean;
  hunters_hunted_result?: HuntersHuntedResultDto;
  // AVATAR_LEGENDS
  stat_modifier?: number;
  avatar_legends_result?: AvatarLegendsResultDto;
}

/* --------------------------------------------------------------------------
   Comando de entrada: rolar dados.
   -------------------------------------------------------------------------- */

export interface RollDiceCommandDto {
  expression: string;
  system_type: string;
  difficulty: number | undefined;
  is_specialized: boolean | undefined;
  broadcast_to_live: boolean;
  battle_id: string | undefined;
  combatant_id: string | undefined;
  roller_name: string;
}

/* --------------------------------------------------------------------------
   Resposta: resultado da rolagem de dados.
   -------------------------------------------------------------------------- */

export interface RollDiceResponseDto {
  success: boolean;
  roll_result: DiceRollResultDto;
  rule_system_result: RuleSystemRollResultDto | null;
  message: string;
}

/* --------------------------------------------------------------------------
   Comando: obter histórico de rolagens.
   -------------------------------------------------------------------------- */

export interface GetDiceHistoryCommandDto {
  limit: number | undefined;
}

/* --------------------------------------------------------------------------
   Resposta: histórico de rolagens.
   -------------------------------------------------------------------------- */

export interface GetDiceHistoryResponseDto {
  rolls: DiceRollHistoryEntryDto[];
}

/* --------------------------------------------------------------------------
   Entrada de histórico de rolagem.
   -------------------------------------------------------------------------- */

export interface DiceRollHistoryEntryDto {
  roller_name: string;
  expression: string;
  total: number;
  timestamp: string;
  rule_system_result: RuleSystemRollResultDto | null | undefined;
}
