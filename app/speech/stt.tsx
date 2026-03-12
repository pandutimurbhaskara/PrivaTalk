/**
 * Speech to Text screen
 * Requires: react-native-audio-api, expo-file-system
 */
import { useEffect, useRef, useState } from 'react';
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
import { useSpeechToText, type SpeechToTextLanguage, type SpeechToTextModelConfig, type TranscriptionResult } from 'react-native-executorch';
import { AudioContext, AudioManager, AudioRecorder } from 'react-native-audio-api';
import * as FileSystem from 'expo-file-system/legacy';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import {
  ALL_STT_MODELS,
  STT_MODEL_LABELS,
  getDownloadedSTTModels,
} from '@/app/stores/stt-models';

// ─── Language data ────────────────────────────────────────────────────────────

type LangOption = { code: SpeechToTextLanguage; label: string };

// Most common first, rest alphabetically
const COMMON_LANGUAGES: LangOption[] = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: 'Chinese' },
  { code: 'id', label: 'Indonesian' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ar', label: 'Arabic' },
  { code: 'ru', label: 'Russian' },
];

const ALL_LANGUAGES: LangOption[] = [
  ...COMMON_LANGUAGES,
  { code: 'af', label: 'Afrikaans' },
  { code: 'sq', label: 'Albanian' },
  { code: 'hy', label: 'Armenian' },
  { code: 'az', label: 'Azerbaijani' },
  { code: 'eu', label: 'Basque' },
  { code: 'be', label: 'Belarusian' },
  { code: 'bn', label: 'Bengali' },
  { code: 'bs', label: 'Bosnian' },
  { code: 'bg', label: 'Bulgarian' },
  { code: 'my', label: 'Burmese' },
  { code: 'ca', label: 'Catalan' },
  { code: 'hr', label: 'Croatian' },
  { code: 'cs', label: 'Czech' },
  { code: 'da', label: 'Danish' },
  { code: 'nl', label: 'Dutch' },
  { code: 'et', label: 'Estonian' },
  { code: 'fi', label: 'Finnish' },
  { code: 'gl', label: 'Galician' },
  { code: 'ka', label: 'Georgian' },
  { code: 'el', label: 'Greek' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'ht', label: 'Haitian Creole' },
  { code: 'he', label: 'Hebrew' },
  { code: 'hu', label: 'Hungarian' },
  { code: 'is', label: 'Icelandic' },
  { code: 'it', label: 'Italian' },
  { code: 'kn', label: 'Kannada' },
  { code: 'kk', label: 'Kazakh' },
  { code: 'km', label: 'Khmer' },
  { code: 'lo', label: 'Lao' },
  { code: 'lv', label: 'Latvian' },
  { code: 'lt', label: 'Lithuanian' },
  { code: 'mk', label: 'Macedonian' },
  { code: 'mg', label: 'Malagasy' },
  { code: 'ms', label: 'Malay' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'mt', label: 'Maltese' },
  { code: 'mr', label: 'Marathi' },
  { code: 'ne', label: 'Nepali' },
  { code: 'no', label: 'Norwegian' },
  { code: 'fa', label: 'Persian' },
  { code: 'pl', label: 'Polish' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'ro', label: 'Romanian' },
  { code: 'sr', label: 'Serbian' },
  { code: 'si', label: 'Sinhala' },
  { code: 'sk', label: 'Slovak' },
  { code: 'sl', label: 'Slovenian' },
  { code: 'su', label: 'Sundanese' },
  { code: 'sw', label: 'Swahili' },
  { code: 'sv', label: 'Swedish' },
  { code: 'tl', label: 'Tagalog' },
  { code: 'tg', label: 'Tajik' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'th', label: 'Thai' },
  { code: 'tr', label: 'Turkish' },
  { code: 'uk', label: 'Ukrainian' },
  { code: 'ur', label: 'Urdu' },
  { code: 'uz', label: 'Uzbek' },
  { code: 'vi', label: 'Vietnamese' },
  { code: 'cy', label: 'Welsh' },
  { code: 'yi', label: 'Yiddish' },
];

// ─── Types ────────────────────────────────────────────────────────────────────

type Mode = 'mic' | 'url';

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function STTScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');
  const background = useThemeColor({}, 'background');
  const text = useThemeColor({}, 'text');

  const downloadedModels = getDownloadedSTTModels();
  const hasModels = downloadedModels.length > 0;

  const [selectedModel, setSelectedModel] = useState<SpeechToTextModelConfig>(
    downloadedModels[0] ?? ALL_STT_MODELS[0]
  );
  const [mode, setMode] = useState<Mode>('mic');
  const [audioURL, setAudioURL] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<SpeechToTextLanguage | undefined>(undefined);
  const [showAllLangs, setShowAllLangs] = useState(false);
  const [transcription, setTranscription] = useState<TranscriptionResult | null>(null);
  const [liveText, setLiveText] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [isTranscribingURL, setIsTranscribingURL] = useState(false);
  const [hasMicPermission, setHasMicPermission] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcriptionMs, setTranscriptionMs] = useState<number | null>(null);

  const isRecordingRef = useRef(false);
  const recorder = useRef(new AudioRecorder());
  const scrollRef = useRef<ScrollView>(null);

  // useSpeechToText — preventLoad when no model is downloaded
  const model = useSpeechToText({
    model: selectedModel,
    preventLoad: !hasModels,
  });

  // Request mic permission + configure audio session
  useEffect(() => {
    AudioManager.setAudioSessionOptions({
      iosCategory: 'playAndRecord',
      iosMode: 'spokenAudio',
      iosOptions: ['allowBluetoothHFP', 'defaultToSpeaker'],
    });
    AudioManager.requestRecordingPermissions().then((status) => {
      setHasMicPermission(status === 'Granted');
    });
  }, []);

  useEffect(() => {
    if (model.error) setError(String(model.error));
  }, [model.error]);

  // ─── Live mic ───────────────────────────────────────────────────────────────

  const handleStartLive = async () => {
    if (!hasMicPermission) {
      setError(t('sttUsageScreen:noPermission'));
      return;
    }
    setError(null);
    setTranscription(null);
    setLiveText('');
    isRecordingRef.current = true;
    setIsLive(true);

    const sampleRate = 16000;
    recorder.current.onAudioReady(
      { sampleRate, bufferLength: 0.1 * sampleRate, channelCount: 1 },
      ({ buffer }) => {
        model.streamInsert(buffer.getChannelData(0));
      }
    );

    try {
      const ok = await AudioManager.setAudioSessionActivity(true);
      if (!ok) {
        setError(t('sttUsageScreen:sessionError'));
        isRecordingRef.current = false;
        setIsLive(false);
        return;
      }
      const result = recorder.current.start();
      if (result.status === 'error') {
        setError(`${t('sttUsageScreen:recordError')}: ${result.message}`);
        isRecordingRef.current = false;
        setIsLive(false);
        return;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      isRecordingRef.current = false;
      setIsLive(false);
      return;
    }

    let accText = '';
    let accSegments: TranscriptionResult['segments'] = [];

    try {
      const streamIter = model.stream({ language: selectedLanguage });
      for await (const { committed, nonCommitted } of streamIter) {
        if (!isRecordingRef.current) break;
        if (committed.text) accText += committed.text;
        if (committed.segments) accSegments = [...accSegments, ...committed.segments];
        setLiveText(accText + nonCommitted.text);
        scrollRef.current?.scrollToEnd({ animated: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsLive(false);
    }
  };

  const handleStopLive = () => {
    isRecordingRef.current = false;
    recorder.current.stop();
    model.streamStop();
    setIsLive(false);
    if (liveText) {
      setTranscription({ text: liveText, segments: [], language: '', duration: 0 });
      setLiveText('');
    }
  };

  // ─── URL transcription ──────────────────────────────────────────────────────

  const handleTranscribeURL = async () => {
    if (!audioURL.trim()) return;
    setError(null);
    setTranscription(null);
    setLiveText('');
    setIsTranscribingURL(true);
    setTranscriptionMs(null);

    try {
      let localUri = audioURL.trim();
      if (localUri.startsWith('http')) {
        const dest = (FileSystem.cacheDirectory ?? '') + 'stt_audio_file';
        const { uri } = await FileSystem.downloadAsync(localUri, dest);
        localUri = uri;
      }

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      const decoded = await audioCtx.decodeAudioData(localUri);
      const waveform = decoded.getChannelData(0);

      const start = Date.now();
      const result = await model.transcribe(waveform, { language: selectedLanguage });
      setTranscriptionMs(Date.now() - start);
      setTranscription(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsTranscribingURL(false);
    }
  };

  // ─── Derived state ──────────────────────────────────────────────────────────

  const progressPct = Math.round(model.downloadProgress * 100);
  const isWorking = isLive || model.isGenerating || isTranscribingURL;
  const canUseMic = model.isReady && !isWorking && hasMicPermission;
  const canTranscribeURL = model.isReady && !isWorking && audioURL.trim().length > 0;

  const displayText = isLive ? liveText : (transcription?.text ?? '');

  const getStatusLabel = () => {
    if (isLive) return t('sttUsageScreen:statusListening');
    if (isTranscribingURL || model.isGenerating) return t('sttUsageScreen:statusTranscribing');
    if (model.isReady) return t('sttUsageScreen:statusReady');
    return `${t('sttUsageScreen:statusLoading')} ${progressPct}%`;
  };

  const statusColor = model.isReady ? '#22c55e' : tint;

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
              {t('sttUsageScreen:title')}
            </ThemedText>
          </View>

          {/* Status badge */}
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '18' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <ThemedText style={[styles.statusText, { color: statusColor }]}>
              {getStatusLabel()}
            </ThemedText>
            {transcriptionMs !== null && (
              <ThemedText style={[styles.statusTime, { color: icon }]}>
                · {transcriptionMs}ms
              </ThemedText>
            )}
          </View>

          {/* No models */}
          {!hasModels && (
            <View style={[styles.noModelCard, { borderColor: icon + '30' }]}>
              <MaterialIcons name="info-outline" size={18} color={icon} />
              <ThemedText style={[styles.noModelText, { color: icon }]}>
                {t('sttUsageScreen:noModels')}
              </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(tabs)/resources')} activeOpacity={0.7}>
                <ThemedText style={[styles.noModelLink, { color: tint }]}>
                  {t('sttUsageScreen:goToResources')}
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}

          {/* Model picker */}
          {hasModels && (
            <View style={styles.modelSection}>
              <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                {t('sttUsageScreen:modelLabel')}
              </ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {downloadedModels.map((m) => {
                  const selected = m.modelName === selectedModel.modelName;
                  return (
                    <TouchableOpacity
                      key={m.modelName}
                      style={[
                        styles.chip,
                        selected
                          ? { backgroundColor: tint, borderColor: tint }
                          : { borderColor: icon + '40' },
                      ]}
                      onPress={() => {
                        setSelectedModel(m);
                        setTranscription(null);
                        setLiveText('');
                        if (!m.isMultilingual) setSelectedLanguage(undefined);
                      }}
                      disabled={isWorking}
                      activeOpacity={0.7}>
                      <ThemedText style={[styles.chipText, { color: selected ? '#fff' : text }]}>
                        {STT_MODEL_LABELS[m.modelName] ?? m.modelName}
                      </ThemedText>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Language picker — only for multilingual models */}
          {hasModels && selectedModel.isMultilingual && (
            <View style={styles.langSection}>
              <View style={styles.langHeader}>
                <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                  {t('sttUsageScreen:languageLabel')}
                </ThemedText>
                <TouchableOpacity onPress={() => setShowAllLangs((v) => !v)} hitSlop={8}>
                  <ThemedText style={[styles.langToggle, { color: tint }]}>
                    {showAllLangs ? t('sttUsageScreen:showLess') : t('sttUsageScreen:showAll')}
                  </ThemedText>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {/* Auto-detect chip */}
                <TouchableOpacity
                  style={[
                    styles.chip,
                    selectedLanguage === undefined
                      ? { backgroundColor: tint, borderColor: tint }
                      : { borderColor: icon + '40' },
                  ]}
                  onPress={() => setSelectedLanguage(undefined)}
                  disabled={isWorking}
                  activeOpacity={0.7}>
                  <ThemedText style={[styles.chipText, { color: selectedLanguage === undefined ? '#fff' : text }]}>
                    {t('sttUsageScreen:langAuto')}
                  </ThemedText>
                </TouchableOpacity>

                {(showAllLangs ? ALL_LANGUAGES : COMMON_LANGUAGES).map((lang) => {
                  const selected = selectedLanguage === lang.code;
                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.chip,
                        selected
                          ? { backgroundColor: tint, borderColor: tint }
                          : { borderColor: icon + '40' },
                      ]}
                      onPress={() => setSelectedLanguage(lang.code)}
                      disabled={isWorking}
                      activeOpacity={0.7}>
                      <ThemedText style={[styles.chipText, { color: selected ? '#fff' : text }]}>
                        {lang.label}
                      </ThemedText>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Error banner */}
          {error && (
            <View style={[styles.errorBanner, { backgroundColor: '#ef444415', borderColor: '#ef4444' }]}>
              <MaterialIcons name="error-outline" size={14} color="#ef4444" />
              <ThemedText style={styles.errorText}>{error}</ThemedText>
              <TouchableOpacity onPress={() => setError(null)} hitSlop={8}>
                <MaterialIcons name="close" size={14} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}

          {/* Mode tabs */}
          <View style={[styles.modeTabs, { borderColor: icon + '28' }]}>
            {(['mic', 'url'] as Mode[]).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.modeTab, mode === m && { backgroundColor: tint }]}
                onPress={() => setMode(m)}
                disabled={isWorking}
                activeOpacity={0.7}>
                <MaterialIcons
                  name={m === 'mic' ? 'mic' : 'link'}
                  size={16}
                  color={mode === m ? '#fff' : icon}
                />
                <ThemedText style={[styles.modeTabText, { color: mode === m ? '#fff' : icon }]}>
                  {t(m === 'mic' ? 'sttUsageScreen:modeMic' : 'sttUsageScreen:modeUrl')}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          {/* Transcription output */}
          <View style={[styles.outputCard, { borderColor: icon + '28' }]}>
            <View style={styles.outputHeader}>
              <ThemedText style={[styles.sectionLabel, { color: icon }]}>
                {t('sttUsageScreen:outputLabel')}
              </ThemedText>
              {displayText.length > 0 && (
                <TouchableOpacity
                  onPress={() => { setTranscription(null); setLiveText(''); }}
                  hitSlop={8}>
                  <MaterialIcons name="clear" size={16} color={icon} />
                </TouchableOpacity>
              )}
            </View>
            <ScrollView
              ref={scrollRef}
              style={styles.outputScroll}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
              {displayText ? (
                <ThemedText style={styles.outputText}>{displayText}</ThemedText>
              ) : (
                <ThemedText style={[styles.placeholderText, { color: icon }]}>
                  {isLive
                    ? t('sttUsageScreen:listening')
                    : t('sttUsageScreen:outputPlaceholder')}
                </ThemedText>
              )}
            </ScrollView>
          </View>

          {/* Action area */}
          <View style={styles.actionArea}>
            {mode === 'mic' ? (
              isLive ? (
                <TouchableOpacity
                  style={[styles.recordBtn, { backgroundColor: '#ef4444' }]}
                  onPress={handleStopLive}
                  activeOpacity={0.8}>
                  <MaterialIcons name="stop" size={24} color="#fff" />
                  <ThemedText style={styles.recordBtnText}>
                    {t('sttUsageScreen:stopBtn')}
                  </ThemedText>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.recordBtn, { backgroundColor: tint, opacity: canUseMic ? 1 : 0.45 }]}
                  onPress={handleStartLive}
                  disabled={!canUseMic || !hasModels}
                  activeOpacity={0.8}>
                  <MaterialIcons name="mic" size={24} color="#fff" />
                  <ThemedText style={styles.recordBtnText}>
                    {t('sttUsageScreen:startBtn')}
                  </ThemedText>
                </TouchableOpacity>
              )
            ) : (
              <View style={styles.urlRow}>
                <TextInput
                  style={[styles.urlInput, { borderColor: icon + '40', color: text, backgroundColor: background }]}
                  placeholder={t('sttUsageScreen:urlPlaceholder')}
                  placeholderTextColor={icon}
                  value={audioURL}
                  onChangeText={setAudioURL}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  editable={!isWorking}
                />
                <TouchableOpacity
                  style={[styles.urlBtn, { backgroundColor: tint, opacity: canTranscribeURL ? 1 : 0.45 }]}
                  onPress={handleTranscribeURL}
                  disabled={!canTranscribeURL || !hasModels}
                  activeOpacity={0.8}>
                  {isTranscribingURL ? (
                    <MaterialIcons name="hourglass-empty" size={20} color="#fff" />
                  ) : (
                    <MaterialIcons name="send" size={20} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>
            )}

            {mode === 'url' && (
              <ThemedText style={[styles.urlHint, { color: icon }]}>
                {t('sttUsageScreen:urlHint')}
              </ThemedText>
            )}
          </View>
        </KeyboardAvoidingView>
      </ThemedView>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, paddingTop: 60 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
    gap: 8,
  },
  backBtn: { marginLeft: -6, padding: 4 },
  headerTitle: { flex: 1 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginHorizontal: 24,
    marginBottom: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '600' },
  statusTime: { fontSize: 12 },
  noModelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  noModelText: { flex: 1, fontSize: 13 },
  noModelLink: { fontSize: 13, fontWeight: '600' },
  modelSection: { marginHorizontal: 24, marginBottom: 16, gap: 8 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    opacity: 0.6,
  },
  chips: { gap: 8 },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  langSection: { marginHorizontal: 24, marginBottom: 16, gap: 8 },
  langHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langToggle: { fontSize: 12, fontWeight: '600' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 24,
    marginBottom: 12,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 12, color: '#ef4444' },
  modeTabs: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  modeTabText: { fontSize: 14, fontWeight: '600' },
  outputCard: {
    flex: 1,
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 8,
  },
  outputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  outputScroll: { flex: 1 },
  outputText: { fontSize: 15, lineHeight: 24 },
  placeholderText: { fontSize: 14, fontStyle: 'italic', opacity: 0.6 },
  actionArea: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    gap: 8,
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 14,
  },
  recordBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  urlRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  urlInput: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  urlBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlHint: {
    fontSize: 12,
    opacity: 0.6,
    lineHeight: 17,
  },
});
