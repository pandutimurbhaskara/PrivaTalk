import {
  LLAMA3_2_1B_SPINQUANT,
  QWEN3_0_6B_QUANTIZED,
  SMOLLM2_1_135M_QUANTIZED,
  SMOLLM2_1_360M_QUANTIZED,
} from 'react-native-executorch';
import { mmkv } from './storage';

// ─── Model registry ───────────────────────────────────────────────────────────

export type LLMModelConfig = {
  modelName: string;
  modelSource: string;
  tokenizerSource: string;
  tokenizerConfigSource: string;
};

export const ALL_LLM_MODELS: LLMModelConfig[] = [
  SMOLLM2_1_135M_QUANTIZED as LLMModelConfig,
  SMOLLM2_1_360M_QUANTIZED as LLMModelConfig,
  QWEN3_0_6B_QUANTIZED as LLMModelConfig,
  LLAMA3_2_1B_SPINQUANT as LLMModelConfig,
];

export const LLM_MODEL_LABELS: Record<string, string> = {
  'smollm2.1-135m-quantized': 'SmolLM2 135M',
  'smollm2.1-360m-quantized': 'SmolLM2 360M',
  'qwen3-0.6b-quantized': 'Qwen3 0.6B',
  'llama-3.2-1b-spinquant': 'Llama 3.2 1B',
};

export function getLLMModelConfig(modelName: string): LLMModelConfig | null {
  return ALL_LLM_MODELS.find((m) => m.modelName === modelName) ?? null;
}

export function getDownloadedLLMModels(): LLMModelConfig[] {
  try {
    const raw = mmkv.getString('llm_downloaded_models');
    const names: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    return names
      .map((n) => getLLMModelConfig(n))
      .filter((m): m is LLMModelConfig => m !== null);
  } catch {
    return [];
  }
}

// ─── Conversation types ───────────────────────────────────────────────────────

export type StoredMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type Conversation = {
  id: string;
  title: string;
  modelName: string;
  createdAt: number;
  lastMessageAt: number;
  preview: string;
  messages: StoredMessage[];
};

// ─── MMKV store ───────────────────────────────────────────────────────────────

const CONV_KEY = 'conversations';

export function loadConversations(): Conversation[] {
  try {
    const raw = mmkv.getString(CONV_KEY);
    return raw ? (JSON.parse(raw) as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function loadConversation(id: string): Conversation | null {
  return loadConversations().find((c) => c.id === id) ?? null;
}

export function upsertConversation(conversation: Conversation) {
  const all = loadConversations();
  const idx = all.findIndex((c) => c.id === conversation.id);
  if (idx >= 0) {
    all[idx] = conversation;
  } else {
    all.unshift(conversation);
  }
  mmkv.set(CONV_KEY, JSON.stringify(all));
}

export function deleteConversation(id: string) {
  const all = loadConversations().filter((c) => c.id !== id);
  mmkv.set(CONV_KEY, JSON.stringify(all));
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function buildConversation(
  id: string,
  modelName: string,
  messages: StoredMessage[],
  existingCreatedAt?: number
): Conversation {
  const firstUser = messages.find((m) => m.role === 'user');
  const title = (firstUser?.content ?? 'New Chat').slice(0, 40);
  const last = messages[messages.length - 1];
  return {
    id,
    title,
    modelName,
    createdAt: existingCreatedAt ?? Date.now(),
    lastMessageAt: Date.now(),
    preview: (last?.content ?? '').slice(0, 80),
    messages,
  };
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
