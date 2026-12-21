/* ============================================================================
   DungeonMaster — Design System Showcase (Passo 04/50)
   Rota de inspeção visual acessível a partir da tela inicial. Exibe a paleta
   Dark Mode, primitivos de UI e demonstração interativa do IconPickerModal.
   ============================================================================ */

import { useState } from 'react';
import {
  Button,
  Input,
  Select,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  Drawer,
  Tooltip,
  NumberStepper,
} from '@shared/components/ui';
import { RpgIcon, IconPickerModal } from '@shared/components/icons';

export function DesignSystemShowcase() {
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="dm-bg-obsidian dm-text-primary min-h-screen p-6">
      <header className="mb-8">
        <h1 className="dm-font-display dm-text-3xl dm-text-primary mb-2">
          Design System — DungeonMaster
        </h1>
        <p className="dm-text-secondary">
          Showcase de validação visual — Paleta Dark Mode, Primitivos de UI e Motor de Iconografia
          RPG (100% offline).
        </p>
      </header>

      {/* Paleta de cores */}
      <section className="mb-8">
        <h2 className="dm-font-display dm-text-xl dm-text-primary mb-4">Paleta de Cores</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { name: 'bg-void', value: '#090A0F' },
            { name: 'bg-obsidian', value: '#11131A' },
            { name: 'bg-slate', value: '#181B24' },
            { name: 'bg-elevated', value: '#212634' },
            { name: 'bg-interactive', value: '#2B3142' },
            { name: 'accent-gold', value: '#D4AF37' },
            { name: 'accent-crimson', value: '#DC2626' },
            { name: 'accent-emerald', value: '#10B981' },
            { name: 'accent-arcane', value: '#6366F1' },
            { name: 'text-primary', value: '#F1F5F9' },
            { name: 'text-secondary', value: '#94A3B8' },
            { name: 'text-muted', value: '#64748B' },
          ].map((token) => (
            <div key={token.name} className="dm-bg-slate dm-border-subtle rounded-md border p-3">
              <div className="mb-1 flex items-center gap-2">
                <div className="h-6 w-6 rounded" style={{ backgroundColor: token.value }} />
                <span className="dm-font-mono dm-text-xs">{token.value}</span>
              </div>
              <span className="dm-text-xs dm-text-muted">{token.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Primitivos de UI */}
      <section className="mb-8">
        <h2 className="dm-font-display dm-text-xl dm-text-primary mb-4">Primitivos de UI</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Botões */}
          <Card padded>
            <CardHeader title="Botões" icon={<span className="dm-text-lg">⚔️</span>} />
            <div className="flex flex-wrap gap-2">
              <Button variant="primary-gold">Ação Primária</Button>
              <Button variant="secondary-slate">Secundário</Button>
              <Button variant="danger-crimson">Perigo</Button>
              <Button variant="ghost">Fantasma</Button>
              <Button variant="outline" loading>
                Carregando
              </Button>
              <Button variant="primary-gold" leftIcon="⚡" rightIcon="▶">
                Com Ícones
              </Button>
            </div>
          </Card>

          {/* Inputs */}
          <Card padded>
            <CardHeader title="Campos" icon={<span className="dm-text-lg">📝</span>} />
            <div className="space-y-3">
              <Input placeholder="Nome do personagem" />
              <Input placeholder="PV" suffix="PV" />
              <Input errorText="Campo obrigatório" placeholder="Com erro" />
              <Select errorText="Selecione uma opção">
                <option>D&D 5e</option>
                <option>Pathfinder</option>
                <option>Tormenta</option>
              </Select>
            </div>
          </Card>

          {/* Badges */}
          <Card padded>
            <CardHeader title="Badges" icon={<span className="dm-text-lg">🏷️</span>} />
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Padrão</Badge>
              <Badge variant="gold">Ouro</Badge>
              <Badge variant="crimson">Crítico</Badge>
              <Badge variant="emerald">Curado</Badge>
              <Badge variant="arcane">Mágico</Badge>
              <Badge variant="slate">Neutro</Badge>
            </div>
          </Card>

          {/* Número */}
          <Card padded>
            <CardHeader title="NumberStepper" icon={<span className="dm-text-lg">🎲</span>} />
            <div className="flex items-center gap-4">
              <NumberStepper value={20} onChange={() => {}} label="PV" min={0} max={100} />
              <NumberStepper value={0} onChange={() => {}} label="Iniciativa" min={-10} max={50} />
            </div>
          </Card>

          {/* Empty State */}
          <Card padded>
            <CardHeader title="Empty State" icon={<span className="dm-text-lg">📭</span>} />
            <EmptyState
              icon="🗺️"
              title="Nenhum mapa carregado"
              description="Clique em 'Abrir Live' para começar a transmitir sua mesa."
              action={
                <Button variant="primary-gold" size="sm">
                  Novo Mapa
                </Button>
              }
            />
          </Card>

          {/* Modal / Drawer */}
          <Card padded>
            <CardHeader title="Overlays" icon={<span className="dm-text-lg">🪟</span>} />
            <div className="space-y-2">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
                Abrir Modal
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
                Abrir Drawer
              </Button>
              <Tooltip content="Abre seletor de ícones" keyboardShortcut="Ctrl+I">
                <Button variant="outline" size="sm" onClick={() => setIconPickerOpen(true)}>
                  Ícones RPG
                </Button>
              </Tooltip>
            </div>
          </Card>
        </div>
      </section>

      {/* Motor de Iconografia */}
      <section className="mb-8">
        <h2 className="dm-font-display dm-text-xl dm-text-primary mb-4">
          Motor de Iconografia RPG
        </h2>
        <div className="dm-bg-slate dm-border-subtle rounded-lg border p-6">
          <div className="mb-4 flex items-center gap-4">
            <span className="dm-text-secondary">Ícone selecionado:</span>
            {selectedIcon ? (
              <div className="flex items-center gap-2">
                <RpgIcon name={selectedIcon} size="lg" variant="glow-gold" />
                <span className="dm-font-mono dm-text-xs">{selectedIcon}</span>
              </div>
            ) : (
              <span className="dm-text-muted">Nenhum</span>
            )}
          </div>
          <Button variant="primary-gold" onClick={() => setIconPickerOpen(true)} leftIcon="🎨">
            Abrir Seletor de Ícones
          </Button>
        </div>
      </section>

      {/* Modais de demonstração */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Modal de Demonstração">
        <p className="dm-text-secondary">
          Este é um Modal com backdrop blur, animação de entrada e fechamento via tecla{' '}
          <kbd className="dm-bg-slate dm-border-subtle rounded border px-1">Esc</kbd>.
        </p>
      </Modal>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Painel Lateral">
        <p className="dm-text-secondary">
          Este é um Drawer (painel lateral) com animação de slide e fechamento via tecla{' '}
          <kbd className="dm-bg-slate dm-border-subtle rounded border px-1">Esc</kbd>.
        </p>
      </Drawer>

      <IconPickerModal
        open={iconPickerOpen}
        onClose={() => setIconPickerOpen(false)}
        onSelect={setSelectedIcon}
      />
    </div>
  );
}
