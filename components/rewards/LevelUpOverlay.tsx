import { useEffect } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { avatarForLevel, titleForLevel } from '@/lib/gamification';
import { colors, radius } from '@/lib/theme';

import { styles } from '../ui';

const CONFETTI = ['🎉', '✨', '⭐', '💪', '🔥', '🏆', '⚡', '🎊', '✨', '⭐', '🎉', '💥'];

function Confetti({ index, height }: { index: number; height: number }) {
  const y = useSharedValue(-60);
  const r = useSharedValue(0);
  useEffect(() => {
    const delay = (index % 6) * 140;
    y.value = withDelay(delay, withRepeat(withTiming(height + 60, { duration: 2400 + (index % 4) * 300, easing: Easing.linear }), -1));
    r.value = withDelay(delay, withRepeat(withTiming(360, { duration: 2000, easing: Easing.linear }), -1));
  }, [height, index, r, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  return (
    <Animated.Text style={[{ position: 'absolute', top: 0, left: `${(index * 83) % 100}%`, fontSize: 26 }, style]} accessible={false}>
      {CONFETTI[index % CONFETTI.length]}
    </Animated.Text>
  );
}

/** Comemoração de subida de nível, em tela cheia. */
export function LevelUpOverlay({ level, previousLevel, onClose }: { level: number; previousLevel: number; onClose: () => void }) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const scale = useSharedValue(reduced ? 1 : 0);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    scale.value = withSequence(withSpring(1.25, { damping: 6 }), withSpring(1, { damping: 10 }));
    glow.value = withRepeat(withTiming(1, { duration: 1200 }), -1, true);
  }, [glow, reduced, scale]);

  const avatarStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.35 + glow.value * 0.45, transform: [{ scale: 1 + glow.value * 0.15 }] }));

  const newTitle = titleForLevel(level) !== titleForLevel(previousLevel) ? titleForLevel(level) : null;
  const newAvatar = avatarForLevel(level) !== avatarForLevel(previousLevel);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: '#05070D', alignItems: 'center', justifyContent: 'center', padding: 24, overflow: 'hidden' }} accessibilityLabel="Continuar">
        {!reduced ? CONFETTI.map((_, i) => <Confetti key={i} index={i} height={height} />) : null}
        <View style={{ alignItems: 'center', justifyContent: 'center', width: 220, height: 220 }}>
          <Animated.View style={[{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.primary }, glowStyle]} />
          <Animated.View style={[{ width: 150, height: 150, borderRadius: 48, backgroundColor: colors.primarySoft, borderWidth: 3, borderColor: colors.xp, alignItems: 'center', justifyContent: 'center' }, avatarStyle]}>
            <Text style={{ fontSize: 84 }}>{avatarForLevel(level)}</Text>
          </Animated.View>
        </View>
        <Text style={[styles.small, { color: colors.xp, fontWeight: '800', marginTop: 24, fontSize: 16 }]}>SUBIU DE NÍVEL!</Text>
        <Text style={{ color: colors.text, fontSize: 64, fontWeight: '900' }} accessibilityRole="header">
          Nível {level}
        </Text>
        {newTitle ? (
          <View style={{ backgroundColor: colors.xp + '26', borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 8, marginTop: 8 }}>
            <Text style={{ color: colors.xp, fontWeight: '800', fontSize: 16 }}>Novo título: {newTitle}</Text>
          </View>
        ) : null}
        {newAvatar ? <Text style={[styles.muted, { marginTop: 8 }]}>Seu avatar evoluiu!</Text> : null}
        <View style={{ marginTop: 32, backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: 40, paddingVertical: 16 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>Continuar</Text>
        </View>
      </Pressable>
    </Modal>
  );
}
