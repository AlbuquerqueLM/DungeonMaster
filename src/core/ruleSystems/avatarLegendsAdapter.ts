/* ============================================================================
   DungeonMaster — Avatar Legends Adapter (Passo 06/50)
   Implementação de Avatar Legends: The Roleplaying Game.
   ============================================================================ */

import {
  IRuleSystemAdapter,
  SystemType,
  VisionRules,
  HealthResourceModel,
  MovementConfig,
  SheetTemplate,
  InitiativeOrder,
} from './types';

export class AvatarLegendsAdapter implements IRuleSystemAdapter {
  system_type(): SystemType {
    return 'AVATAR_LEGENDS';
  }

  label(): string {
    return 'Avatar Legends: The Roleplaying Game';
  }

  getDefaultSheetTemplate(): SheetTemplate {
    return {
      system_type: 'AVATAR_LEGENDS',
      template: {
        attributes: {
          creativity: 0,
          focus: 0,
          harmony: 0,
          passion: 0,
        },
        trainings: {
          water: 0,
          earth: 0,
          fire: 0,
          air: 0,
          weapons: 0,
          technology: 0,
        },
        balance_track: 0,
        fatigue: 0,
        conditions: {
          afraid: false,
          angry: false,
          guilty: false,
          insecure: false,
          spooked: false,
        },
        principles: {
          principle_one: '',
          principle_two: '',
        },
      },
    };
  }

  getHealthResourceModel(): HealthResourceModel {
    return {
      kind: 'FATIGUE_CONDITIONS',
      fields: {
        fatigue: 0,
        max_fatigue: 5,
        conditions: [],
      },
      bar_label: 'Fadiga',
      bar_color: '#10B981',
    };
  }

  getMovementConfig(): MovementConfig {
    return {
      unit: 'METERS',
      base_distance: 3,
      difficult_terrain_multiplier: 2.0,
    };
  }

  getVisionRules(): VisionRules {
    return {
      default_mode: 'normal',
      modes: [{ id: 'normal', label: 'Normal' }],
    };
  }

  async calculateInitiativeOrder(combatants: Record<string, unknown>[]): Promise<InitiativeOrder> {
    const phase_order_map: Record<string, number> = {
      defend_and_maneuver: 1,
      advance_and_attack: 2,
      evade_and_observe: 3,
    };

    const results = combatants.map((c) => {
      const phase = (c.combat_phase as string) || 'defend_and_maneuver';
      const initiative_value = phase_order_map[phase] ?? 1;
      return {
        combatant_id: c.id as string,
        combatant_name: c.name as string,
        initiative_value,
        breakdown: `Fase de Combate: ${phase}`,
      };
    });

    results.sort((a, b) => a.initiative_value - b.initiative_value);

    return {
      system_type: 'AVATAR_LEGENDS',
      ordered: results,
    };
  }

  async validateSheetPayload(json: Record<string, unknown>): Promise<void> {
    const attributes = json.attributes as Record<string, unknown>;
    if (!attributes) {
      throw new Error("campo 'attributes' ausente");
    }
    for (const attr of ['creativity', 'focus', 'harmony', 'passion']) {
      if (!(attr in attributes)) {
        throw new Error(`atributo obrigatório '${attr}' ausente em attributes`);
      }
      const val = attributes[attr] as number;
      if (val < -2 || val > 3) {
        throw new Error(`atributo '${attr}' deve estar entre -2 e +3, encontrado ${val}`);
      }
    }
  }
}
