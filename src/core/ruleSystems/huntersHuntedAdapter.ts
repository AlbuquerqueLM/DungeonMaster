/* ============================================================================
   DungeonMaster — Hunters Hunted Adapter (Passo 06/50)
   Implementação de Caçadores Caçados (Vampiro: A Máscara V1–V3).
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

export class HuntersHuntedAdapter implements IRuleSystemAdapter {
  system_type(): SystemType {
    return 'HUNTERS_HUNTED';
  }

  label(): string {
    return 'Caçadores Caçados (Vampiro: A Máscara V1–V3)';
  }

  getDefaultSheetTemplate(): SheetTemplate {
    return {
      system_type: 'HUNTERS_HUNTED',
      template: {
        attributes: {
          physical: { strength: 1, dexterity: 1, stamina: 1 },
          social: { charisma: 1, manipulation: 1, appearance: 1 },
          mental: { perception: 1, intelligence: 1, wits: 1 },
        },
        abilities: {
          talents: [],
          skills: [],
          knowledges: [],
        },
        virtues: {
          conscience: 1,
          self_control: 1,
          courage: 1,
        },
        humanity: 7,
        willpower: { permanent: 1, temporary: 1 },
        health: {
          wound_track: [
            { level: 'bruised', penalty: 0, damage_type: null },
            { level: 'hurt', penalty: -1, damage_type: null },
            { level: 'wounded', penalty: -1, damage_type: null },
            { level: 'gravely_wounded', penalty: -2, damage_type: null },
            { level: 'maimed', penalty: -2, damage_type: null },
            { level: 'crippled', penalty: -5, damage_type: null },
            { level: 'incapacitated', penalty: null, damage_type: null },
          ],
        },
        blood_pool: { current: 0, maximum: 0 },
      },
    };
  }

  getHealthResourceModel(): HealthResourceModel {
    return {
      kind: 'WOUND_TRACK',
      fields: {
        wound_track: [],
        damage_types: ['bashing', 'lethal', 'aggravated'],
      },
      bar_label: 'Trilha de Ferimentos',
      bar_color: '#6366F1',
    };
  }

  getMovementConfig(): MovementConfig {
    return {
      unit: 'METERS',
      base_distance: 7,
      difficult_terrain_multiplier: 2.0,
    };
  }

  getVisionRules(): VisionRules {
    return {
      default_mode: 'normal',
      modes: [
        { id: 'normal', label: 'Normal' },
        { id: 'keen_senses', label: 'Sentidos Aguçados' },
        { id: 'aura_perception', label: 'Percepção da Aura' },
      ],
    };
  }

  async calculateInitiativeOrder(combatants: Record<string, unknown>[]): Promise<InitiativeOrder> {
    const results = combatants.map((c) => {
      const dexterity = (c.dexterity as number) || 0;
      const wits = (c.wits as number) || 0;
      const die_roll = 1 + Math.floor(Math.random() * 10);
      const initiative_value = die_roll + dexterity + wits;
      return {
        combatant_id: c.id as string,
        combatant_name: c.name as string,
        initiative_value,
        breakdown: `1d10 (${die_roll}) + Dex (${dexterity}) + Wits (${wits}) = ${initiative_value}`,
      };
    });

    results.sort((a, b) => b.initiative_value - a.initiative_value);

    return {
      system_type: 'HUNTERS_HUNTED',
      ordered: results,
    };
  }

  async validateSheetPayload(json: Record<string, unknown>): Promise<void> {
    const attributes = json.attributes as Record<string, unknown>;
    if (!attributes) {
      throw new Error("campo 'attributes' ausente");
    }
    for (const group of ['physical', 'social', 'mental']) {
      if (!(group in attributes)) {
        throw new Error(`grupo de atributos '${group}' ausente em attributes`);
      }
    }
    const health = json.health as Record<string, unknown>;
    if (!health) {
      throw new Error("campo 'health' ausente");
    }
    if (!('wound_track' in health)) {
      throw new Error("campo 'wound_track' ausente em health");
    }
  }
}
