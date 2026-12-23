/* ============================================================================
   DungeonMaster — CampaignCard (Passo 07/50)
   Card individual de campanha exibido no hub de campanhas.
   ============================================================================ */

import { Badge, Button } from '@shared/components/ui';
import { RpgIcon } from '@shared/components/icons';
import { CampaignSummary } from '@core/campaigns';
import { ExportDmpackButton } from '@modules/pack_manager';

interface CampaignCardProps {
  campaign: CampaignSummary;
  isActive: boolean;
  onSelect: (campaign: CampaignSummary) => void;
  onEdit: (campaign: CampaignSummary) => void;
  onDelete: (campaign: CampaignSummary) => void;
  onExport: (campaign: CampaignSummary) => void;
}

const SYSTEM_LABELS: Record<string, string> = {
  ADD_2E: 'D&D 2E',
  HUNTERS_HUNTED: 'Caçadores Caçados',
  AVATAR_LEGENDS: 'Avatar Legends',
};

export function CampaignCard({
  campaign,
  isActive,
  onSelect,
  onEdit,
  onDelete,
  onExport,
}: CampaignCardProps) {
  return (
    <div
      className={[
        'dm-bg-slate dm-border hover:dm-shadow-lg rounded-lg p-5 transition-all duration-200',
        isActive
          ? 'dm-border-gold dm-shadow-glow-gold'
          : 'dm-border-subtle hover:dm-border-accent-gold',
      ].join(' ')}
      onClick={() => onSelect(campaign)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSelect(campaign);
      }}
    >
      <div className="flex h-full flex-col">
        {/* Capa da campanha */}
        <div className="dm-bg-obsidian dm-border-subtle relative mb-3 aspect-video w-full overflow-hidden rounded-md border">
          {campaign.cover_image_path ? (
            <img
              src={`dm-media://localhost/campaigns/${campaign.cover_image_path.split('/').pop()}`}
              alt={campaign.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="dm-bg-obsidian dm-border-subtle flex h-full w-full items-center justify-center border">
              <RpgIcon name="game-icons:castle" size="lg" variant="default" />
            </div>
          )}
          <Badge variant="gold" className="absolute left-2 top-2">
            {SYSTEM_LABELS[campaign.system_type] ?? campaign.system_type}
          </Badge>
          {isActive && (
            <Badge variant="emerald" className="absolute right-2 top-2 animate-pulse">
              ATIVA
            </Badge>
          )}
        </div>

        {/* Informações */}
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="dm-font-display dm-text-lg dm-text-primary truncate">{campaign.name}</h3>
            <Badge variant="slate" className="dm-text-xs">
              {campaign.narrator}
            </Badge>
          </div>
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="slate" className="dm-text-xs">
              {campaign.total_sheets} fichas
            </Badge>
            <Badge variant="slate" className="dm-text-xs">
              {campaign.total_npcs} NPCs
            </Badge>
            <Badge variant="slate" className="dm-text-xs">
              {campaign.total_quests} missões
            </Badge>
            <Badge variant="slate" className="dm-text-xs">
              {campaign.total_locations} lugares
            </Badge>
          </div>
          <p className="dm-text-xs dm-text-muted mb-4 truncate">
            Última sessão: {new Date(campaign.updated_at).toLocaleDateString('pt-BR')}
          </p>
        </div>

        {/* Ações */}
        <div className="flex justify-end gap-2">
          <ExportDmpackButton
            campaignId={campaign.id}
            campaignName={campaign.name}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(campaign);
            }}
          >
            Editar
          </Button>
          <Button
            variant="danger-crimson"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(campaign);
            }}
          >
            Excluir
          </Button>
        </div>
      </div>
    </div>
  );
}
