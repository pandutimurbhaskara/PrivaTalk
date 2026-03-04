import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  KOKORO_SMALL,
  KOKORO_MEDIUM,
  KOKORO_VOICE_AF_HEART,
  useTextToSpeech,
  type KokoroConfig,
} from 'react-native-executorch';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { translate } from '@/app/i18n/translate';

type ModelOption = {
  labelKey: 'ttsScreen:modelSmall' | 'ttsScreen:modelMedium';
  sizeKey: 'ttsScreen:modelSmallSize' | 'ttsScreen:modelMediumSize';
  value: KokoroConfig;
};

const MODELS: ModelOption[] = [
  {
    labelKey: 'ttsScreen:modelSmall',
    sizeKey: 'ttsScreen:modelSmallSize',
    value: KOKORO_SMALL,
  },
  {
    labelKey: 'ttsScreen:modelMedium',
    sizeKey: 'ttsScreen:modelMediumSize',
    value: KOKORO_MEDIUM,
  },
];

export default function TTSDownloaderScreen() {
  const { t } = useTranslation();
  const [selectedModel, setSelectedModel] = useState<KokoroConfig>(KOKORO_SMALL);
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  const model = useTextToSpeech({
    model: selectedModel,
    voice: KOKORO_VOICE_AF_HEART,
  });

  const progressPct = Math.round(model.downloadProgress * 100);
  const hasError = !!model.error;

  const getStatusLabel = () => {
    if (hasError) return t('ttsScreen:statusError');
    if (model.isReady) return t('ttsScreen:statusReady');
    return `${t('ttsScreen:statusDownloading')} ${progressPct}%`;
  };

  const statusColor = hasError ? '#ef4444' : model.isReady ? '#22c55e' : tint;

  const selectedModelOption = MODELS.find((m) => m.value === selectedModel) ?? MODELS[0];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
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

        {/* Model Selection */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={[styles.sectionLabel, { color: icon }]}>
            {translate('ttsScreen:modelLabel')}
          </ThemedText>
          <View style={styles.modelList}>
            {MODELS.map((m) => {
              const selected = selectedModel === m.value;
              return (
                <TouchableOpacity
                  key={m.labelKey}
                  style={[
                    styles.modelOption,
                    { borderColor: selected ? tint : icon + '40' },
                    selected && { backgroundColor: tint + '12' },
                  ]}
                  onPress={() => setSelectedModel(m.value)}
                  activeOpacity={0.7}>
                  <View style={[styles.radio, { borderColor: selected ? tint : icon }]}>
                    {selected && <View style={[styles.radioDot, { backgroundColor: tint }]} />}
                  </View>
                  <View style={styles.modelInfo}>
                    <ThemedText type="defaultSemiBold">{t(m.labelKey)}</ThemedText>
                    <ThemedText style={[styles.modelSize, { color: icon }]}>{t(m.sizeKey)}</ThemedText>
                  </View>
                  {selected && model.isReady && (
                    <MaterialIcons name="check-circle" size={20} color="#22c55e" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Download Progress */}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold" style={[styles.sectionLabel, { color: icon }]}>
            {translate('ttsScreen:downloadProgress')}
          </ThemedText>
          <View style={[styles.progressCard, { borderColor: icon + '30' }]}>
            <View style={styles.progressHeader}>
              <ThemedText type="defaultSemiBold">{t(selectedModelOption.labelKey)}</ThemedText>
              <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
                <ThemedText style={[styles.statusText, { color: statusColor }]}>
                  {getStatusLabel()}
                </ThemedText>
              </View>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: icon + '20' }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${model.isReady ? 100 : progressPct}%`,
                    backgroundColor: statusColor,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Error Banner */}
        {hasError && (
          <View style={[styles.errorBanner, { backgroundColor: '#ef444415', borderColor: '#ef4444' }]}>
            <MaterialIcons name="error-outline" size={16} color="#ef4444" />
            <ThemedText style={styles.errorText}>{String(model.error)}</ThemedText>
          </View>
        )}
      </ThemedView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 24,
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
    marginBottom: 28,
    gap: 12,
  },
  sectionLabel: {
    opacity: 0.6,
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  modelList: {
    gap: 10,
  },
  modelOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  modelInfo: {
    flex: 1,
    gap: 2,
  },
  modelSize: {
    fontSize: 13,
    opacity: 0.7,
  },
  progressCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 16,
    gap: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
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
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#ef4444',
  },
});
