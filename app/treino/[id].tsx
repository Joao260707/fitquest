import Ionicons from '@expo/vector-icons/Ionicons';
import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { confirmAction } from '@/components/ConfirmHost';
import { SmallButton } from '@/components/forms';
import { BigButton, Card, ModalityIcon, Pill, Screen, styles } from '@/components/ui';
import { ActiveCardio } from '@/components/workout/ActiveCardio';
import { ActiveStrength } from '@/components/workout/ActiveStrength';
import { RestTimer } from '@/components/workout/RestTimer';
import { WorkoutResult } from '@/components/workout/WorkoutResult';
import { formatClock, useNow } from '@/hooks/useNow';
import { formatPace } from '@/lib/format';
import { describeSets, lastPerformance } from '@/lib/history';
import { colors, modalityInfo, radius } from '@/lib/theme';
import { activeElapsedMs, isStrength, type ActiveWorkout, type Workout } from '@/lib/types';
import { useStore, type FinishResult } from '@/store/useStore';

function KeepAwake() {
  useKeepAwake();
  return null;
}

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workouts = useStore((s) => s.workouts);
  const active = useStore((s) => s.active);
  const [result, setResult] = useState<FinishResult | null>(null);
  const workout = workouts.find((w) => w.id === id);

  if (result) return <WorkoutResult result={result} title={workout?.name ?? 'Treino'} />;

  if (!workout) {
    return (
      <Screen title="Treino não encontrado">
        <BigButton label="Voltar" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (active?.workoutId === workout.id) return <ActiveView workout={workout} active={active} onFinish={setResult} />;
  return <Preview workout={workout} otherActive={active} />;
}

// ---------- Antes de começar ----------

function Preview({ workout, otherActive }: { workout: Workout; otherActive: ActiveWorkout | null }) {
  const { exercises, sessions, startWorkout } = useStore();
  const info = modalityInfo[workout.modality];
  const other = otherActive ? useStore.getState().workouts.find((w) => w.id === otherActive.workoutId) : undefined;

  const start = () => {
    if (otherActive) {
      confirmAction('Trocar de treino?', `"${other?.name ?? 'Outro treino'}" está em andamento e será descartado.`, () => startWorkout(workout.id), 'Trocar');
    } else startWorkout(workout.id);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: workout.name }} />
      <View style={styles.row}>
        <ModalityIcon modality={workout.modality} size={56} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.h2}>{workout.name}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pill label={info.label} color={info.color} />
            <Pill label={`+ ${info.attribute}`} color={colors.xp} />
          </View>
        </View>
      </View>

      {otherActive ? (
        <Card style={{ borderColor: colors.gold }}>
          <Text style={[styles.h3, { color: colors.gold }]}>⏱️ “{other?.name}” está em andamento</Text>
          <SmallButton label="Continuar aquele treino" icon="play" onPress={() => router.replace(`/treino/${otherActive.workoutId}`)} />
        </Card>
      ) : null}

      {isStrength(workout) ? (
        workout.blocks.map((b, i) => {
          const ex = exercises.find((e) => e.id === b.exerciseId);
          const target = b.durationSec ? `${b.sets} × ${b.durationSec}s` : `${b.sets} × ${b.reps}`;
          const last = lastPerformance(sessions, b.exerciseId);
          return (
            <Card key={i}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={[styles.h3, { flex: 1 }]}>{ex?.name ?? b.exerciseId}</Text>
                <Text style={[styles.h3, { color: info.color }]}>
                  {target}
                  {b.weightKg ? ` · ${b.weightKg} kg` : ''}
                </Text>
              </View>
              <Text style={styles.small}>
                {ex?.muscles.join(', ')} · descanso {b.restSec}s
              </Text>
              <Text style={styles.small}>{last ? `🕑 Última vez: ${describeSets(last.sets)}` : '✨ Primeira vez neste exercício'}</Text>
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

      <BigButton label="Começar treino" icon="play" color={colors.success} onPress={start} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <SmallButton label="Já fiz: registrar sem cronômetro" icon="create-outline" onPress={() => router.push({ pathname: '/registrar', params: { workoutId: workout.id } })} />
        <SmallButton label="Editar treino" icon="construct-outline" onPress={() => router.push({ pathname: '/treinos/editar', params: { id: workout.id } })} />
      </View>
    </Screen>
  );
}

// ---------- Durante o treino ----------

function ActiveView({ workout, active, onFinish }: { workout: Workout; active: ActiveWorkout; onFinish: (r: FinishResult) => void }) {
  const { togglePause, finishActive, discardActive } = useStore();
  const now = useNow(1000, !active.pausedAt);
  const elapsed = activeElapsedMs(active, now) / 1000;
  const paused = !!active.pausedAt;
  const info = modalityInfo[workout.modality];

  const totalSets = active.blocks?.reduce((n, b) => n + b.sets.length, 0) ?? 0;
  const doneSets = active.blocks?.reduce((n, b) => n + b.sets.filter((x) => x.done).length, 0) ?? 0;

  const finish = () => {
    const run = () => {
      const r = finishActive();
      if (r) onFinish(r);
    };
    if (active.blocks && doneSets === 0) {
      confirmAction('Nenhuma série marcada', 'Marque as séries feitas com ✓ para contar. Quer concluir assim mesmo?', run, 'Concluir');
    } else if (active.blocks && doneSets < totalSets) {
      confirmAction('Concluir treino?', `Você fez ${doneSets} de ${totalSets} séries. Só as marcadas contam.`, run, 'Concluir');
    } else run();
  };

  const discard = () =>
    confirmAction('Descartar treino?', 'Nada deste treino será salvo.', () => {
      discardActive();
      router.back();
    }, 'Descartar');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: workout.name }} />
      {Platform.OS !== 'web' ? <KeepAwake /> : null}
      <Screen>
        {/* Cronômetro */}
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: paused ? colors.gold : info.color + '88' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.small}>{paused ? '⏸️ Pausado' : '⏱️ Tempo de treino'}</Text>
            <Text style={{ color: paused ? colors.gold : colors.text, fontSize: active.blocks ? 40 : 56, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{formatClock(elapsed)}</Text>
            {active.blocks ? (
              <Text style={styles.small}>
                {doneSets}/{totalSets} séries feitas
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={togglePause}
            accessibilityRole="button"
            accessibilityLabel={paused ? 'Retomar' : 'Pausar'}
            style={({ pressed }) => ({ width: 64, height: 64, borderRadius: 32, backgroundColor: paused ? colors.success : colors.cardAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Ionicons name={paused ? 'play' : 'pause'} size={30} color="#fff" />
          </Pressable>
        </Card>
        {active.blocks ? (
          <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.cardAlt, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%`, backgroundColor: info.color }} />
          </View>
        ) : null}

        {active.blocks ? <ActiveStrength active={active} /> : <ActiveCardio active={active} now={now} />}

        <BigButton label="Concluir treino" icon="checkmark-done" color={colors.success} onPress={finish} />
        <SmallButton label="Descartar treino" icon="trash-outline" onPress={discard} color={colors.danger} />
        {active.rest ? <View style={{ height: 140 }} /> : null}
      </Screen>
      <RestTimer />
    </View>
  );
}
