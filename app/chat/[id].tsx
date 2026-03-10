import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLLM, type Message } from 'react-native-executorch';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import {
  ALL_LLM_MODELS,
  LLM_MODEL_LABELS,
  type LLMModelConfig,
  type StoredMessage,
  buildConversation,
  getDownloadedLLMModels,
  getLLMModelConfig,
  loadConversation,
  upsertConversation,
} from '@/app/stores/conversations';

// ─── Model picker sheet ───────────────────────────────────────────────────────

function ModelPickerRow({
  models,
  selectedName,
  onSelect,
  disabled,
  tint,
  icon,
}: {
  models: LLMModelConfig[];
  selectedName: string;
  onSelect: (m: LLMModelConfig) => void;
  disabled: boolean;
  tint: string;
  icon: string;
}) {
  return (
    <View style={modelPickerStyles.row}>
      <MaterialIcons name="smart-toy" size={16} color={icon} />
      <FlatList
        horizontal
        data={models}
        keyExtractor={(m) => m.modelName}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={modelPickerStyles.chips}
        renderItem={({ item }) => {
          const selected = item.modelName === selectedName;
          return (
            <TouchableOpacity
              style={[
                modelPickerStyles.chip,
                selected
                  ? { backgroundColor: tint, borderColor: tint }
                  : { borderColor: icon + '40' },
              ]}
              onPress={() => onSelect(item)}
              disabled={disabled}
              activeOpacity={0.7}>
              <ThemedText
                style={[
                  modelPickerStyles.chipText,
                  { color: selected ? '#fff' : icon },
                ]}>
                {LLM_MODEL_LABELS[item.modelName] ?? item.modelName}
              </ThemedText>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const modelPickerStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chips: { gap: 6 },
  chip: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
});

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({
  message,
  tint,
  icon,
  background,
}: {
  message: StoredMessage | Message;
  tint: string;
  icon: string;
  background: string;
}) {
  const isUser = message.role === 'user';
  return (
    <View style={[bubbleStyles.row, isUser ? bubbleStyles.rowUser : bubbleStyles.rowAssistant]}>
      {!isUser && (
        <View style={[bubbleStyles.avatar, { backgroundColor: tint + '18' }]}>
          <MaterialIcons name="smart-toy" size={16} color={tint} />
        </View>
      )}
      <View
        style={[
          bubbleStyles.bubble,
          isUser
            ? { backgroundColor: tint, borderBottomRightRadius: 4 }
            : { backgroundColor: icon + '12', borderBottomLeftRadius: 4, borderColor: icon + '20', borderWidth: 1 },
        ]}>
        <ThemedText
          style={[
            bubbleStyles.text,
            { color: isUser ? '#fff' : undefined },
          ]}>
          {message.content}
        </ThemedText>
      </View>
    </View>
  );
}

const bubbleStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 4,
    paddingHorizontal: 16,
    gap: 8,
  },
  rowUser: { justifyContent: 'flex-end' },
  rowAssistant: { justifyContent: 'flex-start' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bubble: {
    maxWidth: '80%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  text: { fontSize: 15, lineHeight: 22 },
});

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator({ tint }: { tint: string }) {
  return (
    <View style={[bubbleStyles.row, bubbleStyles.rowAssistant]}>
      <View style={[bubbleStyles.avatar, { backgroundColor: tint + '18' }]}>
        <MaterialIcons name="smart-toy" size={16} color={tint} />
      </View>
      <View style={[bubbleStyles.bubble, { backgroundColor: tint + '12' }]}>
        <ThemedText style={{ color: tint, fontSize: 18, letterSpacing: 2 }}>···</ThemedText>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');
  const background = useThemeColor({}, 'background');
  const text = useThemeColor({}, 'text');

  // Load existing conversation (null = brand new chat)
  const [storedConv] = useState(() => loadConversation(id));
  const downloadedModels = getDownloadedLLMModels();

  // Model selection — locked to stored model for existing conversations
  const [selectedModel, setSelectedModel] = useState<LLMModelConfig>(
    () =>
      (storedConv ? getLLMModelConfig(storedConv.modelName) : null) ??
      downloadedModels[0] ??
      ALL_LLM_MODELS[0]
  );
  const modelLocked = storedConv !== null;

  // useLLM — always called (never conditional), preventLoad when no real model selected
  const hasDownloaded = downloadedModels.length > 0;
  const llm = useLLM({
    model: selectedModel,
    preventLoad: !hasDownloaded,
  });

  // Restore history once model is ready
  const [historyRestored, setHistoryRestored] = useState(false);
  const { configure } = llm;
  useEffect(() => {
    if (llm.isReady && !historyRestored && storedConv && storedConv.messages.length > 0) {
      configure({
        chatConfig: {
          initialMessageHistory: storedConv.messages as Message[],
        },
      });
      setHistoryRestored(true);
    }
  }, [llm.isReady, historyRestored, storedConv, configure]);

  // Display messages: prefer live hook state; fall back to stored while restoring
  const displayMessages: Array<StoredMessage | Message> =
    llm.messageHistory.length > 0
      ? (llm.messageHistory as StoredMessage[])
      : (storedConv?.messages ?? []);

  // Persist after each completed exchange
  useEffect(() => {
    if (!llm.isGenerating && llm.messageHistory.length > 0) {
      const conv = buildConversation(
        id,
        selectedModel.modelName,
        llm.messageHistory as StoredMessage[],
        storedConv?.createdAt
      );
      upsertConversation(conv);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [llm.isGenerating]);

  // Input & sending
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const canSend = llm.isReady && !llm.isGenerating && input.trim().length > 0;

  const handleSend = useCallback(async () => {
    if (!canSend) return;
    const msg = input.trim();
    setInput('');
    setError(null);
    try {
      await llm.sendMessage(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [canSend, input, llm]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (displayMessages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [displayMessages.length, llm.isGenerating]);

  const progressPct = Math.round(llm.downloadProgress * 100);

  const headerTitle =
    storedConv?.title ??
    (displayMessages.length > 0
      ? (displayMessages[0] as StoredMessage).content.slice(0, 30)
      : t('chatScreen:newChatTitle'));

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ThemedView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <MaterialIcons name="chevron-left" size={28} color={tint} />
          </TouchableOpacity>
          <ThemedText type="defaultSemiBold" style={styles.headerTitle} numberOfLines={1}>
            {headerTitle}
          </ThemedText>
        </View>

        {/* Model picker — only when no stored model */}
        {!modelLocked && downloadedModels.length > 0 && (
          <ModelPickerRow
            models={downloadedModels}
            selectedName={selectedModel.modelName}
            onSelect={setSelectedModel}
            disabled={llm.isGenerating}
            tint={tint}
            icon={icon}
          />
        )}

        {/* Model tag for locked convs */}
        {modelLocked && (
          <View style={styles.lockedModelRow}>
            <MaterialIcons name="smart-toy" size={13} color={icon} />
            <ThemedText style={[styles.lockedModelText, { color: icon }]}>
              {LLM_MODEL_LABELS[selectedModel.modelName] ?? selectedModel.modelName}
            </ThemedText>
          </View>
        )}

        {/* Loading state */}
        {!llm.isReady && !llm.error && hasDownloaded && (
          <View style={[styles.loadingBanner, { backgroundColor: tint + '14' }]}>
            <ThemedText style={[styles.loadingText, { color: tint }]}>
              {t('chatScreen:loadingModel')} {progressPct}%
            </ThemedText>
            <View style={[styles.loadingTrack, { backgroundColor: tint + '30' }]}>
              <View style={[styles.loadingFill, { width: `${progressPct}%`, backgroundColor: tint }]} />
            </View>
          </View>
        )}

        {/* No model downloaded */}
        {!hasDownloaded && (
          <View style={styles.noModelBanner}>
            <MaterialIcons name="info-outline" size={16} color={icon} />
            <ThemedText style={[styles.noModelText, { color: icon }]}>
              {t('chatScreen:noModelsInline')}
            </ThemedText>
            <TouchableOpacity onPress={() => router.push('/(tabs)/resources')} activeOpacity={0.7}>
              <ThemedText style={[styles.noModelLink, { color: tint }]}>
                {t('chatScreen:goToResources')}
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Error banner */}
        {(error ?? llm.error) && (
          <View style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={14} color="#ef4444" />
            <ThemedText style={styles.errorText}>{error ?? String(llm.error)}</ThemedText>
            <TouchableOpacity onPress={() => setError(null)} hitSlop={8}>
              <MaterialIcons name="close" size={14} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}

        {/* Message list */}
        {displayMessages.length === 0 && llm.isReady ? (
          <View style={styles.emptyChat}>
            <View style={[styles.emptyChatIcon, { backgroundColor: tint + '14' }]}>
              <MaterialIcons name="smart-toy" size={32} color={tint} />
            </View>
            <ThemedText type="defaultSemiBold" style={styles.emptyChatTitle}>
              {t('chatScreen:emptyChat')}
            </ThemedText>
            <ThemedText style={[styles.emptyChatSub, { color: icon }]}>
              {LLM_MODEL_LABELS[selectedModel.modelName] ?? selectedModel.modelName}
            </ThemedText>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={displayMessages}
            keyExtractor={(_, i) => String(i)}
            style={styles.messageList}
            contentContainerStyle={styles.messageListContent}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={
              llm.isGenerating ? (
                llm.response ? (
                  <MessageBubble
                    message={{ role: 'assistant', content: llm.response }}
                    tint={tint}
                    icon={icon}
                    background={background}
                  />
                ) : (
                  <TypingIndicator tint={tint} />
                )
              ) : null
            }
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                tint={tint}
                icon={icon}
                background={background}
              />
            )}
          />
        )}

        {/* Input bar */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}>
          <View style={[styles.inputBar, { borderColor: icon + '28', backgroundColor: background }]}>
            <TextInput
              style={[styles.input, { color: text, backgroundColor: icon + '0e' }]}
              placeholder={t('chatScreen:inputPlaceholder')}
              placeholderTextColor={icon}
              value={input}
              onChangeText={setInput}
              multiline
              returnKeyType="default"
              editable={llm.isReady && !llm.isGenerating}
            />
            {llm.isGenerating ? (
              <TouchableOpacity
                style={[styles.sendBtn, { backgroundColor: '#ef4444' }]}
                onPress={llm.interrupt}
                activeOpacity={0.8}>
                <MaterialIcons name="stop" size={20} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.sendBtn, { backgroundColor: tint, opacity: canSend ? 1 : 0.4 }]}
                onPress={handleSend}
                disabled={!canSend}
                activeOpacity={0.8}>
                <MaterialIcons name="send" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </KeyboardAvoidingView>
      </ThemedView>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 4,
  },
  backBtn: { padding: 4, marginLeft: -4 },
  headerTitle: { flex: 1, fontSize: 17 },
  lockedModelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 24,
    paddingBottom: 6,
    opacity: 0.6,
  },
  lockedModelText: { fontSize: 12, fontWeight: '600' },
  loadingBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  loadingText: { fontSize: 13, fontWeight: '600' },
  loadingTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  loadingFill: { height: '100%', borderRadius: 2 },
  noModelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  noModelText: { flex: 1, fontSize: 13 },
  noModelLink: { fontSize: 13, fontWeight: '600' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#ef444415',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  errorText: { flex: 1, fontSize: 12, color: '#ef4444' },
  messageList: { flex: 1 },
  messageListContent: { paddingVertical: 12 },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyChatIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyChatTitle: { fontSize: 17, textAlign: 'center' },
  emptyChatSub: { fontSize: 13, textAlign: 'center', opacity: 0.7 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    fontSize: 15,
    lineHeight: 21,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
