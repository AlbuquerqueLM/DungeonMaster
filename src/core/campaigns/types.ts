/* ============================================================================
   DungeonMaster — Campaign Types (Passo 07/50)
   Tipos TypeScript para campanhas, espelhando o backend Rust.
   ============================================================================ */

export type SystemType = 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS';

export interface Campaign {
  id: string;
  name: string;
  narrator: string;
  system_type: SystemType;
  cover_image_path: string | null;
  active_battle_id: string | null;
  settings_json: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignSummary {
  id: string;
  name: string;
  narrator: string;
  system_type: SystemType;
  cover_image_path: string | null;
  updated_at: string;
  total_sheets: number;
  total_npcs: number;
  total_quests: number;
  total_locations: number;
}

export interface CreateCampaignInput {
  name: string;
  narrator: string;
  system_type: SystemType;
  cover_image_path: string | null;
}

export interface UpdateCampaignInput {
  name?: string;
  narrator?: string;
  cover_image_path?: string | null;
  settings_json?: string;
}

export interface CreateCampaignCommand {
  name: string;
  narrator: string;
  system_type: SystemType;
  cover_image_path: string | null;
  image_bytes: Uint8Array | null;
  crop: { x: number; y: number; width: number; height: number } | null;
}

export interface UpdateCampaignCommand {
  name?: string;
  narrator?: string;
  cover_image_path?: string | null;
  settings_json?: string;
  image_bytes: Uint8Array | null;
  crop: { x: number; y: number; width: number; height: number } | null;
}

export interface DeleteCampaignCommand {
  id: string;
  confirmation_name: string;
}

export interface TouchCampaignAccessCommand {
  id: string;
}

export interface CreateCampaignResponse {
  campaign: Campaign;
}

export interface ListCampaignsResponse {
  campaigns: CampaignSummary[];
}

export interface GetCampaignResponse {
  campaign: Campaign;
}

export interface CampaignError {
  code: string;
  message: string;
}
