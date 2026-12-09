import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Label, NumberField, Segmented } from '@/components/forms';
import { BigButton, Card, Screen, styles } from '@/components/ui';
import { WorkoutResult } from '@/components/workout/WorkoutResult';
import { colors, modalityInfo } from '@/lib/theme';
import { isStrength, MODALITIES, type Modality, type Session } from '@/lib/types';
import { useStore, type FinishResult } from '@/store/useStore';

const WHEN = [
  { value: '0', label: 'Hoje' },
  { value: '1', label: 'Ontem' },
  { value: '2', label: 'Anteontem' },
] as const;

/** Registro rápido de uma atividade feita sem o cronômetro do app. */
export default function LogScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { workouts, commitSession } = useStore();
  const preset = workouts.find((w) => w.id === workoutId);

  const [modality, setModality] = useState<Modality>(preset?.modality ?? 'corrida');
  const [chosen, setChosen] = useState<string>(preset?.id ?? 'livre');
  const [daysAgo, setDaysAgo] = useState<'0' | '1' | '2'>('0');
  const [duration, setDuration] = useState<number | undefined>(preset ? (isStrength(preset) ? 60 : preset.durationMin) : 30);
  const [distanceKm, setDistanceKm] = useState<number | undefined>(preset && (preset.modality === 'corrida' || preset.modality === 'ciclismo') ? preset.distanceKm : 5);
  const [distanceM, setDistanceM] = useState<number | undefined>(preset?.modality === 'natacao' ? preset.distanceM : 1000);
  const [elevation, setElevation] = useState<number | undefined>(preset?.modality === 'ciclismo' ? preset.elevationM : undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);

  const options = workouts.filter((w) => w.modality === modality);
  const template = workouts.find((w) => w.id === chosen && w.modality === modality);
  const strength = modality === 'musculacao' || modality === 'calistenia';

  if (result) return <WorkoutResult result={result} title={template?.name ?? modalityInfo[modality].label} />;

  const save = () => {
    if (!duration || duration <= 0) return setError('Informe quanto tempo durou.');
    if (modality === 'natacao' && !distanceM) return setError('Informe a distância.');
    if ((modality === 'corrida' || modality === 'ciclismo') && !distanceKm) return setError('Informe a distância.');
    const date = new Date();
    date.setDate(date.getDate() - Number(daysAgo));
    const draft: Omit<Session, 'id' | 'xp'> = { date: date.toISOString(), modality, durationMin: duration, workoutId: template?.id };
    if (template && isStrength(template)) {
      draft.sets = template.blocks.flatMap((b) => Array.from({ length: b.sets }, () => ({ exerciseId: b.exerciseId, reps: b.reps, durationSec: b.durationSec, weightKg: b.weightKg })));
    } else if (strength) {
      draft.sets = [];
    }
    if (modality === 'natacao') draft.distanceM = distanceM;
    if (modality === 'corrida' || modality === 'ciclismo') draft.distanceKm = distanceKm;
    if (modality === 'ciclismo') draft.elevationM = elevation;
    setResult(commitSession(draft));
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Registrar atividade' }} />
      <Text style={styles.muted}>Para treinos feitos sem o cronômetro do app: um pedal com amigos, uma aula, uma corrida que você esqueceu de marcar.</Text>

      <View style={{ gap: 6 }}>
        <Label>Modalidade</Label>
        <Segmented
          value={modality}
          color={modalityInfo[modality].color}
          onChange={(m) => {
            setModality(m);
            setChosen('livre');
            setError(null);
          }}
          options={MODALITIES.map((m) => ({ value: m, label: `${modalityInfo[m].emoji} ${modalityInfo[m].label}` }))}
        />
      </View>

      <View style={{ gap: 6 }}>
        <Label>Qual treino?</Label>
        <Segmented value={chosen} onChange={setChosen} options={[{ value: 'livre', label: 'Livre' }, ...options.map((w) => ({ value: w.id, label: w.name }))]} />
        {strength && template ? <Text style={styles.small}>As séries planejadas do treino serão registradas como feitas.</Text> : null}
        {strength && !template ? <Text style={styles.small}>Sem séries detalhadas: conta para XP e sequência, mas não para recordes.</Text> : null}
      </View>

      <View style={{ gap: 6 }}>
        <Label>Quando</Label>
        <Segmented value={daysAgo} onChange={setDaysAgo} options={[...WHEN]} />
      </View>

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <NumberField label="Duração" suffix="min" value={duration} onChange={setDuration} />
          {modality === 'natacao' ? <NumberField label="Distância" suffix="m" value={distanceM} onChange={setDistanceM} /> : null}
          {modality === 'corrida' || modality === 'ciclismo' ? <NumberField label="Distância" suffix="km" decimals value={distanceKm} onChange={setDistanceKm} /> : null}
          {modality === 'ciclismo' ? <NumberField label="Subida" suffix="m" value={elevation} onChange={setElevation} /> : null}
        </View>
      </Card>

      {error ? <Text style={{ color: colors.danger, fontWeight: '700' }}>⚠️ {error}</Text> : null}
      <BigButton label="Registrar" icon="checkmark-done" color={colors.success} onPress={save} />
    </Screen>
  );
}
