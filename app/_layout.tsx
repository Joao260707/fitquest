import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { ConfirmHost } from '@/components/ConfirmHost';
import { colors } from '@/lib/theme';
import { setupNotificationHandler } from '@/lib/reminders';
import { useStore } from '@/store/useStore';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();
setupNotificationHandler();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.card, primary: colors.primary, text: colors.text, border: colors.border },
};

/** Espera os dados salvos no aparelho carregarem antes de mostrar o app. */
function useHydrated() {
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    // Se o armazenamento falhar (ex.: navegador bloqueando), abre o app mesmo assim.
    const fallback = setTimeout(() => setHydrated(true), 2000);
    return () => {
      unsub();
      clearTimeout(fallback);
    };
  }, []);
  return hydrated;
}

export default function RootLayout() {
  const hydrated = useHydrated();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '800' },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="treino/[id]"
          options={{ title: 'Treino' }}
        />
        <Stack.Screen name="treinos/index" options={{ title: 'Meus treinos' }} />
        <Stack.Screen name="treinos/editar" options={{ title: 'Treino' }} />
        <Stack.Screen name="exercicios" options={{ title: 'Exercícios' }} />
        <Stack.Screen name="registrar" options={{ title: 'Registrar atividade' }} />
        <Stack.Screen name="dez-minutos" options={{ title: 'Só 10 minutos' }} />
      </Stack>
      <ConfirmHost />
    </ThemeProvider>
  );
}
