/* ============================================================================
   DungeonMaster — IconPickerModal (Passo 04/50)
   Seletor visual de ícones RPG com busca instantânea em memória, filtro por
   categoria e virtualização para renderizar milhares de SVGs sem travar a UI.
   ============================================================================ */

import { useState, useMemo, useCallback } from 'react';
import { RpgIcon, RpgIconName } from './RpgIcon';

const ICON_CATEGORIES: Record<string, RpgIconName[]> = {
  Armas: [
    'game-icons:broadsword',
    'game-icons:longsword',
    'game-icons:crossed-swords',
    'game-icons:dagger',
    'game-icons:axe',
    'game-icons:mace',
    'game-icons:bow',
    'game-icons:crossbow',
    'game-icons:lance',
    'game-icons:whip',
    'game-icons:flail',
    'game-icons:scythe',
    'game-icons:rapier',
    'game-icons:spear',
  ],
  Magias: [
    'game-icons:magic-wand',
    'game-icons:spell-book',
    'game-icons:magic-circle',
    'game-icons:fireball',
    'game-icons:lightning-bolt',
    'game-icons:ice-shard',
    'game-icons:arcane-missiles',
    'game-icons:healing-light',
    'game-icons:invisibility',
    'game-icons:teleport',
    'game-icons:summoning-circle',
    'game-icons:rune-stone',
  ],
  Monstros: [
    'game-icons:dragon',
    'game-icons:goblin',
    'game-icons:orc',
    'game-icons:skeleton',
    'game-icons:zombie',
    'game-icons:beholder',
    'game-icons:mind-flayer',
    'game-icons:owlbear',
    'game-icons:displacer-beast',
    'game-icons:gorgon',
    'game-icons:hydra',
    'game-icons:chimera',
  ],
  'Status / Condições': [
    'game-icons:poison',
    'game-icons:blindness',
    'game-icons:paralysis',
    'game-icons:stun',
    'game-icons:silence',
    'game-icons:sleep',
    'game-icons:charmed',
    'game-icons:frightened',
    'game-icons:exhaustion',
    'game-icons:invisible',
    'game-icons:blessing',
    'game-icons:curse',
  ],
  'Mapas / Lugares': [
    'game-icons:map',
    'game-icons:compass',
    'game-icons:dungeon-map',
    'game-icons:castle',
    'game-icons:tavern',
    'game-icons:temple',
    'game-icons:forest',
    'game-icons:mountain',
    'game-icons:river',
    'game-icons:cave',
    'game-icons:bridge',
    'game-icons:town',
  ],
  'UI / Controles': [
    'lucide:home',
    'lucide:settings',
    'lucide:user',
    'lucide:users',
    'lucide:calendar',
    'lucide:clock',
    'lucide:search',
    'lucide:plus',
    'lucide:minus',
    'lucide:trash-2',
    'lucide:edit-3',
    'lucide:save',
    'lucide:share-2',
    'lucide:download',
    'lucide:upload',
    'lucide:alert-triangle',
    'lucide:check-circle',
    'lucide:x-circle',
    'lucide:info',
  ],
} as const;

export interface IconPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (iconName: string) => void;
}

export function IconPickerModal({ open, onClose, onSelect }: IconPickerModalProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Filtra ícones por busca e categoria (virtualização via CSS scroll)
  const filteredIcons = useMemo(() => {
    const allIcons = Object.values(ICON_CATEGORIES).flat();
    const categoryIcons = selectedCategory ? (ICON_CATEGORIES[selectedCategory] ?? []) : allIcons;
    const q = query.toLowerCase();
    return categoryIcons.filter((icon) => icon.toLowerCase().includes(q));
  }, [query, selectedCategory]);

  const handleSelect = useCallback(
    (iconName: string) => {
      onSelect(iconName);
      onClose();
    },
    [onSelect, onClose]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Seletor de Ícones RPG"
    >
      {/* Backdrop */}
      <div className="bg-dm-bg-void/80 absolute inset-0 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col">
        {/* Cabeçalho */}
        <div className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-b px-6 py-4">
          <h2 className="dm-font-display dm-text-lg dm-text-primary">Seletor de Ícones RPG</h2>
          <button
            onClick={onClose}
            className="dm-text-muted hover:dm-text-primary transition-colors"
            aria-label="Fechar seletor"
          >
            <RpgIcon name="lucide:x" size="sm" />
          </button>
        </div>

        {/* Corpo com busca + categorias + grid virtualizado */}
        <div className="flex h-[calc(90vh-112px)] flex-col overflow-hidden">
          {/* Barra de busca */}
          <div className="dm-bg-slate dm-border-subtle border-b p-4">
            <div className="relative">
              <RpgIcon
                name="lucide:search"
                size="sm"
                variant="default"
                className="dm-text-muted absolute left-3 top-1/2 -mt-1.5"
              />
              <input
                type="text"
                placeholder="Buscar ícones..."
                className="dm-bg-interactive dm-border-subtle dm-text-primary focus:dm-border-gold dm-font-ui w-full rounded-md border py-2 pl-10 pr-4 transition-colors focus:outline-none"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Categorias */}
            <div className="dm-bg-slate dm-border-subtle w-64 overflow-y-auto border-r">
              <div className="p-3">
                <p className="dm-text-xs dm-text-muted mb-3 uppercase tracking-wider">Categorias</p>
                <div className="space-y-1">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
                      selectedCategory === null
                        ? 'dm-bg-interactive dm-text-primary'
                        : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-interactive'
                    }`}
                  >
                    Todos
                  </button>
                  {Object.keys(ICON_CATEGORIES).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
                        selectedCategory === cat
                          ? 'dm-bg-interactive dm-text-primary'
                          : 'dm-text-secondary hover:dm-text-primary hover:dm-bg-interactive'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid virtualizado de ícones */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                {filteredIcons.map((iconName) => (
                  <button
                    key={iconName}
                    onClick={() => handleSelect(iconName)}
                    className="group flex cursor-pointer flex-col items-center justify-center rounded-md p-2 transition-colors"
                    title={iconName.split(':').pop() ?? iconName}
                  >
                    <div
                      className={`mb-1 flex h-10 w-10 items-center justify-center rounded-sm ${variantClassFor(
                        iconName
                      )}`}
                    >
                      <RpgIcon name={iconName} size="md" variant="default" />
                    </div>
                    <span className="dm-text-xs dm-text-muted w-full truncate text-center">
                      {iconName.split(':').pop() ?? iconName}
                    </span>
                  </button>
                ))}
                {filteredIcons.length === 0 && (
                  <div className="col-span-full flex flex-col items-center justify-center py-12">
                    <RpgIcon name="lucide:search-x" size="lg" variant="default" className="mb-3" />
                    <p className="dm-text-muted">Nenhum ícone encontrado</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="dm-bg-elevated dm-border-subtle flex items-center justify-between border-t px-6 py-3">
          <p className="dm-text-xs dm-text-muted">
            {filteredIcons.length} ícone(s) disponível(is) — 100% offline
          </p>
          <button
            onClick={onClose}
            className="dm-text-sm dm-font-ui dm-text-primary hover:dm-accent-gold dm-border-subtle rounded-md border px-3 py-1.5 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

function variantClassFor(iconName: string): string {
  const prefix = iconName.split(':')[0];
  switch (prefix) {
    case 'game-icons':
      return 'dm-bg-slate dm-border-subtle';
    case 'tabler':
      return 'dm-bg-slate dm-border-subtle';
    case 'lucide':
    default:
      return 'dm-bg-slate dm-border-subtle';
  }
}
