export { ipcClient } from './ipcClient';
export type { InvokeArgs } from './ipcClient';
export { IPC_CMD_SYSTEM_HEALTH, APP_NAME, APP_VERSION } from './constants';
export { DmError } from './error';
export type { AppErrorDto } from './error';
export { useCampaignStore } from './campaigns/store';
export type {
  Campaign,
  CampaignSummary,
  CreateCampaignCommand,
  UpdateCampaignCommand,
  DeleteCampaignCommand,
  TouchCampaignAccessCommand,
} from './campaigns/types';
export {
  createCampaign,
  listCampaigns,
  getCampaignById,
  updateCampaign,
  deleteCampaign,
  touchCampaignAccess,
} from './campaigns/ipc';
