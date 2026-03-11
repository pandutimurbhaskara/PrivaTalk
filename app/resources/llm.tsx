import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  LLAMA3_2_1B_SPINQUANT,
  QWEN3_0_6B_QUANTIZED,
  SMOLLM2_1_135M_QUANTIZED,
  SMOLLM2_1_360M_QUANTIZED,
  useLLM,
} from 'react-native-executorch';
import { ExpoResourceFetcher } from 'react-native-executorch-expo-resource-fetcher';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { translate } from '@/app/i18n/translate';
import { mmkv } from '@/app/stores/storage';

// ─── Types ────────────────────────────────────────────────────────────────────

type LLMConfig = {
  modelName: string;
  modelSource: string;
  tokenizerSource: string;
  tokenizerConfigSource: string;
};

// ─── Cancel helper ────────────────────────────────────────────────────────────

async function cancelPendingDownloads(model: LLMConfig) {
  const urls = [model.modelSource, model.tokenizerSource, model.tokenizerConfigSource];
  for (const url of urls) {
    if (ExpoResourceFetcher.downloads.has(url)) {
      try {
        await ExpoResourceFetcher.cancel(url);
      } catch {
        // ignore — may already be gone
      }
    }
  }
}

// ─── MMKV helpers ─────────────────────────────────────────────────────────────

const MMKV_KEY = 'llm_downloaded_models';

function loadDownloadedModels(): string[] {
  try {
    const raw = mmkv.getString(MMKV_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function persistDownloadedModel(modelName: string) {
  const existing = loadDownloadedModels();
  if (!existing.includes(modelName)) {
    mmkv.set(MMKV_KEY, JSON.stringify([...existing, modelName]));
  }
}

// ─── Model list ───────────────────────────────────────────────────────────────

type ModelOption = {
  labelKey: string;
  sizeKey: string;
  value: LLMConfig;
};

const MODELS: ModelOption[] = [
  {
    labelKey: 'llmScreen:modelSmolLM135M',
    sizeKey: 'llmScreen:modelSmolLM135MSize',
    value: SMOLLM2_1_135M_QUANTIZED as LLMConfig,
  },
  {
    labelKey: 'llmScreen:modelSmolLM360M',
    sizeKey: 'llmScreen:modelSmolLM360MSize',
    value: SMOLLM2_1_360M_QUANTIZED as LLMConfig,
  },
  {
    labelKey: 'llmScreen:modelQwen3_06B',
    sizeKey: 'llmScreen:modelQwen3_06BSize',
    value: QWEN3_0_6B_QUANTIZED as LLMConfig,
  },
  {
    labelKey: 'llmScreen:modelLlama1B',
    sizeKey: 'llmScreen:modelLlama1BSize',
    value: LLAMA3_2_1B_SPINQUANT as LLMConfig,
  },
];

// ─── Download worker ──────────────────────────────────────────────────────────

type WorkerProps = {
  model: LLMConfig;
  onProgress: (p: number) => void;
  onComplete: (modelName: string) => void;
  onError: (err: string) => void;
};

function DownloadWorker({ model, onProgress, onComplete, onError }: WorkerProps) {
  const llm = useLLM({ model });

  useEffect(() => {
    onProgress(llm.downloadProgress);
  }, [llm.downloadProgress, onProgress]);

  useEffect(() => {
    if (llm.isReady) onComplete(model.modelName);
  }, [llm.isReady, model.modelName, onComplete]);

  useEffect(() => {
    if (llm.error) onError(String(llm.error));
  }, [llm.error, onError]);

  return null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function LLMDownloaderScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  const [downloadedModels, setDownloadedModels] = useState<string[]>(loadDownloadedModels);
  const [activeDownload, setActiveDownload] = useState<LLMConfig | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [workerKey, setWorkerKey] = useState(0);

  const isDownloading = activeDownload !== null && downloadProgress < 1 && !downloadError;
  const activeModelName = activeDownload?.modelName ?? null;

  const handleDownload = useCallback(async (model: LLMConfig) => {
    setDownloadError(null);
    setDownloadProgress(0);
    await cancelPendingDownloads(model);
    setActiveDownload(model);
    setWorkerKey((k) => k + 1);
  }, []);

  const handleComplete = useCallback((modelName: string) => {
    persistDownloadedModel(modelName);
    setDownloadedModels((prev) => [...new Set([...prev, modelName])]);
    setDownloadProgress(1);
  }, []);

  const handleError = useCallback((err: string) => {
    setDownloadError(err);
    setActiveDownload(null);
  }, []);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      {activeDownload && (
        <DownloadWorker
          key={workerKey}
          model={activeDownload}
          onProgress={setDownloadProgress}
          onComplete={handleComplete}
          onError={handleError}
        />
      )}

      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.7}>
            <MaterialIcons name="chevron-left" size={28} color={tint} />
          </TouchableOpacity>
          <ThemedText type="title" style={styles.headerTitle}>
            {translate('llmScreen:title')}
          </ThemedText>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Model list */}
          <View style={styles.section}>
            <ThemedText type="defaultSemiBold" style={[styles.sectionLabel, { color: icon }]}>
              {translate('llmScreen:modelLabel')}
            </ThemedText>
            <View style={styles.modelList}>
              {MODELS.map((m) => {
                const isDownloaded = downloadedModels.includes(m.value.modelName);
                const isThisDownloading = activeModelName === m.value.modelName && isDownloading;

                return (
                  <ModelCard
                    key={m.labelKey}
                    label={t(m.labelKey)}
                    size={t(m.sizeKey)}
                    isDownloaded={isDownloaded}
                    isDownloading={isThisDownloading}
                    downloadProgress={isThisDownloading ? downloadProgress : 0}
                    canDownload={!isDownloading}
                    onDownload={() => handleDownload(m.value)}
                    tint={tint}
                    icon={icon}
                  />
                );
              })}
            </View>
          </View>

          {/* Error banner */}
          {downloadError && (
            <View style={[styles.errorBanner, { backgroundColor: '#ef444415', borderColor: '#ef4444' }]}>
              <MaterialIcons name="error-outline" size={16} color="#ef4444" />
              <ThemedText style={styles.errorText}>{downloadError}</ThemedText>
              <TouchableOpacity onPress={() => setDownloadError(null)} hitSlop={8}>
                <MaterialIcons name="close" size={16} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </ThemedView>
    </>
  );
}

// ─── ModelCard ────────────────────────────────────────────────────────────────

type ModelCardProps = {
  label: string;
  size: string;
  isDownloaded: boolean;
  isDownloading: boolean;
  downloadProgress: number;
  canDownload: boolean;
  onDownload: () => void;
  tint: string;
  icon: string;
};

function ModelCard({
  label,
  size,
  isDownloaded,
  isDownloading,
  downloadProgress,
  canDownload,
  onDownload,
  tint,
  icon,
}: ModelCardProps) {
  const progressPct = Math.round(downloadProgress * 100);

  const borderColor = isDownloaded
    ? '#22c55e'
    : isDownloading
      ? tint
      : icon + '33';

  const bgColor = isDownloaded
    ? '#22c55e12'
    : isDownloading
      ? tint + '0d'
      : 'transparent';

  return (
    <View style={[styles.card, { borderColor, backgroundColor: bgColor }]}>
      <View style={styles.cardTop}>
        <View style={[styles.cardIcon, { backgroundColor: isDownloaded ? '#22c55e20' : tint + '18' }]}>
          <MaterialIcons
            name={isDownloaded ? 'check-circle' : 'smart-toy'}
            size={22}
            color={isDownloaded ? '#22c55e' : tint}
          />
        </View>
        <View style={styles.cardInfo}>
          <ThemedText type="defaultSemiBold">{label}</ThemedText>
          <ThemedText style={[styles.cardSize, { color: icon }]}>{size}</ThemedText>
        </View>

        {isDownloaded ? (
          <View style={[styles.badge, { backgroundColor: '#22c55e20' }]}>
            <ThemedText style={[styles.badgeText, { color: '#22c55e' }]}>
              {translate('llmScreen:statusReady')}
            </ThemedText>
          </View>
        ) : isDownloading ? (
          <View style={[styles.badge, { backgroundColor: tint + '20' }]}>
            <ThemedText style={[styles.badgeText, { color: tint }]}>{progressPct}%</ThemedText>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.downloadBtn, { backgroundColor: tint, opacity: canDownload ? 1 : 0.4 }]}
            onPress={onDownload}
            disabled={!canDownload}
            activeOpacity={0.7}>
            <MaterialIcons name="download" size={16} color="#fff" />
            <ThemedText style={styles.downloadBtnText}>{translate('llmScreen:download')}</ThemedText>
          </TouchableOpacity>
        )}
      </View>

      {isDownloading && (
        <View style={[styles.progressTrack, { backgroundColor: icon + '20' }]}>
          <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: tint }]} />
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 36,
    gap: 8,
  },
  backButton: {
    marginLeft: -6,
    padding: 4,
  },
  headerTitle: {
    flex: 1,
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    opacity: 0.6,
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  modelList: {
    gap: 12,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardSize: {
    fontSize: 13,
    opacity: 0.7,
  },
  badge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  downloadBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#ef4444',
  },
});
