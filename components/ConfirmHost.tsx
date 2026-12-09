import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/lib/theme';

import { styles } from './ui';

interface Request {
  title: string;
  message: string;
  yesLabel: string;
  onYes: () => void;
}

let show: ((r: Request) => void) | null = null;

/** Pede confirmação com um diálogo do próprio app (funciona igual no celular e na web). */
export function confirmAction(title: string, message: string, onYes: () => void, yesLabel = 'Confirmar') {
  if (show) show({ title, message, onYes, yesLabel });
  else onYes();
}

/** Coloque uma vez na raiz do app. */
export function ConfirmHost() {
  const [req, setReq] = useState<Request | null>(null);
  useEffect(() => {
    show = setReq;
    return () => {
      show = null;
    };
  }, []);

  const close = () => setReq(null);

  return (
    <Modal visible={!!req} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: '#000b', justifyContent: 'center', padding: spacing.xl }} onPress={close}>
        <Pressable style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md, borderWidth: 1, borderColor: colors.border, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          <Text style={styles.h2}>{req?.title}</Text>
          <Text style={styles.muted}>{req?.message}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <Pressable onPress={close} accessibilityRole="button" style={[btn, { backgroundColor: colors.cardAlt }]}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const r = req;
                close();
                r?.onYes();
              }}
              accessibilityRole="button"
              style={[btn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{req?.yesLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const btn = { flex: 1, minHeight: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' } as const;
