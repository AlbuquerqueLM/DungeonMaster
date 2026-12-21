/* ============================================================================
   DungeonMaster — Campaign IPC Client (Passo 07/50)
   Wrapper tipado para comandos IPC de campanha via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateCampaignCommand,
  CreateCampaignResponse,
  DeleteCampaignCommand,
  GetCampaignResponse,
  ListCampaignsResponse,
  TouchCampaignAccessCommand,
  UpdateCampaignCommand,
} from './types';

type InvokeArgs = Record<string, unknown>;

export async function createCampaign(
  input: CreateCampaignCommand
): Promise<CreateCampaignResponse> {
  return invoke<CreateCampaignResponse>('create_campaign', input as unknown as InvokeArgs);
}

export async function listCampaigns(): Promise<ListCampaignsResponse> {
  return invoke<ListCampaignsResponse>('list_campaigns', {});
}

export async function getCampaignById(id: string): Promise<GetCampaignResponse> {
  return invoke<GetCampaignResponse>('get_campaign_by_id', { id } as InvokeArgs);
}

export async function updateCampaign(
  id: string,
  input: UpdateCampaignCommand
): Promise<CreateCampaignResponse> {
  return invoke<CreateCampaignResponse>('update_campaign', {
    id,
    ...input,
  } as unknown as InvokeArgs);
}

export async function deleteCampaign(input: DeleteCampaignCommand): Promise<void> {
  return invoke<void>('delete_campaign', input as unknown as InvokeArgs);
}

export async function touchCampaignAccess(input: TouchCampaignAccessCommand): Promise<void> {
  return invoke<void>('touch_campaign_access', input as unknown as InvokeArgs);
}
