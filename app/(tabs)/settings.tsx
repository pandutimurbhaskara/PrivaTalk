import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSettingsStore } from '@/app/stores/use-settings-store';

type Language = 'en' | 'id';

const LANGUAGES: { code: Language; labelKey: 'settingsScreen:languageEn' | 'settingsScreen:languageId' }[] = [
  { code: 'en', labelKey: 'settingsScreen:languageEn' },
  { code: 'id', labelKey: 'settingsScreen:languageId' },
];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { language, setLanguage } = useSettingsStore();
  const tint = useThemeColor({}, 'tint');
  const icon = useThemeColor({}, 'icon');

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" tx="settingsScreen:title" style={styles.title} />

      <ThemedView style={styles.section}>
        <ThemedText type="defaultSemiBold" tx="settingsScreen:language" style={styles.sectionLabel} />
        {LANGUAGES.map((lang) => {
          const selected = language === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              style={[
                styles.option,
                { borderColor: selected ? tint : icon },
                selected && { backgroundColor: tint + '18' },
              ]}
              onPress={() => setLanguage(lang.code)}
              activeOpacity={0.7}>
              <View style={[styles.radio, { borderColor: selected ? tint : icon }]}>
                {selected && <View style={[styles.radioDot, { backgroundColor: tint }]} />}
              </View>
              <ThemedText
                tx={lang.labelKey}
                style={[styles.optionLabel, selected && { color: tint }]}
              />
            </TouchableOpacity>
          );
        })}
      </ThemedView>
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
    marginBottom: 40,
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    marginBottom: 4,
    opacity: 0.6,
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optionLabel: {
    fontSize: 16,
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
});
