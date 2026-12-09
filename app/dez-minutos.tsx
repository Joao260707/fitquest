import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';

import { confirmAction, Segmented, SmallButton } from '@/components/forms';
import { BigButton, Card, ProgressBar, Screen, styles } from '@/components/ui';
import { WorkoutResult } from '@/components/workout/WorkoutResult';
import { formatClock, useNow } from '@/hooks/useNow';
import { toISODate } from '@/lib/dates';
import { type QuickLevel, quickCircuit, REST_SEC, stepAt, totalSec, WORK_SEC } from '@/lib/quick';
import { colors } from '@/lib/theme';
import { type FinishResult, useStore } from '@/store/useStore';

const LEVELS: { value: QuickLevel; label: string }[] = [
  { value: 'facil', label: '🙂 Fácil' },
  { value: 'medio', label: '💪 Médio' },
  { value: 'dificil', label: '🔥 Difícil' },
];
const TITLE = 'Só 10 minutos';

const AWAKE_TAG = 'dez-minutos';

/** Tela acesa durante o circuito. No navegador a trava pode falhar: ignoramos sem quebrar. */
function KeepAwake() {
  useEffect(() => {
    let active = false;
    let gone = false;
    const release = () => Promise.resolve(deactivateKeepAwake(AWAKE_TAG)).catch(() => undefined);
    activateKeepAwakeAsync(AWAKE_TAG)
      .then(() => {
        active = true;
        if (gone) release(); // saiu da tela antes da trava ativar
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      if (active) release();
    };
  }, []);
  return null;
}

export default function QuickWorkoutScreen() {
  const commitSession = useStore((s) => s.commitSession);
  const [level, setLevel] = useState<QuickLevel>('medio');
  const steps = useMemo(() => quickCircuit(level, toISODate(new Date())), [level]);
  const total = totalSec(steps);
  /** Momento do início, descontando pausas. */
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const now = useNow(250, startedAt !== null && pausedAt === null && !result);

  const elapsed = startedAt === null ? 0 : ((pausedAt ?? now) - startedAt) / 1000;
  const pos = stepAt(steps, elapsed);
  const step = steps[pos.index];
  const next = steps.slice(pos.index + 1).find((s) => s.kind === 'exercicio');

  const lastIndex = useRef(-1);
  useEffect(() => {
    if (startedAt === null || pos.index === lastIndex.current) return;
    if (lastIndex.current >= 0 && Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    lastIndex.current = pos.index;
  }, [pos.index, startedAt]);

  const save = (seconds: number) => {
    const minutes = Math.max(1, Math.round(seconds / 60));
    setResult(commitSession({ date: new Date().toISOString(), modality: 'calistenia', durationMin: minutes, title: TITLE }));
  };

  useEffect(() => {
    if (pos.done && startedAt !== null && !result) save(total);
  }, [pos.done]); // eslint-disable-line react-hooks/exhaustive-deps

  if (result) return <WorkoutResult result={result} title={TITLE} />;

  if (startedAt === null) {
    const exercises = steps.filter((s) => s.kind === 'exercicio').slice(0, 5);
    return (
      <Screen title="Só 10 minutos" subtitle="O treino mais difícil é o que não começa.">
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 56 }}>⏱️</Text>
          <Text style={[styles.h2, { textAlign: 'center' }]}>Circuito em casa, sem equipamento</Text>
          <Text style={[styles.small, { textAlign: 'center' }]}>
            5 exercícios × 2 voltas · {WORK_SEC} s de exercício e {REST_SEC} s de descanso · {Math.round(total / 60)} minutos
          </Text>
        </Card>
        <Segmented options={LEVELS} value={level} onChange={setLevel} />
        <Card>
          <Text style={styles.h3}>Circuito de hoje</Text>
          {exercises.map((e, i) => (
            <View key={e.name} style={[styles.row, { paddingVertical: 4 }]}>
              <Text style={{ fontSize: 24 }}>{e.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.body}>
                  {i + 1}. {e.name}
                </Text>
                <Text style={styles.small}>{e.tip}</Text>
              </View>
            </View>
          ))}
        </Card>
        <BigButton
          label="Começar"
          icon="play"
          onPress={() => {
            lastIndex.current = -1;
            setStartedAt(Date.now());
          }}
        />
        <Text style={[styles.small, { textAlign: 'center' }]}>Conta como treino: ganha XP, ajuda na sequência e nas missões.</Text>
      </Screen>
    );
  }

  const isRest = step.kind === 'descanso';
  const accent = isRest ? colors.success : colors.fire;
  const round = Math.min(2, Math.floor(steps.slice(0, pos.index + 1).filter((s) => s.kind === 'exercicio').length / 5.0001) + 1);

  return (
    <Screen>
      <KeepAwake />
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={styles.muted}>Volta {round} de 2</Text>
        <Text style={styles.muted}>
          {formatClock(elapsed)} / {formatClock(total)}
        </Text>
      </View>
      <ProgressBar progress={elapsed / total} color={colors.primary} />

      <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28, borderColor: accent, backgroundColor: accent + '14' }}>
        <Text style={[styles.small, { color: accent, fontWeight: '800', letterSpacing: 1 }]}>{isRest ? 'DESCANSO' : 'EXERCÍCIO'}</Text>
        <Text style={{ fontSize: 64 }}>{step.emoji}</Text>
        <Text style={[styles.h1, { textAlign: 'center' }]}>{step.name}</Text>
        <Text accessibilityLabel={`${Math.ceil(pos.left)} segundos`} style={{ fontSize: 72, fontWeight: '900', color: colors.text, fontVariant: ['tabular-nums'] }}>
          {Math.ceil(pos.left)}
        </Text>
        <Text style={[styles.body, { textAlign: 'center' }]}>{step.tip}</Text>
        {pausedAt ? <Text style={[styles.h3, { color: colors.gold }]}>⏸️ Pausado</Text> : null}
      </Card>
      {next ? (
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          Próximo: {next.emoji} {next.name}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        <SmallButton
          label={pausedAt ? 'Continuar' : 'Pausar'}
          icon={pausedAt ? 'play' : 'pause'}
          onPress={() => {
            if (pausedAt) {
              setStartedAt(startedAt + (Date.now() - pausedAt));
              setPausedAt(null);
            } else setPausedAt(Date.now());
          }}
        />
        <SmallButton
          label="Pular"
          icon="play-skip-forward"
          onPress={() => {
            const skip = pos.left * 1000;
            setStartedAt(startedAt - skip);
          }}
        />
        <SmallButton
          label="Terminar"
          icon="stop"
          color={colors.danger}
          onPress={() =>
            elapsed >= 120
              ? confirmAction('Terminar agora?', `Você treinou ${formatClock(elapsed)}. Isso já conta como treino!`, () => save(elapsed), 'Salvar treino')
              : confirmAction('Sair do circuito?', 'Com menos de 2 minutos o treino não é salvo.', () => setStartedAt(null), 'Sair')
          }
        />
      </View>
    </Screen>
  );
}
