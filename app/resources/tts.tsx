import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  KOKORO_SMALL,
  KOKORO_MEDIUM,
  KOKORO_VOICE_AF_HEART,
  useTextToSpeech,
  type KokoroConfig,
  type VoiceConfig,
} from 'react-native-executorch';
import { ExpoResourceFetcher } from 'react-native-executorch-expo-resource-fetcher';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { translate } from '@/app/i18n/translate';
import { mmkv } from '@/app/stores/storage';

async function cancelPendingDownloads(model: KokoroConfig, voice: VoiceConfig) {
  const urls: string[] = [model.durationPredictorSource, model.synthesizerSource]
    .filter((u): u is string => typeof u === 'string');
  if (typeof voice.voiceSource === 'string') urls.push(voice.voiceSource);
  const extra = voice.extra as { taggerSource?: string; lexiconSource?: string } | undefined;
  if (extra?.taggerSource) urls.push(extra.taggerSource);
  if (extra?.lexiconSource) urls.push(extra.lexiconSource);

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

// ─── MMKV helpers ────────────────────────────────────────────────────────────

const MMKV_KEY = 'tts_downloaded_models';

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

// ─── Model config ─────────────────────────────────────────────────────────────

type ModelOption = {
  labelKey: 'ttsScreen:modelSmall' | 'ttsScreen:modelMedium';
  sizeKey: 'ttsScreen:modelSmallSize' | 'ttsScreen:modelMediumSize';
  value: KokoroConfig;
};

const MODELS: ModelOption[] = [
  { labelKey: 'ttsScreen:modelSmall', sizeKey: 'ttsScreen:modelSmallSize', value: KOKORO_SMALL },
  { labelKey: 'ttsScreen:modelMedium', sizeKey: 'ttsScreen:modelMediumSize', value: KOKORO_MEDIUM },
];

// ─── Download worker ──────────────────────────────────────────────────────────

type WorkerProps = {
  model: KokoroConfig;
  onProgress: (p: number) => void;
  onComplete: (modelName: string) => void;
  onError: (err: string) => void;
};

function DownloadWorker({ model, onProgress, onComplete, onError }: WorkerProps) {
  const tts = useTextToSpeech({ model, voice: KOKORO_VOICE_AF_HEART });

  useEffect(() => {
    onProgress(tts.downloadProgress);
  }, [tts.downloadProgress, onProgress]);

  useEffect(() => {
    if (tts.isReady) onComplete(model.modelName);
  }, [tts.isReady, model.modelName, onComplete]);

  useEffect(() => {
    if (tts.error) onError(String(tts.error));
  }, [tts.error, onError]);

  return null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TTSDownloaderScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  const [downloadedModels, setDownloadedModels] = useState<string[]>(loadDownloadedModels);
  const [activeDownload, setActiveDownload] = useState<KokoroConfig | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  // Incrementing this key forces DownloadWorker to remount (retry)
  const [workerKey, setWorkerKey] = useState(0);

  const isDownloading = activeDownload !== null && downloadProgress < 1 && !downloadError;
  const activeModelName = activeDownload?.modelName ?? null;

  // Cancel any lingering downloads before starting fresh, then mount the worker.
  const handleDownload = useCallback(async (model: KokoroConfig) => {
    setDownloadError(null);
    setDownloadProgress(0);
    await cancelPendingDownloads(model, KOKORO_VOICE_AF_HEART);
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

      {/* Worker is only mounted when there's an active download.
          key={workerKey} forces a fresh instance on every retry. */}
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
            {translate('ttsScreen:title')}
          </ThemedText>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Model list */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={[styles.sectionLabel, { color: icon }]}>
            {translate('ttsScreen:modelLabel')}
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
        {/* Left: icon + info */}
        <View style={[styles.cardIcon, { backgroundColor: isDownloaded ? '#22c55e20' : tint + '18' }]}>
          <MaterialIcons
            name={isDownloaded ? 'check-circle' : 'record-voice-over'}
            size={22}
            color={isDownloaded ? '#22c55e' : tint}
          />
        </View>
        <View style={styles.cardInfo}>
          <ThemedText type="defaultSemiBold">{label}</ThemedText>
          <ThemedText style={[styles.cardSize, { color: icon }]}>{size}</ThemedText>
        </View>

        {/* Right: status badge or download button */}
        {isDownloaded ? (
          <View style={[styles.badge, { backgroundColor: '#22c55e20' }]}>
            <ThemedText style={[styles.badgeText, { color: '#22c55e' }]}>
              {translate('ttsScreen:statusReady')}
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
            <ThemedText style={styles.downloadBtnText}>{translate('ttsScreen:download')}</ThemedText>
          </TouchableOpacity>
        )}
      </View>

      {/* Progress bar — only visible while downloading */}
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
  // Card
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
  // Progress bar
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Error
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
