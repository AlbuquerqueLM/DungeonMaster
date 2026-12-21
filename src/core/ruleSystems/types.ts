/* ============================================================================
   DungeonMaster — Rule System Types (Passo 06/50)
   Interface polimórfica e tipos para sistemas de RPG no frontend.
   Espelha exatamente o contrato do backend Rust (RuleSystemStrategy).
   ============================================================================ */

export type SystemType = 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS';

export type HealthResourceKind = 'NUMERIC_POOL' | 'WOUND_TRACK' | 'FATIGUE_CONDITIONS';

export type MovementUnit = 'FEET' | 'METERS';
export interface HealthResourceModel {
  kind: HealthResourceKind;
  fields: Record<string, unknown>;
  bar_label: string;
  bar_color: string;
}

export interface MovementConfig {
  unit: MovementUnit;
  base_distance: number;
  difficult_terrain_multiplier: number;
}

export interface VisionMode {
  id: string;
  label: string;
  range_feet?: number;
  range_meters?: number;
}

export interface VisionRules {
  modes: VisionMode[];
  default_mode: string;
}

export interface InitiativeResult {
  combatant_id: string;
  combatant_name: string;
  initiative_value: number;
  breakdown: string;
}

export interface InitiativeOrder {
  system_type: SystemType;
  ordered: InitiativeResult[];
}

export interface SheetTemplate {
  system_type: SystemType;
  template: Record<string, unknown>;
}

export interface SystemInfoDto {
  system_type: SystemType;
  label: string;
  health_color: string;
  icon: string;
  movement_unit: string;
  base_distance: number;
  vision_modes: string[];
}

export interface RuleSystemError {
  code: string;
  message: string;
}

/**
 * Interface do adaptador de sistema de RPG (espelha RuleSystemStrategy do Rust).
 * Todas as implementações devem seguir este contrato sem acoplamento condicional.
 */
export interface IRuleSystemAdapter {
  system_type(): SystemType;
  label(): string;
  getDefaultSheetTemplate(): SheetTemplate;
  getHealthResourceModel(): HealthResourceModel;
  getMovementConfig(): MovementConfig;
  getVisionRules(): VisionRules;
  calculateInitiativeOrder(combatants: Record<string, unknown>[]): Promise<InitiativeOrder>;
  validateSheetPayload(json: Record<string, unknown>): Promise<void>;
}
