/**
 * Text to Speech screen
 * Requires: react-native-audio-api
 *   → npm install react-native-audio-api
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  KOKORO_SMALL,
  KOKORO_MEDIUM,
  KOKORO_VOICE_AF_HEART,
  KOKORO_VOICE_AF_RIVER,
  KOKORO_VOICE_AF_SARAH,
  KOKORO_VOICE_AM_ADAM,
  KOKORO_VOICE_AM_MICHAEL,
  KOKORO_VOICE_AM_SANTA,
  KOKORO_VOICE_BF_EMMA,
  KOKORO_VOICE_BM_DANIEL,
  useTextToSpeech,
  type KokoroConfig,
  type VoiceConfig,
} from 'react-native-executorch';
import {
  AudioContext,
  AudioBuffer,
  AudioBufferSourceNode,
  AudioManager,
} from 'react-native-audio-api';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { translate } from '@/app/i18n/translate';

// ─── Config ───────────────────────────────────────────────────────────────────

type ModelOption = { label: string; value: KokoroConfig };
type VoiceOption = { label: string; value: VoiceConfig };

const MODELS: ModelOption[] = [
  { label: 'Kokoro Small', value: KOKORO_SMALL },
  { label: 'Kokoro Medium', value: KOKORO_MEDIUM },
];

const VOICES: VoiceOption[] = [
  { label: 'AF Heart', value: KOKORO_VOICE_AF_HEART },
  { label: 'AF River', value: KOKORO_VOICE_AF_RIVER },
  { label: 'AF Sarah', value: KOKORO_VOICE_AF_SARAH },
  { label: 'AM Adam', value: KOKORO_VOICE_AM_ADAM },
  { label: 'AM Michael', value: KOKORO_VOICE_AM_MICHAEL },
  { label: 'AM Santa', value: KOKORO_VOICE_AM_SANTA },
  { label: 'BF Emma', value: KOKORO_VOICE_BF_EMMA },
  { label: 'BM Daniel', value: KOKORO_VOICE_BM_DANIEL },
];

// ─── Audio helper ─────────────────────────────────────────────────────────────

function createAudioBuffer(
  audioVec: Float32Array,
  ctx: AudioContext,
  sampleRate = 24000
): AudioBuffer {
  const buf = ctx.createBuffer(1, audioVec.length, sampleRate);
  buf.getChannelData(0).set(audioVec);
  return buf;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TTSScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');
  const background = useThemeColor({}, 'background');
  const text = useThemeColor({}, 'text');

  const [selectedModel, setSelectedModel] = useState<KokoroConfig>(KOKORO_SMALL);
  const [selectedVoice, setSelectedVoice] = useState<VoiceConfig>(KOKORO_VOICE_AF_HEART);
  const [inputText, setInputText] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const model = useTextToSpeech({ model: selectedModel, voice: selectedVoice });

  // Set up audio session once
  useEffect(() => {
    AudioManager.setAudioSessionOptions({
      iosCategory: 'playAndRecord',
      iosMode: 'spokenAudio',
      iosOptions: ['defaultToSpeaker'],
    });
    audioCtxRef.current = new AudioContext({ sampleRate: 24000 });
    audioCtxRef.current.suspend();
    return () => {
      audioCtxRef.current?.close();
      audioCtxRef.current = null;
    };
  }, []);

  // Surface model errors
  useEffect(() => {
    if (model.error) setError(String(model.error));
  }, [model.error]);

  const canGenerate = model.isReady && !model.isGenerating && !isPlaying && inputText.trim().length > 0;

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return;
    setError(null);
    setIsPlaying(true);

    try {
      const ctx = audioCtxRef.current;
      if (!ctx) return;

      if (ctx.state === 'suspended') await ctx.resume();

      await model.stream({
        text: inputText,
        onNext: async (audioVec: Float32Array) => {
          return new Promise<void>((resolve) => {
            const buf = createAudioBuffer(audioVec, ctx);
            const src = ctx.createBufferSource();
            sourceRef.current = src;
            src.buffer = buf;
            src.connect(ctx.destination);
            src.onEnded = () => resolve();
            src.start();
          });
        },
        onEnd: async () => {
          setIsPlaying(false);
          await ctx.suspend();
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setIsPlaying(false);
    }
  }, [canGenerate, inputText, model]);

  const progressPct = Math.round(model.downloadProgress * 100);

  const getStatusLabel = () => {
    if (model.isReady) return t('speechTtsScreen:statusReady');
    return `${t('speechTtsScreen:statusLoading')} ${progressPct}%`;
  };

  const getButtonLabel = () => {
    if (isPlaying) return t('speechTtsScreen:playingBtn');
    if (model.isGenerating) return t('speechTtsScreen:generatingBtn');
    return t('speechTtsScreen:generateBtn');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ThemedView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
              <MaterialIcons name="chevron-left" size={28} color={tint} />
            </TouchableOpacity>
            <ThemedText type="title" style={styles.headerTitle}>
              {translate('speechTtsScreen:title')}
            </ThemedText>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {/* Status */}
            <View style={[styles.statusCard, { borderColor: icon + '28' }]}>
              <View style={styles.statusRow}>
                <ThemedText type="defaultSemiBold">
                  {selectedModel.modelName === 'kokoro-small' ? 'Kokoro Small' : 'Kokoro Medium'}
                </ThemedText>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: model.isReady ? '#22c55e20' : tint + '20' },
                ]}>
                  <ThemedText style={[
                    styles.statusBadgeText,
                    { color: model.isReady ? '#22c55e' : tint },
                  ]}>
                    {getStatusLabel()}
                  </ThemedText>
                </View>
              </View>
              {!model.isReady && (
                <View style={[styles.progressTrack, { backgroundColor: icon + '20' }]}>
                  <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: tint }]} />
                </View>
              )}
            </View>

            {/* Error banner */}
            {error && (
              <View style={[styles.errorBanner, { backgroundColor: '#ef444415', borderColor: '#ef4444' }]}>
                <MaterialIcons name="error-outline" size={15} color="#ef4444" />
                <ThemedText style={styles.errorText}>{error}</ThemedText>
                <TouchableOpacity onPress={() => setError(null)} hitSlop={8}>
                  <MaterialIcons name="close" size={15} color="#ef4444" />
                </TouchableOpacity>
              </View>
            )}

            {/* Model picker */}
            <View style={styles.section}>
              <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                {translate('speechTtsScreen:modelLabel')}
              </ThemedText>
              <View style={styles.radioGroup}>
                {MODELS.map((m) => {
                  const selected = selectedModel.modelName === m.value.modelName;
                  return (
                    <TouchableOpacity
                      key={m.label}
                      style={[
                        styles.radioOption,
                        { borderColor: selected ? tint : icon + '40' },
                        selected && { backgroundColor: tint + '12' },
                      ]}
                      onPress={() => setSelectedModel(m.value)}
                      disabled={model.isGenerating || isPlaying}
                      activeOpacity={0.7}>
                      <View style={[styles.radio, { borderColor: selected ? tint : icon }]}>
                        {selected && <View style={[styles.radioDot, { backgroundColor: tint }]} />}
                      </View>
                      <ThemedText type="defaultSemiBold" style={selected ? { color: tint } : undefined}>
                        {m.label}
                      </ThemedText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Voice picker */}
            <View style={styles.section}>
              <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                {translate('speechTtsScreen:voiceLabel')}
              </ThemedText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.voiceChips}>
                {VOICES.map((v) => {
                  const selected = selectedVoice.voiceSource === v.value.voiceSource;
                  return (
                    <TouchableOpacity
                      key={v.label}
                      style={[
                        styles.chip,
                        selected
                          ? { backgroundColor: tint, borderColor: tint }
                          : { backgroundColor: 'transparent', borderColor: icon + '40' },
                      ]}
                      onPress={() => setSelectedVoice(v.value)}
                      disabled={model.isGenerating || isPlaying}
                      activeOpacity={0.7}>
                      <ThemedText style={[
                        styles.chipText,
                        selected ? { color: '#fff' } : { color: text },
                      ]}>
                        {v.label}
                      </ThemedText>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Text input */}
            <View style={styles.section}>
              <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                {translate('speechTtsScreen:inputLabel')}
              </ThemedText>
              <TextInput
                style={[
                  styles.textInput,
                  { borderColor: icon + '40', color: text, backgroundColor: background },
                ]}
                placeholder={t('speechTtsScreen:inputPlaceholder')}
                placeholderTextColor={icon}
                value={inputText}
                onChangeText={setInputText}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>

            {/* Generate button */}
            <TouchableOpacity
              style={[styles.generateBtn, { backgroundColor: tint, opacity: canGenerate ? 1 : 0.45 }]}
              onPress={handleGenerate}
              disabled={!canGenerate}
              activeOpacity={0.8}>
              <MaterialIcons
                name={isPlaying ? 'volume-up' : model.isGenerating ? 'hourglass-empty' : 'play-arrow'}
                size={22}
                color="#fff"
              />
              <ThemedText style={styles.generateBtnText}>{getButtonLabel()}</ThemedText>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </ThemedView>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
    gap: 8,
  },
  backBtn: { marginLeft: -6, padding: 4 },
  headerTitle: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 24,
  },
  // Status card
  statusCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  statusBadgeText: { fontSize: 13, fontWeight: '600' },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  // Error
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 13, color: '#ef4444' },
  // Sections
  section: { gap: 10 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    opacity: 0.6,
  },
  // Radio buttons (model picker)
  radioGroup: { gap: 8 },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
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
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  // Voice chips
  voiceChips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  // Text input
  textInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    minHeight: 120,
    fontSize: 15,
    lineHeight: 22,
  },
  // Generate button
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
  },
  generateBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
