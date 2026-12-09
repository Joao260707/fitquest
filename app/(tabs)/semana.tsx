import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Card, ComingSoon, ModalityIcon, Screen, styles } from '@/components/ui';
import { addDays, DAY_LABELS, dayIndex, startOfWeek, toISODate, weekStartISO } from '@/lib/dates';
import { workoutSummary } from '@/lib/format';
import { colors } from '@/lib/theme';
import type { DayIndex } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function WeekScreen() {
  const { workouts, exercises, sessions, getWeekPlan } = useStore();
  const today = new Date();
  const monday = startOfWeek(today);
  const plan = getWeekPlan(weekStartISO(today));
  const todayIdx = dayIndex(today);

  const doneByDate = new Map<string, Set<string | undefined>>();
  for (const s of sessions) {
    const k = toISODate(new Date(s.date));
    if (!doneByDate.has(k)) doneByDate.set(k, new Set());
    doneByDate.get(k)!.add(s.workoutId);
  }

  const totalPlanned = Object.values(plan.days).reduce((a, d) => a + d.length, 0);

  return (
    <Screen title="Minha semana" subtitle={`${totalPlanned} treinos planejados · meta: ${plan.goalSessions}`}>
      {([0, 1, 2, 3, 4, 5, 6] as DayIndex[]).map((d) => {
        const date = addDays(monday, d);
        const ids = plan.days[d];
        const done = doneByDate.get(toISODate(date)) ?? new Set();
        const isToday = d === todayIdx;
        return (
          <Card key={d} style={isToday ? { borderColor: colors.primary, borderWidth: 2 } : undefined}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.h3, isToday && { color: colors.primary }]}>
                {DAY_LABELS[d]} {isToday ? '· hoje' : ''}
              </Text>
              <Text style={styles.small}>
                {String(date.getDate()).padStart(2, '0')}/{String(date.getMonth() + 1).padStart(2, '0')}
              </Text>
            </View>
            {ids.length === 0 ? (
              <Text style={styles.muted}>😴 Descanso</Text>
            ) : (
              ids.map((id) => {
                const w = workouts.find((x) => x.id === id);
                if (!w) return null;
                const isDone = done.has(id);
                return (
                  <Pressable key={id} onPress={() => router.push(`/treino/${id}`)} style={[styles.row, { paddingVertical: 4 }]}>
                    <ModalityIcon modality={w.modality} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.body, { fontWeight: '600' }]}>{w.name}</Text>
                      <Text style={styles.small}>{workoutSummary(w, exercises)}</Text>
                    </View>
                    {isDone ? <Ionicons name="checkmark-circle" size={24} color={colors.success} /> : null}
                  </Pressable>
                );
              })
            )}
          </Card>
        );
      })}
      <ComingSoon
        stage="Etapa 2"
        items={[
          'Arrastar treinos entre os dias',
          'Criar e editar treinos e exercícios',
          'Botão "Gerar semana sugerida"',
          'Duplicar a semana para a próxima',
        ]}
      />
    </Screen>
  );
}
