import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import {
  type Conversation,
  deleteConversation,
  generateId,
  getDownloadedLLMModels,
  LLM_MODEL_LABELS,
  loadConversations,
} from '@/app/stores/conversations';

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function ChatListScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');
  const background = useThemeColor({}, 'background');

  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);

  // Refresh list whenever tab comes into focus (e.g. after returning from chat)
  useFocusEffect(
    useCallback(() => {
      setConversations(loadConversations());
    }, [])
  );

  const handleNewChat = () => {
    const downloaded = getDownloadedLLMModels();
    if (downloaded.length === 0) {
      Alert.alert(
        t('chatScreen:noModelsTitle'),
        t('chatScreen:noModelsMessage'),
        [
          { text: t('common:cancel'), style: 'cancel' },
          { text: t('chatScreen:goToResources'), onPress: () => router.push('/(tabs)/resources') },
        ]
      );
      return;
    }
    router.push(`/chat/${generateId()}`);
  };

  const handleDeleteConversation = (id: string, title: string) => {
    Alert.alert(
      t('chatScreen:deleteTitle'),
      t('chatScreen:deleteMessage', { title }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        {
          text: t('common:delete'),
          style: 'destructive',
          onPress: () => {
            deleteConversation(id);
            setConversations((prev) => prev.filter((c) => c.id !== id));
          },
        },
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText type="title">{t('chatScreen:title')}</ThemedText>
        <TouchableOpacity
          style={[styles.newChatBtn, { backgroundColor: tint }]}
          onPress={handleNewChat}
          activeOpacity={0.8}>
          <MaterialIcons name="add" size={20} color="#fff" />
          <ThemedText style={styles.newChatBtnText}>{t('chatScreen:newChat')}</ThemedText>
        </TouchableOpacity>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: tint + '18' }]}>
            <MaterialIcons name="chat" size={36} color={tint} />
          </View>
          <ThemedText type="defaultSemiBold" style={styles.emptyTitle}>
            {t('chatScreen:emptyTitle')}
          </ThemedText>
          <ThemedText style={[styles.emptySubtitle, { color: icon }]}>
            {t('chatScreen:emptySubtitle')}
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, { borderColor: icon + '28', backgroundColor: background }]}
              onPress={() => router.push(`/chat/${item.id}`)}
              onLongPress={() => handleDeleteConversation(item.id, item.title)}
              activeOpacity={0.7}>
              {/* Avatar */}
              <View style={[styles.avatar, { backgroundColor: tint + '18' }]}>
                <MaterialIcons name="smart-toy" size={20} color={tint} />
              </View>

              {/* Content */}
              <View style={styles.itemContent}>
                <View style={styles.itemTop}>
                  <ThemedText type="defaultSemiBold" style={styles.itemTitle} numberOfLines={1}>
                    {item.title}
                  </ThemedText>
                  <ThemedText style={[styles.itemTime, { color: icon }]}>
                    {formatRelativeTime(item.lastMessageAt)}
                  </ThemedText>
                </View>
                <ThemedText style={[styles.itemPreview, { color: icon }]} numberOfLines={1}>
                  {item.preview || t('chatScreen:noPreview')}
                </ThemedText>
                <View style={[styles.modelTag, { backgroundColor: icon + '14' }]}>
                  <ThemedText style={[styles.modelTagText, { color: icon }]}>
                    {LLM_MODEL_LABELS[item.modelName] ?? item.modelName}
                  </ThemedText>
                </View>
              </View>

              <MaterialIcons name="chevron-right" size={18} color={icon} />
            </TouchableOpacity>
          )}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  newChatBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 3,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15,
  },
  itemTime: {
    fontSize: 12,
  },
  itemPreview: {
    fontSize: 13,
    lineHeight: 18,
  },
  modelTag: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginTop: 2,
  },
  modelTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.7,
  },
});
