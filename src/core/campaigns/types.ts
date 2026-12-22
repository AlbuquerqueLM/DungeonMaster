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

/// Resumo da campanha para o dashboard.
export interface CampaignDashboardDto {
  id: string;
  name: string;
  narrator: string;
  system_type: SystemType;
  cover_image_path: string | null;
  sheets_count: number;
  npcs_count: number;
  locations_count: number;
  quests_active_count: number;
  quests_completed_count: number;
  maps_count: number;
  grids_count: number;
  battles_count: number;
}

/// Atividade recente unificada (fichas, NPCs, lugares, missões, narrações).
export interface RecentActivityDto {
  id: string;
  name: string;
  entity_type: string;
  updated_at: string;
}

/// Missão ativa para o dashboard.
export interface ActiveQuestDto {
  id: string;
  title: string;
  status: string;
  priority: number;
}

/// Batalha ativa no dashboard.
export interface ActiveBattleDto {
  id: string;
  name: string;
  current_round: number;
  combatants_count: number;
}

/// Mapa atual da party no dashboard.
export interface CurrentMapDto {
  id: string;
  name: string;
  map_type: string;
  image_path: string | null;
}

/// Resposta do dashboard com telemetria da campanha.
export interface DashboardSummaryDto {
  campaign: CampaignDashboardDto;
  recent_recent: RecentActivityDto[];
  active_quests: ActiveQuestDto[];
  active_battle: ActiveBattleDto | null;
  current_map: CurrentMapDto | null;
}

/// Comando de scratchpad (anotações do mestre).
export interface SaveScratchpadCommand {
  campaign_id: string;
  content_markdown: string;
}

/// Comando de checklist de sessão.
export interface SaveSessionChecklistCommand {
  campaign_id: string;
  checklist_json: string;
}

/// Resposta de scratchpad salvo.
export interface SaveScratchpadResponse {
  campaign_id: string;
  saved_at: string;
}

/// Telemetria de saúde do sistema (CPU, memória, disco, uptime, conexões).
export interface SystemHealthDto {
  ok: boolean;
  data: SystemInfoDto;
}

/// Informações de saúde do sistema anfitrião.
export interface SystemInfoDto {
  app_version: string;
  os_arch: string;
  os_family: string;
  available_memory_mb: number;
  tokio_runtime: boolean;
  app_data_path: string;
  db_path: string;
  sqlite_wal_mode: boolean;
  last_migration_version: string | null;
  db_size_bytes: number;
}
