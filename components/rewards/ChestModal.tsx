import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import type { ChestReward } from '@/lib/rewards';
import { colors, radius } from '@/lib/theme';
import { useStore } from '@/store/useStore';

import { styles } from '../ui';

/** Baú semanal: balança até ser tocado, depois mostra a recompensa. */
export function ChestModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const openChest = useStore((s) => s.openChest);
  const reduced = useReducedMotion();
  const [reward, setReward] = useState<ChestReward | null>(null);
  const shake = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    setReward(null);
    pop.value = 0;
    if (!reduced) shake.value = withRepeat(withSequence(withTiming(-8, { duration: 90 }), withTiming(8, { duration: 90 }), withTiming(0, { duration: 90 }), withTiming(0, { duration: 600 })), -1);
  }, [visible, reduced, shake, pop]);

  const chestStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }] }));
  const rewardStyle = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ scale: 0.6 + pop.value * 0.4 }] }));

  const open = () => {
    if (reward) return;
    const r = openChest();
    if (!r) return onClose();
    shake.value = 0;
    pop.value = reduced ? 1 : withSpring(1, { damping: 8 });
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setReward(r);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#05070Df7', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Text style={styles.h1}>{reward ? 'Você ganhou!' : 'Baú da semana'}</Text>
        {!reward ? (
          <>
            <Pressable onPress={open} accessibilityRole="button" accessibilityLabel="Abrir baú">
              <Animated.Text style={[{ fontSize: 140 }, chestStyle]}>🎁</Animated.Text>
            </Pressable>
            <Text style={styles.muted}>Toque no baú para abrir</Text>
          </>
        ) : (
          <Animated.View style={[{ alignItems: 'center', gap: 12 }, rewardStyle]}>
            <Text style={{ fontSize: 90 }}>{reward.shield ? '🛡️' : '🪙'}</Text>
            <View style={{ backgroundColor: colors.gold + '26', borderRadius: radius.lg, paddingHorizontal: 24, paddingVertical: 12 }}>
              <Text style={{ color: colors.gold, fontSize: 32, fontWeight: '900' }}>+{reward.coins} moedas</Text>
            </View>
            {reward.shield ? (
              <View style={{ backgroundColor: '#60A5FA26', borderRadius: radius.lg, paddingHorizontal: 24, paddingVertical: 12 }}>
                <Text style={{ color: '#60A5FA', fontSize: 22, fontWeight: '900' }}>+1 escudo de sequência!</Text>
              </View>
            ) : null}
            <Pressable onPress={onClose} accessibilityRole="button" style={{ marginTop: 16, backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: 40, paddingVertical: 16 }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>Pegar recompensa</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}
