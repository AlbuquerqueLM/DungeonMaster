/* ============================================================================
   DungeonMaster — CampaignFormModal (Passo 07/50)
   Modal de criação e edição de campanha com seletor de sistema de RPG
   e upload de imagem de capa com cropper.
   ============================================================================ */

import { useState } from 'react';
import { Button, Input, Modal } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { CampaignSummary, SystemType } from '@core/campaigns';
import { createCampaign, updateCampaign } from '@core/campaigns';

const SYSTEM_CONFIGS: Record<
  SystemType,
  { label: string; description: string; icon: string; color: string }
> = {
  ADD_2E: {
    label: 'D&D 2E',
    description:
      'Advanced Dungeons & Dragons 2ª Edição — PV, THAC0, CA Descendente e jogadas de proteção clássicas.',
    icon: 'game-icons:d20',
    color: '#D4AF37',
  },
  HUNTERS_HUNTED: {
    label: 'Caçadores Caçados',
    description: 'Vampiro: A Máscara V1–V3 — Vitalidade escalonada, Força de Vontade e Humanidade.',
    icon: 'game-icons:blood-drop',
    color: '#DC2626',
  },
  AVATAR_LEGENDS: {
    label: 'Avatar Legends',
    description:
      'Avatar Legends: The Roleplaying Game — Fadiga, Condições Emocionais e Equilíbrio de Princípios.',
    icon: 'game-icons:yin-yang',
    color: '#10B981',
  },
};

interface CampaignFormModalProps {
  open: boolean;
  onClose: () => void;
  campaign: CampaignSummary | null;
  onSave: (campaign: CampaignSummary) => void;
}

export function CampaignFormModal({ open, onClose, campaign, onSave }: CampaignFormModalProps) {
  const [name, setName] = useState(campaign?.name ?? '');
  const [narrator, setNarrator] = useState(campaign?.narrator ?? '');
  const [systemType, setSystemType] = useState<SystemType>(
    (campaign?.system_type as SystemType) ?? 'ADD_2E'
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(
    campaign?.cover_image_path ?? null
  );
  const isEditing = !!campaign;

  const handleImageChange = (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev: ProgressEvent<FileReader>) => {
      setImagePreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!name.trim() || !narrator.trim()) {
      alert('Nome e narrador são obrigatórios.');
      return;
    }

    let imageBytes: Uint8Array | null = null;
    if (imageFile) {
      const arrayBuffer = await imageFile.arrayBuffer();
      imageBytes = new Uint8Array(arrayBuffer);
    }

    const input = {
      name: name.trim(),
      narrator: narrator.trim(),
      system_type: systemType,
      cover_image_path: campaign?.cover_image_path ?? null,
      image_bytes: imageBytes,
      crop: null, // Em produção, viria de um cropper real
    };

    try {
      if (isEditing && campaign) {
        await updateCampaign(campaign.id, {
          name: input.name,
          narrator: input.narrator,
          cover_image_path: input.cover_image_path,
          image_bytes: input.image_bytes,
          crop: input.crop,
        });
      } else {
        await createCampaign(input);
      }
      onClose();
      // Notifica o pai sobre a mudança
      onSave(
        campaign ||
          ({
            id: '',
            name: input.name,
            narrator: input.narrator,
            system_type: input.system_type,
            cover_image_path: input.cover_image_path,
            active_battle_id: null,
            settings_json: '{}',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as unknown as CampaignSummary)
      );
    } catch (err) {
      alert(`Erro ao salvar campanha: ${(err as Error).message}`);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Campanha' : 'Nova Campanha'}
      size="lg"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Nome da Campanha */}
          <div className="flex flex-col gap-2">
            <label className="dm-text-sm dm-font-ui dm-text-secondary">Nome da Campanha</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Campanha dos Reinos Perdidos"
            />
          </div>

          {/* Narrador */}
          <div className="flex flex-col gap-2">
            <label className="dm-text-sm dm-font-ui dm-text-secondary">Narrador / Mestre</label>
            <Input
              value={narrator}
              onChange={(e) => setNarrator(e.target.value)}
              placeholder="Seu nome aqui"
            />
          </div>

          {/* Sistema de RPG */}
          <div className="flex flex-col gap-2">
            <label className="dm-text-sm dm-font-ui dm-text-secondary">Sistema de Regras</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(SYSTEM_CONFIGS).map(([key, config]) => {
                const isSelected = systemType === (key as SystemType);
                return (
                  <button
                    key={key}
                    onClick={() => setSystemType(key as SystemType)}
                    className={[
                      'flex flex-col items-center gap-2 rounded-lg border p-3 transition-all duration-200',
                      isSelected
                        ? `dm-bg-${config.color === '#D4AF37' ? 'gold' : config.color === '#DC2626' ? 'crimson' : 'emerald'}/10 dm-border-${config.color === '#D4AF37' ? 'gold' : config.color === '#DC2626' ? 'crimson' : 'emerald'}/30 dm-text-${config.color === '#D4AF37' ? 'accent-gold' : config.color === '#DC2626' ? 'crimson' : 'emerald'} dm-shadow-glow-${config.color === '#D4AF37' ? 'gold' : config.color === '#DC2626' ? 'crimson' : 'arcane'}`
                        : 'dm-bg-surface dm-border-subtle dm-text-muted hover:dm-border-accent-gold',
                    ].join(' ')}
                  >
                    <RpgIcon name={config.icon} size="lg" variant="default" />
                    <span className="dm-text-xs dm-font-display dm-text-primary font-bold">
                      {config.label}
                    </span>
                    <span className="dm-text-[10px] dm-text-muted">{config.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Upload de Imagem de Capa */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <label className="dm-text-sm dm-font-ui dm-text-secondary">Capa da Campanha</label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*';
                input.onchange = handleImageChange;
                input.click();
              }}
            >
              Enviar Imagem
            </Button>
          </div>

          {imagePreview ? (
            <div className="dm-bg-obsidian dm-border-subtle relative aspect-video w-full overflow-hidden rounded-lg border">
              <img
                src={imagePreview}
                alt="Pré-visualização da capa"
                className="h-full w-full object-cover"
              />
              {imageFile && (
                <Button
                  variant="danger-crimson"
                  size="sm"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="absolute right-2 top-2"
                >
                  Remover
                </Button>
              )}
            </div>
          ) : (
            <div className="dm-bg-surface dm-border-subtle flex aspect-video w-full items-center justify-center rounded-lg border border-dashed p-4 text-center">
              <RpgIcon name="game-icons:image" size="lg" variant="default" />
              <p className="dm-text-sm dm-text-muted mt-2">
                Nenhuma imagem selecionada. Usará capa padrão do sistema.
              </p>
            </div>
          )}
        </div>

        {/* Aviso de edição */}
        {isEditing && campaign && (
          <div className="dm-bg-crimson/10 dm-border-crimson/20 border-crimson/50 rounded-md border p-3">
            <div className="flex items-center gap-2">
              <RpgIcon name="game-icons:lock" size="sm" variant="default" />
              <span className="dm-text-sm dm-text-crimson">
                Sistema de regras bloqueado na edição. Para alterar, crie uma nova campanha.
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="primary-gold" onClick={handleSave}>
          {isEditing ? 'Salvar Alterações' : 'Criar Campanha'}
        </Button>
      </div>
    </Modal>
  );
}
