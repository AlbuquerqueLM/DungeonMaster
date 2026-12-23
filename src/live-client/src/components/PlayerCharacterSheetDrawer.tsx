/* ============================================================================
   DungeonMaster — PlayerCharacterSheetDrawer (Passo 38/50 + 42/50)
   Drawer de ficha do personagem em modo leitura, exibido apenas para jogadores
   com papel PLAYER_OWNER. Suporta ADD_2E, HUNTERS_HUNTED e AVATAR_LEGENDS,
   renderizando a ficha completa recebida via PLAYER_SHEET_SYNC do servidor.
   ============================================================================ */

import { useMemo, useState } from 'react';
import { Drawer } from '@shared/components/ui/Drawer';
import { Button } from '@shared/components/ui/Button';

interface PlayerCharacterSheetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sheetData: Record<string, unknown> | null;
  systemType: string | null;
}

const asString = (val: unknown): string => (val == null ? '' : String(val));
const asNumber = (val: unknown): number => {
  const n = Number(val);
  return Number.isNaN(n) ? 0 : n;
};
const asBool = (val: unknown): boolean => Boolean(val);

/* ============================================================================
   HUNTERS HUNTED — Visualizador Modo Leitura
   ============================================================================ */

function HuntersHuntedViewer(data: Record<string, unknown>) {
  const info = (data.character_info as Record<string, unknown> | undefined) ?? {};
  const attributes = (data.attributes as Record<string, unknown> | undefined) ?? {};
  const healthBoxes =
    (data.health_boxes as Array<{ state: string; damage: string }> | undefined) ?? [];
  const willpower = (data.willpower as Record<string, unknown> | undefined) ?? {};

  const bashing = healthBoxes.filter((b) => b.damage === 'bashing').length;
  const lethal = healthBoxes.filter((b) => b.damage === 'lethal').length;
  const agg = healthBoxes.filter((b) => b.damage === 'aggravated').length;
  const total = Math.max(bashing, lethal, agg);
  const labels: Record<number, { label: string; penalty: number }> = {
    1: { label: 'Escoriado', penalty: 0 },
    2: { label: 'Machucado', penalty: -1 },
    3: { label: 'Ferido', penalty: -1 },
    4: { label: 'Ferido Gravemente', penalty: -2 },
    5: { label: 'Espancado', penalty: -2 },
    6: { label: 'Aleijado', penalty: -5 },
    7: { label: 'Incapacitado', penalty: 0 },
  };
  const healthPenalty =
    total === 0
      ? { label: 'Saudável', penalty: 0 }
      : (labels[total] ?? { label: 'Saudável', penalty: 0 });

  const getDot = (val: number, max: number) => {
    const dots: string[] = [];
    for (let i = 1; i <= max; i++) {
      dots.push(i <= val ? '●' : '○');
    }
    return dots.join(' ');
  };

  const getAttr = (key: string) =>
    asNumber((attributes[key] as Record<string, unknown> | undefined)?.value);

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-2">
      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">Identidade</h3>
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <div>
            <span className="block text-dm-muted">Nome</span>
            <span className="text-dm-primary">{asString(info.name)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Jogador</span>
            <span className="text-dm-primary">{asString(info.player)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Crônica</span>
            <span className="text-dm-primary">{asString(info.chronicle)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Sociedade</span>
            <span className="text-dm-primary">{asString(info.society)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Natureza</span>
            <span className="text-dm-primary">{asString(info.nature)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Comportamento</span>
            <span className="text-dm-primary">{asString(info.demeanor)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Conceito</span>
            <span className="text-dm-primary">{asString(info.concept)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Idade</span>
            <span className="text-dm-primary">{asNumber(info.age)}</span>
          </div>
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">Atributos</h3>
        <div className="grid gap-2 md:grid-cols-3">
          {[
            ['strength', 'Força'],
            ['dexterity', 'Destreza'],
            ['stamina', 'Vigor'],
            ['charisma', 'Carisma'],
            ['manipulation', 'Manipulação'],
            ['appearance', 'Aparência'],
            ['perception', 'Percepção'],
            ['intelligence', 'Inteligência'],
            ['wits', 'Raciocínio'],
          ].map(([key, label]) => {
            const k = key as string;
            const val = getAttr(k);
            const spec = asString(
              (attributes[k] as Record<string, unknown> | undefined)?.specialization
            );
            return (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-dm-muted">{label}</span>
                  <span className="text-dm-primary font-bold">{val}</span>
                </div>
                <div className="text-[10px] text-dm-muted">{getDot(val, 5)}</div>
                {spec && <span className="text-[9px] italic text-dm-accent-gold">{spec}</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">Vitalidade</h3>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] text-dm-muted">Penalidade Atual:</span>
          <span
            className={`text-xs font-bold ${
              healthPenalty.penalty < 0 ? 'text-dm-accent-crimson' : 'text-dm-emerald'
            }`}
          >
            {healthPenalty.label} ({healthPenalty.penalty})
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {healthBoxes.map((box, i) => (
            <button
              key={i}
              className={`flex h-6 w-full items-center justify-center rounded border text-[10px] font-bold ${
                box.damage === 'none'
                  ? 'border-[#3d3d4a] bg-[#17171e] text-dm-muted'
                  : box.damage === 'bashing'
                    ? 'border-[#b45309] bg-[#1a1a1a] text-amber-400'
                    : box.damage === 'lethal'
                      ? 'border-[#dc2626] bg-[#1a1a1a] text-red-400'
                      : 'border-[#a855f7] bg-[#1a1a1a] text-fuchsia-400'
              }`}
            >
              {box.damage === 'none'
                ? ''
                : box.damage === 'bashing'
                  ? '/'
                  : box.damage === 'lethal'
                    ? '×'
                    : '*'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">
          Humanidade & Vontade
        </h3>
        <div className="grid gap-2 text-xs md:grid-cols-3">
          <div>
            <span className="block text-dm-muted">Humanidade</span>
            <span className="text-dm-primary">{asNumber(data.humanity)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Vontade Perm</span>
            <span className="text-dm-primary">{asNumber(willpower.permanent)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Vontade Temp</span>
            <span className="text-dm-primary">{asNumber(willpower.temporary)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   AVATAR LEGENDS — Visualizador Modo Leitura
   ============================================================================ */

function AvatarLegendsViewer(data: Record<string, unknown>) {
  const info = (data.character_info as Record<string, unknown> | undefined) ?? {};
  const stats = (data.stats as Record<string, unknown> | undefined) ?? {};
  const conditions = (data.conditions as Record<string, unknown> | undefined) ?? {};
  const balance = (data.balance as Record<string, unknown> | undefined) ?? {};
  const fatigue = (data.fatigue as Record<string, unknown> | undefined) ?? {};
  const training = (data.training as Record<string, unknown> | undefined) ?? {};

  const getStat = (key: string) =>
    asNumber((stats[key] as Record<string, unknown> | undefined)?.value);
  const isConditionActive = (key: string) =>
    asBool((conditions[key] as Record<string, unknown> | undefined)?.active);

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-2">
      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">Identidade</h3>
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <div>
            <span className="block text-dm-muted">Nome</span>
            <span className="text-dm-primary">{asString(info.name)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Jogador</span>
            <span className="text-dm-primary">{asString(info.player)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Arquétipo</span>
            <span className="text-dm-primary">{asString(info.playbook)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Nação</span>
            <span className="text-dm-primary">{asString(info.nation)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Era</span>
            <span className="text-dm-primary">{asString(info.era)}</span>
          </div>
          <div md:col-span-2>
            <span className="block text-dm-muted">Treinamento</span>
            <span className="text-dm-primary">{asString(training.training)}</span>
          </div>
          <div md:col-span-2>
            <span className="block text-dm-muted">Estilo de Luta</span>
            <span className="text-dm-primary">{asString(training.fighting_style)}</span>
          </div>
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">
          Atributos Fundamentais
        </h3>
        <div className="grid gap-2 md:grid-cols-2">
          {[
            ['creativity', 'Criatividade'],
            ['focus', 'Foco'],
            ['harmony', 'Harmonia'],
            ['passion', 'Paixão'],
          ].map(([key, label]) => {
            const k = key as string;
            const val = getStat(k);
            const sign = val >= 0 ? '+' : '';
            return (
              <div
                key={key}
                className="flex flex-col items-center justify-center rounded border border-[#3d2b4a] bg-[#0d0a12] p-2"
              >
                <span className="text-dm-gold text-lg font-bold">
                  {sign}
                  {val}
                </span>
                <span className="text-[10px] text-dm-muted">{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">
          Equilíbrio & Fadiga
        </h3>
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <div>
            <span className="block text-dm-muted">Equilíbrio Atual</span>
            <span className="text-dm-primary">
              {asNumber(balance.current) > 0 ? '+' : ''}
              {asNumber(balance.current)}
            </span>
          </div>
          <div>
            <span className="block text-dm-muted">Centro</span>
            <span className="text-dm-primary">{asNumber(balance.center)}</span>
          </div>
          <div>
            <span className="block text-dm-muted">Fadiga</span>
            <span className="text-dm-primary">{asNumber(fatigue.boxes)}/5</span>
          </div>
          {asNumber(fatigue.boxes) >= 5 && (
            <div md:col-span-2>
              <span className="text-[10px] font-bold text-dm-accent-crimson">EXAUSTO</span>
            </div>
          )}
        </div>
      </div>

      <div className="rounded border border-[#2d2d3a] bg-[#17171e] p-3">
        <h3 className="text-dm-gold mb-2 text-xs font-bold uppercase tracking-wider">
          Condições Emocionais
        </h3>
        <div className="grid gap-1 md:grid-cols-2">
          {[
            ['afraid', 'Com Medo'],
            ['angry', 'Com Raiva'],
            ['guilty', 'Culpado'],
            ['insecure', 'Inseguro'],
            ['troubled', 'Perturbado'],
          ].map(([key, label]) => {
            const k = key as string;
            const active = isConditionActive(k);
            return (
              <div
                key={key}
                className={`flex items-center gap-2 rounded border p-1.5 text-xs ${
                  active
                    ? 'border-[#dc2626]/50 bg-[#2a1a1a] text-dm-accent-crimson'
                    : 'border-[#3d3d4a]/50 bg-[#17171e] text-dm-muted'
                }`}
              >
                <span
                  className={`h-3 w-3 rounded border text-[9px] ${
                    active
                      ? 'bg-dm-accent-crimson text-[#0d0a12]'
                      : 'border-[#3d3d4a] bg-transparent text-dm-muted'
                  }`}
                >
                  {active ? '✓' : '○'}
                </span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   COMPONENTE PRINCIPAL
   ============================================================================ */

export function PlayerCharacterSheetDrawer({
  isOpen,
  onClose,
  sheetData,
  systemType,
}: PlayerCharacterSheetDrawerProps) {
  const [activeTab, setActiveTab] = useState<string>('atributos');

  const hasData = sheetData !== null && systemType !== null;

  const tabs = useMemo(() => {
    if (!hasData) return [];
    switch (systemType) {
      case 'HUNTERS_HUNTED':
        return ['identidade', 'atributos', 'vitalidade', 'humanidade'];
      case 'AVATAR_LEGENDS':
        return ['identidade', 'atributos', 'equilibrio', 'condicoes'];
      case 'ADD_2E':
        return ['atributos', 'combate', 'pericias', 'inventario'];
      default:
        return ['dados'];
    }
  }, [hasData, systemType]);

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      title="Minha Ficha de Personagem"
      side="right"
      width="w-96"
    >
      <div className="flex flex-col gap-4">
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="dm-bg-elevated dm-border-subtle mb-4 flex h-16 w-16 items-center justify-center rounded-full border">
              <span className="dm-accent-gold text-xl">📄</span>
            </div>
            <h3 className="dm-font-display dm-text-lg dm-text-primary mb-2">
              Nenhuma ficha atribuída
            </h3>
            <p className="dm-text-sm dm-text-muted">
              Aguarde o Narrador atribuir uma ficha ao seu personagem durante a sessão ao vivo.
            </p>
          </div>
        ) : (
          <>
            {/* Abas */}
            <div className="flex gap-1 border-b border-[#2d2d3a] pb-2">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 text-xs transition-colors ${
                    activeTab === tab
                      ? 'border-b-2 border-[#d4af3a] bg-[#1a1a1a] text-[#d4af3a]'
                      : 'hover:text-dm-primary text-dm-muted hover:bg-[#17171e]'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Conteúdo da aba */}
            <div className="flex-1 overflow-y-auto p-2">
              {systemType === 'HUNTERS_HUNTED' && <HuntersHuntedViewer data={sheetData} />}
              {systemType === 'AVATAR_LEGENDS' && <AvatarLegendsViewer data={sheetData} />}
              {systemType === 'ADD_2E' && (
                <div className="py-10 text-center text-dm-muted">
                  Ficha AD&D 2E — visualize no aplicativo desktop para edição completa.
                </div>
              )}
              {systemType &&
                !['HUNTERS_HUNTED', 'AVATAR_LEGENDS', 'ADD_2E'].includes(systemType) && (
                  <div className="dm-bg-[#17171e] rounded border border-[#2d2d3a] p-3 text-xs text-dm-muted">
                    <span className="mb-1 block text-dm-muted">Sistema:</span>
                    <span className="text-dm-primary font-mono">{systemType}</span>
                    <span className="mt-2 block text-dm-muted">Dados brutos:</span>
                    <pre className="max-h-64 overflow-auto text-[10px]">
                      {JSON.stringify(sheetData, null, 2)}
                    </pre>
                  </div>
                )}
            </div>
          </>
        )}

        <div className="flex justify-end border-t border-[#2d2d3a] pt-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
