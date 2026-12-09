import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, modalityInfo, radius, spacing } from '@/lib/theme';
import type { Modality } from '@/lib/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, title, subtitle }: { children: ReactNode; title?: string; subtitle?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xl * 2, gap: spacing.lg }}>
      {title ? (
        <View>
          <Text style={styles.h1}>{title}</Text>
          {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
        </View>
      ) : null}
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.h2}>{children}</Text>
      {right}
    </View>
  );
}

export function ProgressBar({ progress, color = colors.primary, height = 10 }: { progress: number; color?: string; height?: number }) {
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: colors.cardAlt, overflow: 'hidden' }}>
      <View style={{ width: `${p * 100}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} />
    </View>
  );
}

export function BigButton({ label, icon, onPress, color = colors.primary, disabled }: { label: string; icon?: IconName; onPress: () => void; color?: string; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.bigButton, { backgroundColor: color, opacity: disabled ? 0.4 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {icon ? <Ionicons name={icon} size={24} color="#fff" /> : null}
      <Text style={styles.bigButtonText}>{label}</Text>
    </Pressable>
  );
}

export function ModalityIcon({ modality, size = 40 }: { modality: Modality; size?: number }) {
  const info = modalityInfo[modality];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: info.color + '26', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={info.icon as IconName} size={size * 0.55} color={info.color} />
    </View>
  );
}

export function Pill({ label, color = colors.primary }: { label: string; color?: string }) {
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: color + '26' }}>
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function ComingSoon({ stage, items }: { stage: string; items: string[] }) {
  return (
    <Card style={{ borderStyle: 'dashed', borderColor: colors.primary + '66' }}>
      <Text style={[styles.h3, { color: colors.xp }]}>🔒 Chega na {stage}</Text>
      {items.map((i) => (
        <Text key={i} style={[styles.muted, { marginTop: 4 }]}>• {i}</Text>
      ))}
    </Card>
  );
}

export const styles = StyleSheet.create({
  h1: { color: colors.text, fontSize: 28, fontWeight: '800' },
  h2: { color: colors.text, fontSize: 20, fontWeight: '800' },
  h3: { color: colors.text, fontSize: 16, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15 },
  muted: { color: colors.textMuted, fontSize: 14 },
  small: { color: colors.textMuted, fontSize: 12 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bigButton: { minHeight: 60, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  bigButtonText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
