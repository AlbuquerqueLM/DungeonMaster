/* ============================================================================
   DungeonMaster — Rule System Barrel (Passo 06/50)
   ============================================================================ */

export type {
  IRuleSystemAdapter,
  SystemType,
  HealthResourceKind,
  MovementUnit,
  HealthResourceModel,
  MovementConfig,
  VisionMode,
  VisionRules,
  InitiativeResult,
  InitiativeOrder,
  SheetTemplate,
  SystemInfoDto,
  RuleSystemError,
} from './types';

export { Add2eAdapter } from './add2eAdapter';
export { HuntersHuntedAdapter } from './huntersHuntedAdapter';
export { AvatarLegendsAdapter } from './avatarLegendsAdapter';
export { ruleSystemRegistry } from './registry';
export { useActiveRuleSystem } from './useActiveRuleSystem';
