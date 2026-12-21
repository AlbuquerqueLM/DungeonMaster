/* ============================================================================
   DungeonMaster — Campaigns Module Barrel (Passo 07/50)
   ============================================================================ */

export type {
  Campaign,
  CampaignSummary,
  CreateCampaignInput,
  UpdateCampaignInput,
  CreateCampaignCommand,
  UpdateCampaignCommand,
  DeleteCampaignCommand,
  TouchCampaignAccessCommand,
  CreateCampaignResponse,
  ListCampaignsResponse,
  GetCampaignResponse,
  CampaignError,
  SystemType,
} from './types';

export {
  createCampaign,
  listCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  touchCampaignAccess,
} from './ipc';
export { useCampaignStore } from './store';
