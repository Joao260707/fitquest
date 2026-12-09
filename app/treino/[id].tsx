import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { BigButton, Card, ComingSoon, ModalityIcon, Pill, ProgressBar, Screen, styles } from '@/components/ui';
import { formatPace } from '@/lib/format';
import { levelInfo, totalXp } from '@/lib/gamification';
import { colors, modalityInfo } from '@/lib/theme';
import { isStrength, type Session, type Workout } from '@/lib/types';
import { useStore } from '@/store/useStore';

/** Sessão "como planejado" — o registro série a série chega na Etapa 3. */
function plannedSession(w: Workout): Omit<Session, 'id' | 'xp'> {
  const date = new Date().toISOString();
  switch (w.modality) {
    case 'musculacao':
    case 'calistenia': {
      const sets = w.blocks.flatMap((b) =>
        Array.from({ length: b.sets }, () => ({ exerciseId: b.exerciseId, reps: b.reps, durationSec: b.durationSec, weightKg: b.weightKg })),
      );
      const durationMin = Math.round(w.blocks.reduce((a, b) => a + b.sets * (b.restSec + 45), 0) / 60);
      return { date, modality: w.modality, workoutId: w.id, durationMin, sets };
    }
    case 'corrida':
      return { date, modality: 'corrida', workoutId: w.id, durationMin: w.durationMin, distanceKm: w.distanceKm };
    case 'ciclismo':
      return { date, modality: 'ciclismo', workoutId: w.id, durationMin: w.durationMin, distanceKm: w.distanceKm, elevationM: w.elevationM };
    case 'natacao':
      return { date, modality: 'natacao', workoutId: w.id, durationMin: w.durationMin, distanceM: w.distanceM };
  }
}

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workouts, exercises, sessions, logSession } = useStore();
  const workout = workouts.find((w) => w.id === id);
  const [result, setResult] = useState<{ xp: number; coins: number; levelBefore: number; levelAfter: number } | null>(null);

  if (!workout) {
    return (
      <Screen title="Treino não encontrado">
        <BigButton label="Voltar" onPress={() => router.back()} />
      </Screen>
    );
  }

  const info = modalityInfo[workout.modality];

  const finish = () => {
    const levelBefore = levelInfo(totalXp(sessions)).level;
    const s = logSession(plannedSession(workout));
    const levelAfter = levelInfo(totalXp(useStore.getState().sessions)).level;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setResult({ xp: s.xp, coins: Math.round(s.xp / 10), levelBefore, levelAfter });
  };

  if (result) {
    const lvl = levelInfo(totalXp(sessions));
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Treino concluído!' }} />
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
          <Text style={{ fontSize: 72 }}>{result.levelAfter > result.levelBefore ? '🆙' : '🏆'}</Text>
          <Text style={[styles.h1, { textAlign: 'center' }]}>
            {result.levelAfter > result.levelBefore ? `Subiu para o nível ${result.levelAfter}!` : 'Missão cumprida!'}
          </Text>
          <Text style={[styles.muted, { textAlign: 'center' }]}>{workout.name}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.h1, { color: colors.xp }]}>+{result.xp}</Text>
            <Text style={styles.small}>XP</Text>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.h1, { color: colors.gold }]}>+{result.coins}</Text>
            <Text style={styles.small}>moedas</Text>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.h1, { color: info.color }]}>↑</Text>
            <Text style={[styles.small, { textAlign: 'center' }]}>{info.attribute}</Text>
          </Card>
        </View>
        <Card>
          <Text style={styles.h3}>Nível {lvl.level}</Text>
          <ProgressBar progress={lvl.progress} color={colors.xp} />
          <Text style={styles.small}>
            {lvl.current} / {lvl.needed} XP
          </Text>
        </Card>
        <BigButton label="Voltar ao início" icon="home" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: workout.name }} />
      <View style={styles.row}>
        <ModalityIcon modality={workout.modality} size={56} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.h2}>{workout.name}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pill label={info.label} color={info.color} />
            <Pill label={`+ ${info.attribute}`} color={colors.xp} />
          </View>
        </View>
      </View>

      {isStrength(workout) ? (
        workout.blocks.map((b, i) => {
          const ex = exercises.find((e) => e.id === b.exerciseId);
          const target = b.durationSec ? `${b.sets} × ${b.durationSec}s` : `${b.sets} × ${b.reps}`;
          return (
            <Card key={i}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={styles.h3}>{ex?.name ?? b.exerciseId}</Text>
                <Text style={[styles.h3, { color: info.color }]}>
                  {target}
                  {b.weightKg ? ` · ${b.weightKg} kg` : ''}
                </Text>
              </View>
              <Text style={styles.small}>
                {ex?.muscles.join(', ')} · descanso {b.restSec}s
              </Text>
            </Card>
          );
        })
      ) : (
        <Card>
          {workout.modality === 'corrida' ? (
            <>
              <Text style={styles.body}>📏 {workout.distanceKm} km · ⏱️ {workout.durationMin} min</Text>
              <Text style={styles.body}>⚡ Ritmo alvo: {formatPace(workout.durationMin, workout.distanceKm)}</Text>
              <Text style={styles.body}>🏷️ Tipo: {workout.runType}</Text>
            </>
          ) : workout.modality === 'ciclismo' ? (
            <>
              <Text style={styles.body}>📏 {workout.distanceKm} km · ⏱️ {workout.durationMin} min</Text>
              <Text style={styles.body}>⛰️ {workout.elevationM} m de subida</Text>
            </>
          ) : (
            <>
              <Text style={styles.body}>📏 {workout.distanceM} m · ⏱️ {workout.durationMin} min</Text>
              <Text style={styles.body}>🏊 Estilo: {workout.stroke}</Text>
            </>
          )}
        </Card>
      )}

      <BigButton label="Concluir treino" icon="checkmark-done" color={colors.success} onPress={finish} />
      <ComingSoon stage="Etapa 3" items={['Cronômetro e timer de descanso com vibração', 'Marcar cada série e ajustar carga/reps', 'Ver o que fez da última vez', 'Registro manual de atividades']} />
    </Screen>
  );
}
