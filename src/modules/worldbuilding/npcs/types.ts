/* ============================================================================
   DungeonMaster — Tipos de NPCs (Passo 21/50)
   Contratos TypeScript espelhando o backend Rust da Wiki de Personagens
   Não-Jogadores com Q&A de diálogos e vínculo bidirecional com Lugares.
   ============================================================================ */

/* --------------------------------------------------------------------------  
   Disposição do NPC em relação à party.
   -------------------------------------------------------------------------- */

export type NpcDisposition = 'ALLY' | 'NEUTRAL' | 'HOSTIL' | 'UNKNOWN';

export const NPC_DISPOSITIONS: Record<NpcDisposition, { label: string; color: string }> = {
  ALLY: { label: 'Aliado', color: '#10B981' },
  NEUTRAL: { label: 'Neutro', color: '#F59E0B' },
  HOSTIL: { label: 'Hostil', color: '#DC2626' },
  UNKNOWN: { label: 'Desconhecido', color: '#9CA3AF' },
};

/* --------------------------------------------------------------------------  
   Status do NPC na campanha.
   -------------------------------------------------------------------------- */

export type NpcStatus = 'alive' | 'dead' | 'missing' | 'captured';

export const NPC_STATUSES: Record<NpcStatus, { label: string; color: string }> = {
  alive: { label: 'Vivo', color: '#10B981' },
  dead: { label: 'Morto', color: '#DC2626' },
  missing: { label: 'Desaparecido', color: '#F59E0B' },
  captured: { label: 'Preso', color: '#6366F1' },
};

/* --------------------------------------------------------------------------  
   Entrada de Pergunta & Resposta do roteiro de diálogos.
   -------------------------------------------------------------------------- */

export interface DialogueQaEntry {
  id: string;
  question: string;
  answer: string;
  topic: string | null;
  reveal_condition: string | null;
  revealed: boolean;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   NPC residente hidratado (resumo para listagem no catálogo).
   -------------------------------------------------------------------------- */

export interface NpcSummary {
  id: string;
  campaign_id: string;
  name: string;
  role_or_title: string | null;
  faction: string | null;
  disposition: NpcDisposition;
  status: NpcStatus;
  portrait_path: string | null;
  token_path: string | null;
  home_location_id: string | null;
  home_location_name: string | null;
  dialogue_qa_count: number;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Entidade pura de domínio: um NPC da campanha.
   -------------------------------------------------------------------------- */

export interface Npc {
  id: string;
  campaign_id: string;
  name: string;
  role_or_title: string | null;
  faction: string | null;
  disposition: NpcDisposition;
  status: NpcStatus;
  portrait_path: string | null;
  token_path: string | null;
  home_location_id: string | null;
  voice_and_mannerisms: string | null;
  appearance_summary: string | null;
  personality_traits: string | null;
  motivations: string | null;
  dialogue_qa_json: string;
  system_data_json: string;
  gm_secret_notes: string | null;
  created_at: string;
  updated_at: string;
}

/* --------------------------------------------------------------------------  
   Local onde o NPC mora (hidratação parcial do lugar).
   -------------------------------------------------------------------------- */

export interface NpcHomeLocation {
  id: string;
  name: string;
  location_type: string;
}

/* --------------------------------------------------------------------------  
   Missão vinculada a um NPC.
   -------------------------------------------------------------------------- */

export interface LinkedNpcQuest {
  id: string;
  title: string;
  status: string;
}

/* --------------------------------------------------------------------------  
   Perfil completo do NPC (hidratado para o dossiê de interpretação).
   -------------------------------------------------------------------------- */

export interface NpcDetails {
  npc: Npc;
  home_location: NpcHomeLocation | null;
  linked_quests: LinkedNpcQuest[];
  dialogue_qa: DialogueQaEntry[];
}

/* --------------------------------------------------------------------------  
   Comandos de entrada via IPC.
   -------------------------------------------------------------------------- */

export interface CreateNpcCommand {
  campaign_id: string;
  name: string;
  role_or_title?: string;
  faction?: string;
  disposition?: NpcDisposition;
  status?: NpcStatus;
  portrait_path?: string;
  token_path?: string;
  home_location_id?: string;
  voice_and_mannerisms?: string;
  appearance_summary?: string;
  personality_traits?: string;
  motivations?: string;
  dialogue_qa_json?: string;
  system_data_json?: string;
  gm_secret_notes?: string;
}

export interface UpdateNpcCommand {
  id: string;
  name?: string;
  role_or_title?: string | null;
  faction?: string | null;
  disposition?: NpcDisposition;
  status?: NpcStatus;
  portrait_path?: string | null;
  token_path?: string | null;
  home_location_id?: string | null;
  voice_and_mannerisms?: string | null;
  appearance_summary?: string | null;
  personality_traits?: string | null;
  motivations?: string | null;
  dialogue_qa_json?: string;
  system_data_json?: string;
  gm_secret_notes?: string | null;
}

export interface DeleteNpcCommand {
  id: string;
}

export interface GetNpcCommand {
  id: string;
}

export interface GetNpcDetailsCommand {
  npc_id: string;
}

/* --------------------------------------------------------------------------  
   Respostas via IPC.
   -------------------------------------------------------------------------- */

export interface CreateNpcResponse {
  npc: Npc;
}

export interface GetNpcResponse {
  npc: Npc;
}

export interface ListNpcsResponse {
  npcs: NpcSummary[];
}

export interface UpdateNpcResponse {
  npc: Npc;
}

export interface GetNpcDetailsResponse {
  details: NpcDetails;
}

export interface DeleteNpcResponse {
  id: string;
  success: boolean;
}

/* --------------------------------------------------------------------------  
   Filtros de listagem de NPCs.
   -------------------------------------------------------------------------- */

export interface ListNpcsFilters {
  disposition?: NpcDisposition;
  status?: NpcStatus;
  home_location_id?: string;
  query?: string;
}

/* --------------------------------------------------------------------------  
   Erro de domínio.
   -------------------------------------------------------------------------- */

export interface DmError {
  code: string;
  message: string;
}

/* --------------------------------------------------------------------------  
   Abas da página de NPC.
   -------------------------------------------------------------------------- */

export type NpcTab = 'identidade' | 'dialogo' | 'combate';

export const NPC_TABS: Record<NpcTab, { label: string; icon: string }> = {
  identidade: { label: 'Identidade', icon: 'game-icons:id-card' },
  dialogo: { label: 'Diálogo Q&A', icon: 'game-icons:bubble-comment' },
  combate: { label: 'Combate', icon: 'game-icons:crossed-swords' },
};
