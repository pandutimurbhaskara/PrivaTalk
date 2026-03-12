import {
  WHISPER_BASE,
  WHISPER_BASE_EN,
  WHISPER_BASE_EN_QUANTIZED,
  WHISPER_SMALL_EN_QUANTIZED,
  WHISPER_TINY,
  WHISPER_TINY_EN,
  WHISPER_TINY_EN_QUANTIZED,
  type SpeechToTextModelConfig,
} from 'react-native-executorch';
import { mmkv } from './storage';

export const ALL_STT_MODELS: SpeechToTextModelConfig[] = [
  WHISPER_TINY_EN_QUANTIZED,
  WHISPER_TINY_EN,
  WHISPER_TINY,
  WHISPER_BASE_EN_QUANTIZED,
  WHISPER_BASE_EN,
  WHISPER_BASE,
  WHISPER_SMALL_EN_QUANTIZED,
];

export const STT_MODEL_LABELS: Record<string, string> = {
  'whisper-tiny-en-quantized': 'Whisper Tiny EN Q',
  'whisper-tiny-en': 'Whisper Tiny EN',
  'whisper-tiny': 'Whisper Tiny',
  'whisper-base-en-quantized': 'Whisper Base EN Q',
  'whisper-base-en': 'Whisper Base EN',
  'whisper-base': 'Whisper Base',
  'whisper-small-en-quantized': 'Whisper Small EN Q',
};

export function getSTTModelConfig(modelName: string): SpeechToTextModelConfig | null {
  return ALL_STT_MODELS.find((m) => m.modelName === modelName) ?? null;
}

export function getDownloadedSTTModels(): SpeechToTextModelConfig[] {
  try {
    const raw = mmkv.getString('stt_downloaded_models');
    const names: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    return names
      .map((n) => getSTTModelConfig(n))
      .filter((m): m is SpeechToTextModelConfig => m !== null);
  } catch {
    return [];
  }
}
