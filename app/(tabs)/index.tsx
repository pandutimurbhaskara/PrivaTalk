import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';

type SpeechItem = {
  key: string;
  titleKey: 'speechScreen:tts' | 'speechScreen:stt';
  descriptionKey: 'speechScreen:ttsDescription' | 'speechScreen:sttDescription';
  icon: 'record-voice-over' | 'mic';
  route: string;
  available: boolean;
};

const SPEECH_ITEMS: SpeechItem[] = [
  {
    key: 'tts',
    titleKey: 'speechScreen:tts',
    descriptionKey: 'speechScreen:ttsDescription',
    icon: 'record-voice-over',
    route: '/speech/tts',
    available: true,
  },
  {
    key: 'stt',
    titleKey: 'speechScreen:stt',
    descriptionKey: 'speechScreen:sttDescription',
    icon: 'mic',
    route: '/speech/stt',
    available: false,
  },
];

export default function SpeechScreen() {
  const { t } = useTranslation();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" tx="speechScreen:title" style={styles.title} />
      <ThemedText type="default" tx="speechScreen:subtitle" style={[styles.subtitle, { color: icon }]} />

      <View style={styles.list}>
        {SPEECH_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.item,
              { borderColor: item.available ? icon + '33' : icon + '1a' },
              !item.available && styles.itemDisabled,
            ]}
            onPress={() => item.available && router.push(item.route as any)}
            activeOpacity={item.available ? 0.7 : 1}
            disabled={!item.available}>
            <View style={[styles.iconContainer, { backgroundColor: item.available ? tint + '18' : icon + '12' }]}>
              <MaterialIcons name={item.icon} size={24} color={item.available ? tint : icon} />
            </View>
            <View style={styles.itemContent}>
              <ThemedText
                type="defaultSemiBold"
                style={!item.available ? { color: icon } : undefined}>
                {t(item.titleKey)}
              </ThemedText>
              <ThemedText style={[styles.description, { color: icon }]}>
                {t(item.descriptionKey)}
              </ThemedText>
            </View>
            {item.available ? (
              <MaterialIcons name="chevron-right" size={20} color={icon} />
            ) : (
              <View style={[styles.soonBadge, { backgroundColor: icon + '18' }]}>
                <ThemedText style={[styles.soonText, { color: icon }]}>
                  {t('speechScreen:comingSoon')}
                </ThemedText>
              </View>
            )}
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
  itemDisabled: {
    opacity: 0.55,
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
  soonBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  soonText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
