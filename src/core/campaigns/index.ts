/* ============================================================================
   DungeonMaster — Campaigns Module Barrel (Passo 07/50)
   ============================================================================ */

export type {
  Campaign,
  CampaignSummary,
  CampaignDashboardDto,
  RecentActivityDto,
  ActiveQuestDto,
  ActiveBattleDto,
  CurrentMapDto,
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
  SaveScratchpadCommand,
  SaveScratchpadResponse,
  SaveSessionChecklistCommand,
  SystemHealthDto,
  SystemInfoDto,
  DashboardSummaryDto,
} from './types';

export {
  createCampaign,
  listCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  touchCampaignAccess,
  getCampaignDashboard,
  saveCampaignScratchpad,
  saveSessionChecklist,
  getSystemHealth,
} from './ipc';
export { useCampaignStore } from './store';
