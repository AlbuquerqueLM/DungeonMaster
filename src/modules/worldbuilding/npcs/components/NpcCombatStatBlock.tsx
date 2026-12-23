/* ============================================================================
   DungeonMaster — NpcCombatStatBlock (Passo 43/50)
   Card interativo de stat block de NPC/monstro por sistema de RPG ativo,
   exibido na aba secundária "Combate" do dossiê de NPCs. Inclui botões de
   rolagem rápida integrados ao DiceRollerEngine e botão "Enviar para
   Batalha Atual".
   ============================================================================ */

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons/RpgIcon';
import type { Npc } from '../types';
import type {
  Add2eStatBlockDto,
  AvatarLegendsStatBlockDto,
  GetNpcStatBlockTemplateResponseDto,
  HuntersHuntedStatBlockDto,
} from '../types';
import { rollDice } from '@modules/dice';
import type { RollDiceCommandDto } from '@modules/dice';

const SYSTEM_LABELS: Record<string, string> = {
  ADD_2E: 'AD&D 2ª Edição',
  HUNTERS_HUNTED: 'Caçadores Caçados',
  AVATAR_LEGENDS: 'Avatar Legends',
};

const SYSTEM_ICONS: Record<string, string> = {
  ADD_2E: 'game-icons:d20',
  HUNTERS_HUNTED: 'game-icons:shotgun',
  AVATAR_LEGENDS: 'game-icons:yin-yang',
};

interface NpcCombatStatBlockProps {
  npc: Npc;
  systemType: string;
  statBlock: GetNpcStatBlockTemplateResponseDto | null;
  isStatBlockLoading: boolean;
  spawnResult: { success: boolean; spawned_count: number; message: string } | null;
  isSpawning: boolean;
  spawnError: string | null;
  onSpawn: (campaignId: string, npcId: string, quantity: number) => void;
}

export function NpcCombatStatBlock({
  npc,
  systemType,
  statBlock,
  isStatBlockLoading,
  spawnResult,
  isSpawning,
  spawnError,
  onSpawn,
}: NpcCombatStatBlockProps) {
  const [template, setTemplate] = useState<GetNpcStatBlockTemplateResponseDto | null>(null);

  useEffect(() => {
    setTemplate(statBlock);
  }, [statBlock]);

  const handleSpawn = useCallback(() => {
    onSpawn(npc.campaign_id, npc.id, 1);
  }, [npc.campaign_id, npc.id, onSpawn]);

  const handleRollAttack = useCallback(
    (_attackName: string, expression: string) => {
      const input: RollDiceCommandDto = {
        expression,
        system_type: systemType,
        difficulty: undefined,
        is_specialized: false,
        broadcast_to_live: false,
        battle_id: undefined,
        combatant_id: undefined,
        roller_name: npc.name,
      };
      void rollDice(input);
    },
    [npc.name, systemType]
  );

  const handleRollHp = useCallback(() => {
    const t = template?.template;
    if (t?.kind !== 'ADD_2E') return;
    const { hit_dice } = t.data as Add2eStatBlockDto;
    const input: RollDiceCommandDto = {
      expression: hit_dice,
      system_type: 'ADD_2E',
      difficulty: undefined,
      is_specialized: false,
      broadcast_to_live: false,
      battle_id: undefined,
      combatant_id: undefined,
      roller_name: npc.name,
    };
    void rollDice(input);
  }, [npc.name, template]);

  const statBlockData = template?.template;

  return (
    <div className="dm-bg-[#0a0a0a] text-dm-primary rounded-lg border border-[#2a2a3a] p-4">
      {/* Cabeçalho do Stat Block */}
      <div className="mb-3 flex items-center justify-between border-b border-[#2a2a3a] pb-2">
        <div className="flex items-center gap-2">
          <RpgIcon
            name={SYSTEM_ICONS[systemType] ?? 'game-icons:d20'}
            size="md"
            variant="default"
            className="text-dm-gold"
          />
          <h3 className="dm-font-display dm-text-base dm-text-primary">Stat Block — {npc.name}</h3>
          <span className="dm-text-[10px] dm-text-muted uppercase">
            {SYSTEM_LABELS[systemType] ?? systemType}
          </span>
        </div>
        {isStatBlockLoading && (
          <span className="dm-text-xs dm-text-muted animate-pulse">Carregando…</span>
        )}
      </div>

      {isStatBlockLoading ? (
        <div className="dm-text-muted dm-text-xs py-8 text-center">Carregando stat block…</div>
      ) : statBlockData ? (
        <>
          {/* Conteúdo específico por sistema */}
          {statBlockData.kind === 'ADD_2E' && (
            <Add2eStatBlockContent
              data={statBlockData.data as Add2eStatBlockDto}
              onRollAttack={handleRollAttack}
              onRollHp={handleRollHp}
            />
          )}
          {statBlockData.kind === 'HUNTERS_HUNTED' && (
            <HuntersHuntedStatBlockContent
              data={statBlockData.data as HuntersHuntedStatBlockDto}
              onRollAttack={handleRollAttack}
            />
          )}
          {statBlockData.kind === 'AVATAR_LEGENDS' && (
            <AvatarLegendsStatBlockContent data={statBlockData.data as AvatarLegendsStatBlockDto} />
          )}

          {/* Ações de combate */}
          <div className="mt-4 flex flex-col gap-2 border-t border-[#2a2a3a] pt-4 sm:flex-row">
            <Button
              variant="primary-gold"
              size="sm"
              onClick={handleSpawn}
              disabled={isSpawning}
              leftIcon="⚔️"
            >
              Enviar para Batalha Atual
            </Button>
            {spawnError && <span className="dm-text-xs dm-text-danger">{spawnError}</span>}
            {spawnResult && spawnResult.success && (
              <span className="dm-text-xs dm-text-emerald">
                {spawnResult.spawned_count} exemplar(es) inserido(s) na batalha.
              </span>
            )}
          </div>
        </>
      ) : (
        <div className="dm-text-muted dm-text-xs py-8 text-center">
          Nenhum stat block definido para este NPC. Edite o JSON do sistema na ficha do personagem
          para adicionar atributos de combate.
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   Conteúdo: ADD_2E Stat Block
   ============================================================================ */

function Add2eStatBlockContent({
  data,
  onRollAttack,
  onRollHp,
}: {
  data: Add2eStatBlockDto;
  onRollAttack: (_name: string, expression: string) => void;
  onRollHp: () => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div className="col-span-3 rounded border border-[#2a2a3a] bg-[#111114] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-dm-gold text-[10px] font-bold uppercase">Combate</span>
        </div>
        <div className="grid gap-2 text-[10px] md:grid-cols-6">
          <div>
            <span className="dm-text-muted block">CA</span>
            <span className="text-dm-primary font-bold">{data.ac}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Dados de Vida</span>
            <span className="text-dm-primary font-bold">{data.hit_dice}</span>
          </div>
          <div>
            <span className="dm-text-muted block">PV</span>
            <span className="text-dm-primary font-bold">
              {data.hp_current} / {data.hp_max}
            </span>
          </div>
          <div>
            <span className="dm-text-muted block">THAC0</span>
            <span className="text-dm-primary font-bold">{data.thac0}</span>
          </div>
          <div>
            <span className="dm-text-muted block"># Ataques</span>
            <span className="text-dm-primary font-bold">{data.no_of_attacks}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Dano</span>
            <span className="text-dm-primary font-bold">{data.damage_per_attack}</span>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onRollHp}
            leftIcon="🎲"
            title="Rolar PV pelos Dados de Vida"
          >
            Rolar PV (HD)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRollAttack('Ataque', data.damage_per_attack)}
            leftIcon="⚔️"
          >
            Rolar Ataque
          </Button>
        </div>
      </div>

      {data.magic_resistance && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Resistência à Magia</span>
            <span className="text-dm-primary font-bold">{data.magic_resistance}%</span>
          </div>
        </div>
      )}
      {data.morale && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Moral</span>
            <span className="text-dm-primary font-bold">{data.morale}/20</span>
          </div>
        </div>
      )}
      {data.size && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Tamanho</span>
            <span className="text-dm-primary font-bold">{data.size}</span>
          </div>
        </div>
      )}
      {data.movement && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Deslocamento</span>
            <span className="text-dm-primary font-bold">{data.movement}</span>
          </div>
        </div>
      )}
      {data.xp_value && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Valor em XP</span>
            <span className="text-dm-primary font-bold">{data.xp_value}</span>
          </div>
        </div>
      )}
      {data.special_attacks && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Ataques Especiais</span>
          </div>
          <div className="dm-text-secondary mt-1 text-[10px]">{data.special_attacks}</div>
        </div>
      )}
      {data.special_defenses && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Defesas Especiais</span>
          </div>
          <div className="dm-text-secondary mt-1 text-[10px]">{data.special_defenses}</div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   Conteúdo: HUNTERS_HUNTED Stat Block
   ============================================================================ */

function HuntersHuntedStatBlockContent({
  data,
  onRollAttack,
}: {
  data: HuntersHuntedStatBlockDto;
  onRollAttack: (_name: string, expression: string) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div className="col-span-3 rounded border border-[#2a2a3a] bg-[#111114] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-dm-gold text-[10px] font-bold uppercase">
            Atributos (Storyteller)
          </span>
        </div>
        <div className="grid gap-2 text-[10px] md:grid-cols-3">
          <div>
            <span className="dm-text-muted block">Física</span>
            <span className="text-dm-primary font-bold">{data.physical_dots}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Social</span>
            <span className="text-dm-primary font-bold">{data.social_dots}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Mental</span>
            <span className="text-dm-primary font-bold">{data.mental_dots}</span>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRollAttack('Física', `${data.physical_dots}d10`)}
            leftIcon="🎲"
          >
            Rolar Física
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRollAttack('Social', `${data.social_dots}d10`)}
            leftIcon="🎲"
          >
            Rolar Social
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRollAttack('Mental', `${data.mental_dots}d10`)}
            leftIcon="🎲"
          >
            Rolar Mental
          </Button>
        </div>
      </div>

      <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="dm-text-muted text-[10px]">Vitalidade</span>
          <span className="text-dm-primary font-bold">{data.vitality_boxes}/7</span>
        </div>
        <div className="dm-text-muted mt-1 text-[10px]">7 níveis (Escoriado → Incapacitado)</div>
      </div>

      <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
        <div className="grid gap-2 text-[10px]">
          <div>
            <span className="dm-text-muted block">Vontade Perm</span>
            <span className="text-dm-primary font-bold">{data.willpower_permanent}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Vontade Temp</span>
            <span className="text-dm-primary font-bold">{data.willpower_temporary}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Fé Verdadeira</span>
            <span className="text-dm-primary font-bold">{data.true_faith}</span>
          </div>
        </div>
      </div>

      {data.numina_levels && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Numina / Fé</span>
          </div>
          <div className="dm-text-secondary mt-1 text-[10px]">{data.numina_levels}</div>
        </div>
      )}
      {data.combat_attacks && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Ataques de Combate</span>
          </div>
          <div className="dm-text-secondary mt-1 text-[10px]">{data.combat_attacks}</div>
        </div>
      )}
      {data.combat_defenses && (
        <div className="rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="dm-text-muted text-[10px]">Defesas Especiais</span>
          </div>
          <div className="dm-text-secondary mt-1 text-[10px]">{data.combat_defenses}</div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   Conteúdo: AVATAR_LEGENDS Stat Block
   ============================================================================ */

function AvatarLegendsStatBlockContent({ data }: { data: AvatarLegendsStatBlockDto }) {
  const importanceCfg: Record<string, { label: string; color: string; fatigue: number }> = {
    MENOR: { label: 'Menor', color: '#10B981', fatigue: 3 },
    IMPORTANTE: { label: 'Importante', color: '#F59E0B', fatigue: 5 },
    MESTRE: { label: 'Mestre', color: '#DC2626', fatigue: 10 },
  };
  const cfg = importanceCfg[data.importance];

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div className="col-span-3 rounded border border-[#2a2a3a] bg-[#111114] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-dm-gold text-[10px] font-bold uppercase">Arquétipo PbtA</span>
        </div>
        <div className="grid gap-3 text-[10px] md:grid-cols-4">
          <div>
            <span className="dm-text-muted block">Categoria</span>
            <span className={`text-dm-primary font-bold ${cfg?.color ?? '#9CA3AF'}`}>
              {cfg?.label ?? data.importance}
            </span>
          </div>
          <div>
            <span className="dm-text-muted block">Princípio</span>
            <span className="text-dm-primary font-bold">{data.principle}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Equilíbrio</span>
            <span className="text-dm-primary font-bold">{data.balance}</span>
          </div>
          <div>
            <span className="dm-text-muted block">Fadiga</span>
            <span className="text-dm-primary font-bold">{data.fatigue_boxes} caixas</span>
          </div>
        </div>
      </div>

      {data.available_conditions.length > 0 && (
        <div className="col-span-3 rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-dm-gold text-[10px] font-bold uppercase">
              Condições Disponíveis
            </span>
          </div>
          <div className="grid gap-2 md:grid-cols-5">
            {data.available_conditions.map((cond: string) => (
              <div
                key={cond}
                className="dm-bg-interactive dm-border-subtle rounded border p-2 text-center text-[10px]"
              >
                {cond}
              </div>
            ))}
          </div>
        </div>
      )}

      {data.combat_techniques.length > 0 && (
        <div className="col-span-3 rounded border border-[#2a2a3a] bg-[#111114] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-dm-gold text-[10px] font-bold uppercase">
              Técnicas de Combate
            </span>
          </div>
          <div className="space-y-1">
            {data.combat_techniques.map((tech: string) => (
              <div
                key={tech}
                className="dm-flex dm-items-center dm-justify-between dm-bg-[#17171e] dm-border-subtle rounded border p-2 text-[10px]"
              >
                <span className="dm-text-primary">{tech}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
