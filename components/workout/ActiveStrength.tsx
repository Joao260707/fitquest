import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { describeSets, lastPerformance } from '@/lib/history';
import { colors, modalityInfo, radius } from '@/lib/theme';
import type { ActiveBlock, ActiveSet, ActiveWorkout } from '@/lib/types';
import { useStore } from '@/store/useStore';

import { Card, styles } from '../ui';

function MiniNumber({ value, onChange, suffix, decimals, label }: { value?: number; onChange: (v?: number) => void; suffix: string; decimals?: boolean; label: string }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt, borderRadius: radius.md, paddingHorizontal: 10, minHeight: 48 }}>
      <TextInput
        value={value === undefined ? '' : String(value).replace('.', ',')}
        onChangeText={(t) => {
          const clean = t.replace(',', '.').replace(decimals ? /[^0-9.]/g : /[^0-9]/g, '');
          if (clean === '') return onChange(undefined);
          const n = Number(clean);
          if (!Number.isNaN(n)) onChange(n);
        }}
        keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
        selectTextOnFocus
        placeholder="–"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        style={{ flex: 1, color: colors.text, fontSize: 20, fontWeight: '700', paddingVertical: 8, minWidth: 20 }}
      />
      <Text style={styles.small}>{suffix}</Text>
    </View>
  );
}

export function ActiveStrength({ active }: { active: ActiveWorkout }) {
  const { exercises, sessions, updateActive } = useStore();
  const color = modalityInfo[active.modality].color;
  const blocks = active.blocks ?? [];

  const setBlock = (bi: number, fn: (b: ActiveBlock) => ActiveBlock) =>
    updateActive((a) => ({ ...a, blocks: a.blocks?.map((b, i) => (i === bi ? fn(b) : b)) }));
  const setSet = (bi: number, si: number, patch: Partial<ActiveSet>) =>
    setBlock(bi, (b) => ({ ...b, sets: b.sets.map((x, j) => (j === si ? { ...x, ...patch } : x)) }));

  const toggleDone = (bi: number, si: number) => {
    const block = blocks[bi];
    const nowDone = !block.sets[si].done;
    const exName = exercises.find((e) => e.id === block.exerciseId)?.name ?? '';
    // Descansa depois de marcar, a não ser que tenha sido a última série do treino.
    const remainingAfter = blocks.reduce((n, b, i) => n + b.sets.filter((x, j) => !x.done && !(i === bi && j === si)).length, 0);
    updateActive((a) => ({
      ...a,
      blocks: a.blocks?.map((b, i) => (i === bi ? { ...b, sets: b.sets.map((x, j) => (j === si ? { ...x, done: nowDone } : x)) } : b)),
      rest:
        nowDone && remainingAfter > 0 && block.restSec > 0 && !a.pausedAt
          ? { endsAt: Date.now() + block.restSec * 1000, totalSec: block.restSec, label: exName }
          : nowDone
            ? undefined
            : a.rest,
    }));
    if (nowDone && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <>
      {blocks.map((b, bi) => {
        const ex = exercises.find((e) => e.id === b.exerciseId);
        const timed = ex?.timed ?? (b.sets[0]?.durationSec !== undefined && b.sets[0]?.reps === undefined);
        const last = lastPerformance(sessions, b.exerciseId);
        const doneCount = b.sets.filter((x) => x.done).length;
        const allDone = doneCount === b.sets.length && b.sets.length > 0;
        return (
          <Card key={bi} style={allDone ? { borderColor: colors.success + '88' } : undefined}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.h3, { color: allDone ? colors.success : color, flex: 1 }]}>
                {allDone ? '✅ ' : ''}
                {ex?.name ?? b.exerciseId}
              </Text>
              <Text style={styles.small}>
                {doneCount}/{b.sets.length}
              </Text>
            </View>
            <Text style={styles.small}>{last ? `🕑 Última vez: ${describeSets(last.sets)}` : '✨ Primeira vez neste exercício'}</Text>

            {b.sets.map((x, si) => (
              <View key={si} style={[styles.row, { gap: 8, opacity: x.done ? 0.75 : 1 }]}>
                <Text style={[styles.h3, { width: 22, textAlign: 'center', color: colors.textMuted }]}>{si + 1}</Text>
                {timed ? (
                  <MiniNumber label={`Série ${si + 1}, segundos`} value={x.durationSec} onChange={(v) => setSet(bi, si, { durationSec: v })} suffix="s" />
                ) : (
                  <MiniNumber label={`Série ${si + 1}, repetições`} value={x.reps} onChange={(v) => setSet(bi, si, { reps: v })} suffix="reps" />
                )}
                <MiniNumber label={`Série ${si + 1}, carga`} value={x.weightKg} onChange={(v) => setSet(bi, si, { weightKg: v })} suffix="kg" decimals />
                <Pressable
                  onPress={() => toggleDone(bi, si)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: x.done }}
                  accessibilityLabel={`Série ${si + 1} feita`}
                  style={({ pressed }) => ({
                    width: 52,
                    height: 48,
                    borderRadius: radius.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: x.done ? colors.success : colors.cardAlt,
                    borderWidth: 2,
                    borderColor: x.done ? colors.success : colors.border,
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  })}>
                  <Ionicons name="checkmark" size={28} color={x.done ? '#fff' : colors.textMuted} />
                </Pressable>
              </View>
            ))}

            <View style={[styles.row, { gap: 16, paddingTop: 4 }]}>
              <Pressable
                onPress={() => setBlock(bi, (bb) => ({ ...bb, sets: [...bb.sets, { ...(bb.sets[bb.sets.length - 1] ?? {}), done: false }] }))}
                accessibilityRole="button"
                hitSlop={8}
                style={[styles.row, { gap: 4 }]}>
                <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Série</Text>
              </Pressable>
              {b.sets.length > 1 && !b.sets[b.sets.length - 1].done ? (
                <Pressable onPress={() => setBlock(bi, (bb) => ({ ...bb, sets: bb.sets.slice(0, -1) }))} accessibilityRole="button" hitSlop={8} style={[styles.row, { gap: 4 }]}>
                  <Ionicons name="remove-circle-outline" size={20} color={colors.textMuted} />
                  <Text style={{ color: colors.textMuted, fontWeight: '700' }}>Série</Text>
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}
    </>
  );
}
