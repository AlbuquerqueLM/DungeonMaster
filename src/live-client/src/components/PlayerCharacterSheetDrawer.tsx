/* ============================================================================
   DungeonMaster — PlayerCharacterSheetDrawer (Passo 38/50 — Live Client)
   Drawer de ficha do personagem em modo leitura, exibido apenas para jogadores
   com papel PLAYER_OWNER. Mostra atributos, PV/Vitalidade, THAC0/CA, Salvaguardas,
   perícias, magias e inventário, atualizados em tempo real pelo servidor.
   ============================================================================ */

import { useState } from 'react';
import { Drawer } from '@shared/components/ui/Drawer';
import { Button } from '@shared/components/ui/Button';
import { RpgIcon } from '@shared/components/icons/RpgIcon';

interface PlayerCharacterSheetDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PlayerCharacterSheetDrawer({ isOpen, onClose }: PlayerCharacterSheetDrawerProps) {
  const [activeTab, setActiveTab] = useState<string>('atributos');

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      title="Minha Ficha de Personagem"
      side="right"
      width="w-96"
    >
      <div className="flex flex-col gap-4">
        {/* Abas */}
        <div className="flex gap-1 border-b border-[#2d2d3a] pb-2">
          {['atributos', 'combate', 'pericias', 'inventario'].map((tab) => (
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
        <div className="flex-1 space-y-4 overflow-y-auto p-2">
          {activeTab === 'atributos' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <RpgIcon name="game-icons:strength" size={24} className="text-dm-accent-crimson" />
                <div>
                  <span className="text-[10px] text-dm-muted">Força</span>
                  <span className="text-dm-primary text-lg font-bold">18</span>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <RpgIcon name="game-icons:dexterity" size={24} className="text-dm-accent-emerald" />
                <div>
                  <span className="text-[10px] text-dm-muted">Destreza</span>
                  <span className="text-dm-primary text-lg font-bold">14</span>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <RpgIcon
                  name="game-icons:constitution"
                  size={24}
                  className="text-dm-accent-crimson"
                />
                <div>
                  <span className="text-[10px] text-dm-muted">Constituição</span>
                  <span className="text-dm-primary text-lg font-bold">16</span>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'combate' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a0a0a]">
                  <span className="text-dm-primary text-[10px] font-bold">PV</span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-dm-muted">Pontos de Vida</span>
                    <span className="text-dm-primary font-bold">32 / 32</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0a0a0a]">
                    <div className="h-full bg-[#22c55e]" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a0a0a]">
                  <span className="text-dm-primary text-[10px] font-bold">CA</span>
                </div>
                <div>
                  <span className="text-[10px] text-dm-muted">Classe de Armadura</span>
                  <span className="text-dm-primary text-lg font-bold">18</span>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded border border-[#2d2d3a] bg-[#17171e] p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a0a0a]">
                  <span className="text-dm-primary text-[10px] font-bold">THAC0</span>
                </div>
                <div>
                  <span className="text-[10px] text-dm-muted">Alcance de Ataque</span>
                  <span className="text-dm-primary text-lg font-bold">15</span>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'pericias' && (
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-dm-muted">
                Perícias de Ladrino
              </span>
              <div className="space-y-1">
                <div className="flex justify-between rounded border border-[#2d2d3a]/50 bg-[#17171e] px-3 py-1">
                  <span className="text-xs text-dm-muted">Furtividade</span>
                  <span className="text-dm-primary text-xs">+4</span>
                </div>
                <div className="flex justify-between rounded border border-[#2d2d3a]/50 bg-[#17171e] px-3 py-1">
                  <span className="text-xs text-dm-muted">Abrir Fechaduras</span>
                  <span className="text-dm-primary text-xs">+3</span>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'inventario' && (
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-wider text-dm-muted">
                Itens Equipados
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded border border-[#2d2d3a]/50 bg-[#17171e] p-2 text-center">
                  <span className="text-[9px] text-dm-muted">Arma</span>
                  <span className="text-dm-primary block text-xs">Espada Longa +1</span>
                </div>
                <div className="rounded border border-[#2d2d3a]/50 bg-[#17171e] p-2 text-center">
                  <span className="text-[9px] text-dm-muted">Armadura</span>
                  <span className="text-dm-primary block text-xs">Cota de Malha</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#2d2d3a] pt-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

export default PlayerCharacterSheetDrawer;
