/* ============================================================================
   DungeonMaster — Mapa de NPCs Barrel (Passo 21/50)
   ============================================================================ */

export type {
  Npc,
  NpcSummary,
  NpcDetails,
  NpcHomeLocation,
  LinkedNpcQuest,
  DialogueQaEntry,
  NpcDisposition,
  NpcStatus,
  NPC_DISPOSITIONS,
  NPC_STATUSES,
  CreateNpcCommand,
  UpdateNpcCommand,
  DeleteNpcCommand,
  GetNpcCommand,
  GetNpcDetailsCommand,
  CreateNpcResponse,
  GetNpcResponse,
  ListNpcsResponse,
  UpdateNpcResponse,
  GetNpcDetailsResponse,
  DeleteNpcResponse,
  ListNpcsFilters,
  DmError,
  NpcTab,
  NPC_TABS,
} from './types';

export { listNpcs, getNpc, createNpc, updateNpc, deleteNpc, getNpcDetails } from './ipc';

export { useNpcStore } from './store';

export { NpcCatalog, NpcDossier, NpcCreateModal, NpcsWikiPage } from './components';
