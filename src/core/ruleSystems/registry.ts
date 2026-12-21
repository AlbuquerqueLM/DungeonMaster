/* ============================================================================
   DungeonMaster — Rule System Registry (Passo 06/50)
   Registro frontend dos adaptadores de sistemas de RPG.
   Espelha o backend Rust (RuleSystemRegistry).
   ============================================================================ */

import type { IRuleSystemAdapter, SystemType, SystemInfoDto } from './types';
import { Add2eAdapter } from './add2eAdapter';
import { HuntersHuntedAdapter } from './huntersHuntedAdapter';
import { AvatarLegendsAdapter } from './avatarLegendsAdapter';

class RuleSystemRegistry {
  private strategies: Map<SystemType, IRuleSystemAdapter>;

  constructor() {
    this.strategies = new Map();
    this.strategies.set('ADD_2E', new Add2eAdapter());
    this.strategies.set('HUNTERS_HUNTED', new HuntersHuntedAdapter());
    this.strategies.set('AVATAR_LEGENDS', new AvatarLegendsAdapter());
  }

  getStrategy(systemType: SystemType): IRuleSystemAdapter | undefined {
    return this.strategies.get(systemType);
  }

  listSystems(): SystemInfoDto[] {
    return Array.from(this.strategies.entries()).map(([st, s]) => ({
      system_type: st,
      label: s.label(),
      health_color: s.getHealthResourceModel().bar_color,
      icon:
        s.system_type() === 'ADD_2E'
          ? 'game-icons:d20'
          : s.system_type() === 'HUNTERS_HUNTED'
            ? 'game-icons:blood-drop'
            : 'game-icons:yin-yang',
      movement_unit: s.getMovementConfig().unit === 'FEET' ? 'feet' : 'meters',
      base_distance: s.getMovementConfig().base_distance,
      vision_modes: s.getVisionRules().modes.map((m) => m.label),
    }));
  }
}

export const ruleSystemRegistry = new RuleSystemRegistry();
