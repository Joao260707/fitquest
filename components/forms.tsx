import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/lib/theme';

import { styles, type IconName } from './ui';

/** Painel que sobe de baixo da tela. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: '#000a' }} onPress={onClose} accessibilityLabel="Fechar" />
        <View
          style={{
            maxHeight: '80%',
            backgroundColor: colors.card,
            borderTopLeftRadius: radius.lg + 4,
            borderTopRightRadius: radius.lg + 4,
            borderWidth: 1,
            borderColor: colors.border,
            paddingBottom: insets.bottom + spacing.lg,
          }}>
          <View style={[styles.row, { justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.sm }]}>
            <Text style={styles.h2}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fechar">
              <Ionicons name="close" size={26} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Linha clicável dentro de um Sheet ou lista. */
export function ListItem({ icon, iconColor = colors.text, label, sublabel, onPress, left, right, danger }: {
  icon?: IconName;
  iconColor?: string;
  label: string;
  sublabel?: string;
  onPress: () => void;
  left?: ReactNode;
  right?: ReactNode;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { minHeight: 52, padding: spacing.md, borderRadius: radius.md, backgroundColor: pressed ? colors.cardAlt : colors.bg + '80' }]}>
      {left}
      {icon ? <Ionicons name={icon} size={22} color={danger ? colors.danger : iconColor} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[styles.body, { fontWeight: '600' }, danger && { color: colors.danger }]}>{label}</Text>
        {sublabel ? <Text style={styles.small}>{sublabel}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={[styles.small, { fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }]}>{children}</Text>;
}

const inputStyle = {
  color: colors.text,
  fontSize: 17,
  backgroundColor: colors.cardAlt,
  borderRadius: radius.md,
  paddingHorizontal: 14,
  paddingVertical: 12,
  borderWidth: 1,
  borderColor: colors.border,
} as const;

export function TextField({ label, value, onChange, placeholder, multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[inputStyle, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

/** Campo numérico. Aceita vírgula ou ponto. `undefined` quando vazio. */
export function NumberField({ label, value, onChange, suffix, decimals = false }: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  suffix?: string;
  decimals?: boolean;
}) {
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 90 }}>
      <Label>{label}</Label>
      <View style={[inputStyle, { flexDirection: 'row', alignItems: 'center', paddingVertical: 0 }]}>
        <TextInput
          value={value === undefined ? '' : String(value).replace('.', ',')}
          onChangeText={(t) => {
            const clean = t.replace(',', '.').replace(decimals ? /[^0-9.]/g : /[^0-9]/g, '');
            if (clean === '') return onChange(undefined);
            const n = Number(clean);
            if (!Number.isNaN(n)) onChange(n);
          }}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          style={{ flex: 1, color: colors.text, fontSize: 17, paddingVertical: 12, minWidth: 30 }}
        />
        {suffix ? <Text style={styles.muted}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

/** Grupo de opções (escolha única). */
export function Segmented<T extends string>({ options, value, onChange, color = colors.primary }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  color?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: radius.pill,
              backgroundColor: active ? color : colors.cardAlt,
              borderWidth: 1,
              borderColor: active ? color : colors.border,
            }}>
            <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Botões − valor + */
export function Stepper({ value, onChange, min = 0, max = 99, step = 1, suffix }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const btn = (icon: IconName, delta: number, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(Math.max(min, Math.min(max, value + delta)))}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={delta > 0 ? 'Aumentar' : 'Diminuir'}
      style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}>
      <Ionicons name={icon} size={22} color={colors.text} />
    </Pressable>
  );
  return (
    <View style={[styles.row, { gap: 10 }]}>
      {btn('remove', -step, value <= min)}
      <Text style={[styles.h2, { minWidth: 36, textAlign: 'center' }]}>
        {value}
        {suffix ? <Text style={styles.muted}> {suffix}</Text> : null}
      </Text>
      {btn('add', step, value >= max)}
    </View>
  );
}

/** Botão secundário compacto. */
export function SmallButton({ label, icon, onPress, color = colors.text, bg = colors.cardAlt }: { label: string; icon?: IconName; onPress: () => void; color?: string; bg?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, borderRadius: radius.md, backgroundColor: bg, opacity: pressed ? 0.7 : 1 }]}>
      {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
      <Text style={{ color, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

/** Confirmação que funciona no celular e na web. */
export function confirmAction(title: string, message: string, onYes: () => void, yesLabel = 'Confirmar') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}
