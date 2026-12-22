/* ============================================================================
   DungeonMaster — IPC Client de Missões (Quests) (Passo 13/50)
   Wrapper tipado para comandos IPC de missões via Tauri invoke.
   ============================================================================ */

import { invoke } from '@tauri-apps/api/core';
import type {
  CreateQuestCommand,
  CreateQuestResponse,
  DeleteQuestCommand,
  GetQuestResponse,
  ListQuestsFilters,
  ListQuestsResponse,
  MoveReorderQuestCommand,
  MoveReorderQuestResponse,
  QuestDetailResponse,
  QuickCreateQuestCommand,
  QuickCreateQuestResponse,
  ResolveQuestOutcomeCommand,
  ResolveQuestOutcomeResponse,
  UpdateQuestCommand,
  UpdateQuestDetailsCommand,
  UpdateQuestDetailsResponse,
} from './types';

type InvokeArgs = Record<string, unknown>;

export async function listQuests(
  campaignId: string,
  filters?: ListQuestsFilters
): Promise<ListQuestsResponse> {
  return invoke<ListQuestsResponse>('list_quests', {
    campaign_id: campaignId,
    filters: filters ?? {},
  } as unknown as InvokeArgs);
}

export async function getQuest(id: string): Promise<GetQuestResponse> {
  return invoke<GetQuestResponse>('get_quest', {
    id,
  } as unknown as InvokeArgs);
}

export async function createQuest(input: CreateQuestCommand): Promise<CreateQuestResponse> {
  return invoke<CreateQuestResponse>('create_quest', input as unknown as InvokeArgs);
}

export async function updateQuest(input: UpdateQuestCommand): Promise<GetQuestResponse> {
  return invoke<GetQuestResponse>('update_quest', input as unknown as InvokeArgs);
}

export async function moveAndReorderQuest(
  input: MoveReorderQuestCommand
): Promise<MoveReorderQuestResponse> {
  return invoke<MoveReorderQuestResponse>('move_and_reorder_quest', input as unknown as InvokeArgs);
}

export async function quickCreateQuest(
  input: QuickCreateQuestCommand
): Promise<QuickCreateQuestResponse> {
  return invoke<QuickCreateQuestResponse>('quick_create_quest', input as unknown as InvokeArgs);
}

export async function deleteQuest(input: DeleteQuestCommand): Promise<void> {
  return invoke<void>('delete_quest', input as unknown as InvokeArgs);
}

export async function getQuestDetails(id: string): Promise<QuestDetailResponse> {
  return invoke<QuestDetailResponse>('get_quest_details', {
    id,
  } as unknown as InvokeArgs);
}

export async function updateQuestDetails(
  input: UpdateQuestDetailsCommand
): Promise<UpdateQuestDetailsResponse> {
  return invoke<UpdateQuestDetailsResponse>('update_quest_details', input as unknown as InvokeArgs);
}

export async function resolveQuestOutcome(
  input: ResolveQuestOutcomeCommand
): Promise<ResolveQuestOutcomeResponse> {
  return invoke<ResolveQuestOutcomeResponse>(
    'resolve_quest_outcome',
    input as unknown as InvokeArgs
  );
}
