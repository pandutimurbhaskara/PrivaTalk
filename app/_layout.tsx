import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import 'react-native-reanimated';
import { initExecutorch } from 'react-native-executorch';
import { ExpoResourceFetcher } from 'react-native-executorch-expo-resource-fetcher';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { initI18n } from '@/app/i18n';
import { useSettingsStore } from '@/app/stores/use-settings-store';

initExecutorch({
  resourceFetcher: ExpoResourceFetcher,
});

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [i18nReady, setI18nReady] = useState(false);
  const initialLanguage = useRef(useSettingsStore.getState().language);

  useEffect(() => {
    initI18n().then((i18n) => {
      i18n.changeLanguage(initialLanguage.current);
      setI18nReady(true);
    });
  }, []);

  if (!i18nReady) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="resources/tts" options={{ headerShown: false }} />
        <Stack.Screen name="resources/llm" options={{ headerShown: false }} />
        <Stack.Screen name="resources/stt" options={{ headerShown: false }} />
        <Stack.Screen name="speech/tts" options={{ headerShown: false }} />
        <Stack.Screen name="speech/stt" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
