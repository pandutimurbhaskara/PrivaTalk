import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';

const RESOURCE_ITEMS = [
  {
    key: 'tts',
    titleKey: 'resourcesScreen:textToSpeech',
    descriptionKey: 'resourcesScreen:textToSpeechDescription',
    icon: 'record-voice-over' as const,
    route: '/resources/tts',
  },
  {
    key: 'llm',
    titleKey: 'resourcesScreen:languageModel',
    descriptionKey: 'resourcesScreen:languageModelDescription',
    icon: 'smart-toy' as const,
    route: '/resources/llm',
  },
  {
    key: 'stt',
    titleKey: 'resourcesScreen:speechToText',
    descriptionKey: 'resourcesScreen:speechToTextDescription',
    icon: 'mic' as const,
    route: '/resources/stt',
  },
] as const;

export default function ResourcesScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" tx="resourcesScreen:title" style={styles.title} />
      <ThemedText type="default" tx="resourcesScreen:subtitle" style={[styles.subtitle, { color: icon }]} />

      <View style={styles.list}>
        {RESOURCE_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.item, { borderColor: icon + '33' }]}
            onPress={() => router.push(item.route)}
            activeOpacity={0.7}>
            <View style={[styles.iconContainer, { backgroundColor: tint + '18' }]}>
              <MaterialIcons name={item.icon} size={24} color={tint} />
            </View>
            <View style={styles.itemContent}>
              <ThemedText type="defaultSemiBold">{t(item.titleKey)}</ThemedText>
              <ThemedText style={[styles.description, { color: icon }]}>
                {t(item.descriptionKey)}
              </ThemedText>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={icon} />
          </TouchableOpacity>
        ))}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 32,
    opacity: 0.7,
  },
  list: {
    gap: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 2,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
});
