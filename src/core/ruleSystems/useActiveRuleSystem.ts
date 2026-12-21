/* ============================================================================
   DungeonMaster — useActiveRuleSystem Hook (Passo 06/50)
   Hook que lê o system_type da campanha ativa no Zustand e entrega o
   adaptador correspondente (Add2eAdapter, HuntersHuntedAdapter ou
   AvatarLegendsAdapter), com seus labels, cores de tema e formatadores.
   ============================================================================ */

import { useAppStore } from '../../shared/store/appStore';
import { ruleSystemRegistry } from './registry';
import { SystemType } from './types';

export function useActiveRuleSystem() {
  const { activeCampaign } = useAppStore();

  const systemType = (activeCampaign?.system_type as SystemType) || null;
  const adapter = systemType ? ruleSystemRegistry.getStrategy(systemType) : undefined;

  return {
    system_type: systemType,
    adapter,
    isLoaded: !!adapter,
    label: adapter?.label() ?? null,
    healthColor: adapter ? adapter.getHealthResourceModel().bar_color : null,
    icon: adapter
      ? (() => {
          switch (adapter.system_type()) {
            case 'ADD_2E':
              return 'game-icons:d20';
            case 'HUNTERS_HUNTED':
              return 'game-icons:blood-drop';
            case 'AVATAR_LEGENDS':
              return 'game-icons:yin-yang';
          }
        })()
      : null,
    getDefaultSheetTemplate: () => adapter?.getDefaultSheetTemplate() ?? null,
    getHealthResourceModel: () => adapter?.getHealthResourceModel() ?? null,
    getMovementConfig: () => adapter?.getMovementConfig() ?? null,
    getVisionRules: () => adapter?.getVisionRules() ?? null,
    calculateInitiativeOrder: (combatants: Record<string, unknown>[]) =>
      adapter
        ? adapter.calculateInitiativeOrder(combatants)
        : Promise.reject(new Error('Nenhum sistema de regras ativo')),
    validateSheetPayload: (json: Record<string, unknown>) =>
      adapter
        ? adapter.validateSheetPayload(json)
        : Promise.reject(new Error('Nenhum sistema de regras ativo')),
  };
}
