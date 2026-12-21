/* ============================================================================
   DungeonMaster — AD&D 2E Adapter (Passo 06/50)
   Implementação de Advanced Dungeons & Dragons 2ª Edição.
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

export class Add2eAdapter implements IRuleSystemAdapter {
  system_type(): SystemType {
    return 'ADD_2E';
  }

  label(): string {
    return 'Advanced Dungeons & Dragons 2E';
  }

  getDefaultSheetTemplate(): SheetTemplate {
    return {
      system_type: 'ADD_2E',
      template: {
        attributes: {
          strength: 10,
          exceptional_strength: null,
          dexterity: 10,
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10,
        },
        combat: {
          hp_current: 10,
          hp_max: 10,
          hp_temp: 0,
          ac_base: 10,
          ac_touch: 10,
          ac_surprise: 10,
          thac0: 20,
        },
        saving_throws: {
          paralysis_poison_death: 10,
          rod_staff_wand: 11,
          petrification_polymorph: 12,
          dragon_breath: 13,
          spell_magic: 14,
        },
        movement: {
          base_adnd_units: 12,
        },
        xp_log: [],
        gm_secret_notes: null,
      },
    };
  }

  getHealthResourceModel(): HealthResourceModel {
    return {
      kind: 'NUMERIC_POOL',
      fields: {
        hp_current: 0,
        hp_max: 0,
        hp_temp: 0,
      },
      bar_label: 'Pontos de Vida',
      bar_color: '#DC2626',
    };
  }

  getMovementConfig(): MovementConfig {
    return {
      unit: 'FEET',
      base_distance: 12,
      difficult_terrain_multiplier: 2.0,
    };
  }

  getVisionRules(): VisionRules {
    return {
      default_mode: 'normal',
      modes: [
        { id: 'normal', label: 'Normal' },
        { id: 'infravision', label: 'Infravision (60ft)', range_feet: 60 },
        { id: 'ultravision', label: 'Ultravision' },
      ],
    };
  }

  async calculateInitiativeOrder(combatants: Record<string, unknown>[]): Promise<InitiativeOrder> {
    const results = combatants.map((c) => {
      const speed_factor = (c.speed_factor as number) || 0;
      const die_roll = 1 + Math.floor(Math.random() * 10);
      const initiative_value = die_roll + speed_factor;
      return {
        combatant_id: c.id as string,
        combatant_name: c.name as string,
        initiative_value,
        breakdown: `1d10 (${die_roll}) + Speed Factor (${speed_factor}) = ${initiative_value}`,
      };
    });

    results.sort((a, b) => a.initiative_value - b.initiative_value);

    return {
      system_type: 'ADD_2E',
      ordered: results,
    };
  }

  async validateSheetPayload(json: Record<string, unknown>): Promise<void> {
    const attributes = json.attributes as Record<string, unknown>;
    if (!attributes) {
      throw new Error("campo 'attributes' ausente");
    }
    for (const attr of [
      'strength',
      'dexterity',
      'constitution',
      'intelligence',
      'wisdom',
      'charisma',
    ]) {
      if (!(attr in attributes)) {
        throw new Error(`atributo obrigatório '${attr}' ausente em attributes`);
      }
    }
    const combat = json.combat as Record<string, unknown>;
    if (!combat) {
      throw new Error("campo 'combat' ausente");
    }
    for (const field of ['hp_current', 'hp_max', 'thac0']) {
      if (!(field in combat)) {
        throw new Error(`campo obrigatório '${field}' ausente em combat`);
      }
    }
  }
}
