import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatClock, useNow } from '@/hooks/useNow';
import { colors, radius, spacing } from '@/lib/theme';
import { useStore } from '@/store/useStore';

import { ProgressBar, styles } from '../ui';

export function buzz() {
  try {
    Vibration.vibrate(Platform.OS === 'android' ? [0, 400, 150, 400] : 400);
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // sem vibração neste aparelho
  }
}

/** Barra fixa no rodapé com a contagem do descanso. Vibra quando acaba. */
export function RestTimer() {
  const rest = useStore((s) => s.active?.rest);
  const updateActive = useStore((s) => s.updateActive);
  const insets = useSafeAreaInsets();
  const now = useNow(250, !!rest);
  const buzzedFor = useRef<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const remaining = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0;

  useEffect(() => {
    if (rest && remaining <= 0 && buzzedFor.current !== rest.endsAt) {
      buzzedFor.current = rest.endsAt;
      buzz();
      setFinishedAt(Date.now());
    }
  }, [rest, remaining]);

  // Mostra "Bora!" por 4 segundos e some.
  useEffect(() => {
    if (!finishedAt) return;
    const t = setTimeout(() => {
      setFinishedAt(null);
      updateActive((a) => (a.rest && a.rest.endsAt <= Date.now() ? { ...a, rest: undefined } : a));
    }, 4000);
    return () => clearTimeout(t);
  }, [finishedAt, updateActive]);

  if (!rest) return null;

  const done = remaining <= 0;
  const adjust = (sec: number) =>
    updateActive((a) => (a.rest ? { ...a, rest: { ...a.rest, endsAt: Math.max(Date.now(), a.rest.endsAt + sec * 1000), totalSec: Math.max(1, a.rest.totalSec + sec) } } : a));
  const skip = () => updateActive((a) => ({ ...a, rest: undefined }));

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        padding: spacing.lg,
        paddingBottom: insets.bottom + spacing.lg,
        backgroundColor: done ? colors.success : colors.primarySoft,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
        borderTopWidth: 1,
        borderColor: done ? colors.success : colors.primary,
        gap: spacing.sm,
      }}>
      {done ? (
        <Pressable onPress={skip} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={[styles.h1, { color: '#fff' }]}>Bora! Próxima série 💪</Text>
          <Text style={{ color: '#fff' }}>Toque para fechar</Text>
        </Pressable>
      ) : (
        <>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View>
              <Text style={styles.small}>Descanso · {rest.label}</Text>
              <Text style={{ color: colors.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }} accessibilityLiveRegion="polite">
                {formatClock(remaining)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <RestButton label="−15" onPress={() => adjust(-15)} />
              <RestButton label="+15" onPress={() => adjust(15)} />
              <RestButton label="Pular" onPress={skip} strong />
            </View>
          </View>
          <ProgressBar progress={1 - remaining / rest.totalSec} color={colors.primary} height={6} />
        </>
      )}
    </View>
  );
}

function RestButton({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ minWidth: 52, height: 48, paddingHorizontal: 10, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: strong ? colors.primary : colors.card, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
