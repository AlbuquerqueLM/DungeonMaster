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

/* --------------------------------------------------------------------------  
   Stat Blocks Compactos de NPC / Monstro (Passo 43/50)
   Modelos polimórficos por sistema de RPG para instanciação rápida em combate.
   -------------------------------------------------------------------------- */

export type NpcImportanceCategory = 'MENOR' | 'IMPORTANTE' | 'MESTRE';

export const NPC_IMPORTANCE_CATEGORIES: Record<
  NpcImportanceCategory,
  { label: string; fatigueBoxes: number }
> = {
  MENOR: { label: 'Menor', fatigueBoxes: 3 },
  IMPORTANTE: { label: 'Importante', fatigueBoxes: 5 },
  MESTRE: { label: 'Mestre', fatigueBoxes: 10 },
};

export interface Add2eStatBlockDto {
  ac: number;
  hit_dice: string; // ex: "3+2"
  hp_max: number;
  hp_current: number;
  thac0: number;
  no_of_attacks: number;
  damage_per_attack: string; // ex: "1d6+1"
  special_attacks?: string;
  special_defenses?: string;
  magic_resistance?: number; // %
  size?: string; // P/M/G/E/I
  morale?: number; // 2-20
  movement?: string;
  xp_value?: number;
}

export interface HuntersHuntedStatBlockDto {
  physical_dots: number; // 1-5
  social_dots: number; // 1-5
  mental_dots: number; // 1-5
  vitality_boxes: number; // 7 níveis
  willpower_permanent: number;
  willpower_temporary: number;
  true_faith: number;
  numina_levels?: string;
  combat_attacks?: string;
  combat_defenses?: string;
  frenzy_limit?: number;
  rotschreck_limit?: number;
}

export interface AvatarLegendsStatBlockDto {
  importance: NpcImportanceCategory;
  principle: string; // Princípio Único
  balance: number; // -3 a +3
  fatigue_boxes: number; // 3/5/10
  available_conditions: string[];
  combat_techniques: string[];
}

export type NpcStatBlockTemplateDto =
  | { kind: 'ADD_2E'; data: Add2eStatBlockDto }
  | { kind: 'HUNTERS_HUNTED'; data: HuntersHuntedStatBlockDto }
  | { kind: 'AVATAR_LEGENDS'; data: AvatarLegendsStatBlockDto };

export interface GetNpcStatBlockTemplateCommandDto {
  npc_id: string;
}

export interface GetNpcStatBlockTemplateResponseDto {
  npc_id: string;
  system_type: string;
  template: NpcStatBlockTemplateDto;
}

export interface SpawnNpcIntoActiveBattleCommandDto {
  campaign_id: string;
  npc_id: string;
  quantity: number;
}

export interface SpawnNpcIntoActiveBattleResponseDto {
  success: boolean;
  spawned_count: number;
  combatant_ids: string[];
  message: string;
}

/* --------------------------------------------------------------------------  
   Resultado do parser de stat block em texto bruto.
   -------------------------------------------------------------------------- */

export interface ParsedStatBlock {
  system_type: 'ADD_2E' | 'HUNTERS_HUNTED' | 'AVATAR_LEGENDS';
  fields: Record<string, string | number | boolean>;
  confidence: number; // 0-100
  unrecognized: string[];
}
