import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { confirmAction, Label, ListItem, NumberField, Segmented, Sheet, Stepper, TextField } from '@/components/forms';
import { BigButton, Card, Screen, styles } from '@/components/ui';
import { formatPace } from '@/lib/format';
import { colors, modalityInfo } from '@/lib/theme';
import { isStrength, MODALITIES, type Modality, type RunType, type StrengthBlock, type SwimStroke, type Workout } from '@/lib/types';
import { useStore } from '@/store/useStore';

/** Treino em branco para cada modalidade (mantém o nome digitado). */
function blankWorkout(modality: Modality, id = '', name = ''): Workout {
  switch (modality) {
    case 'musculacao':
    case 'calistenia':
      return { id, name, modality, blocks: [] };
    case 'corrida':
      return { id, name, modality, distanceKm: 5, durationMin: 30, runType: 'leve' };
    case 'ciclismo':
      return { id, name, modality, distanceKm: 30, durationMin: 60, elevationM: 200 };
    case 'natacao':
      return { id, name, modality, distanceM: 1000, durationMin: 30, stroke: 'crawl' };
  }
}

const RUN_TYPES: { value: RunType; label: string }[] = [
  { value: 'leve', label: 'Leve' },
  { value: 'intervalado', label: 'Intervalado' },
  { value: 'longao', label: 'Longão' },
];
const STROKES: { value: SwimStroke; label: string }[] = [
  { value: 'crawl', label: 'Crawl' },
  { value: 'costas', label: 'Costas' },
  { value: 'peito', label: 'Peito' },
  { value: 'borboleta', label: 'Borboleta' },
  { value: 'medley', label: 'Medley' },
];

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { workouts, exercises, saveWorkout, deleteWorkout } = useStore();
  const existing = id ? workouts.find((w) => w.id === id) : undefined;

  const [draft, setDraft] = useState<Workout>(() => (existing ? structuredClone(existing) : blankWorkout('musculacao')));
  const [pickerFor, setPickerFor] = useState<number | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Some a mensagem de erro assim que o treino é alterado.
  useEffect(() => setError(null), [draft]);

  const info = modalityInfo[draft.modality];
  const update = (patch: Partial<Workout>) => setDraft((d) => ({ ...d, ...patch }) as Workout);
  const updateBlock = (i: number, patch: Partial<StrengthBlock>) =>
    setDraft((d) => (isStrength(d) ? { ...d, blocks: d.blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)) } : d));
  const removeBlock = (i: number) => setDraft((d) => (isStrength(d) ? { ...d, blocks: d.blocks.filter((_, j) => j !== i) } : d));
  const moveBlock = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      if (!isStrength(d)) return d;
      const j = i + dir;
      if (j < 0 || j >= d.blocks.length) return d;
      const blocks = [...d.blocks];
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      return { ...d, blocks };
    });

  const pickExercise = (exerciseId: string) => {
    const ex = exercises.find((e) => e.id === exerciseId);
    if (pickerFor === 'new') {
      setDraft((d) =>
        isStrength(d)
          ? {
              ...d,
              blocks: [
                ...d.blocks,
                ex?.timed
                  ? { exerciseId, sets: 3, durationSec: 30, restSec: 60 }
                  : { exerciseId, sets: 3, reps: 10, weightKg: d.modality === 'musculacao' ? 20 : undefined, restSec: 90 },
              ],
            }
          : d,
      );
    } else if (typeof pickerFor === 'number') {
      updateBlock(pickerFor, ex?.timed ? { exerciseId, reps: undefined, durationSec: 30 } : { exerciseId, durationSec: undefined, reps: 10 });
    }
    setPickerFor(null);
  };

  const save = () => {
    if (!draft.name.trim()) return setError('Dê um nome ao treino.');
    if (isStrength(draft)) {
      if (draft.blocks.length === 0) return setError('Adicione pelo menos um exercício.');
      if (draft.blocks.some((b) => !(b.reps || b.durationSec))) return setError('Preencha repetições ou tempo de todos os exercícios.');
    } else if (draft.durationMin <= 0 || (draft.modality === 'natacao' ? draft.distanceM <= 0 : draft.distanceKm <= 0)) {
      return setError('Preencha distância e tempo.');
    }
    saveWorkout({ ...draft, name: draft.name.trim() });
    router.back();
  };

  const remove = () =>
    confirmAction('Excluir treino?', `"${draft.name}" será removido da semana atual e das próximas. O histórico de treinos feitos continua.`, () => {
      deleteWorkout(draft.id);
      router.back();
    }, 'Excluir');

  const availableExercises = exercises.filter((e) => e.modality === draft.modality);

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Editar treino' : 'Novo treino' }} />

      <TextField label="Nome do treino" value={draft.name} onChange={(name) => update({ name })} placeholder="Ex.: Treino A — Peito e tríceps" />

      <View style={{ gap: 6 }}>
        <Label>Modalidade</Label>
        <Segmented
          value={draft.modality}
          color={info.color}
          onChange={(m) => setDraft((d) => blankWorkout(m, d.id, d.name))}
          options={MODALITIES.map((m) => ({ value: m, label: `${modalityInfo[m].emoji} ${modalityInfo[m].label}` }))}
        />
      </View>

      {isStrength(draft) ? (
        <>
          {draft.blocks.map((b, i) => {
            const ex = exercises.find((e) => e.id === b.exerciseId);
            const timed = ex?.timed || (b.durationSec !== undefined && b.reps === undefined);
            return (
              <Card key={i}>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Pressable onPress={() => setPickerFor(i)} style={{ flex: 1 }} accessibilityRole="button" accessibilityHint="Trocar exercício">
                    <Text style={[styles.h3, { color: info.color }]}>
                      {i + 1}. {ex?.name ?? 'Exercício removido'} <Ionicons name="swap-horizontal" size={14} />
                    </Text>
                    <Text style={styles.small}>{ex?.muscles.join(', ')}</Text>
                  </Pressable>
                  <Pressable onPress={() => moveBlock(i, -1)} hitSlop={8} accessibilityLabel="Subir">
                    <Ionicons name="arrow-up" size={20} color={colors.textMuted} />
                  </Pressable>
                  <Pressable onPress={() => moveBlock(i, 1)} hitSlop={8} accessibilityLabel="Descer">
                    <Ionicons name="arrow-down" size={20} color={colors.textMuted} />
                  </Pressable>
                  <Pressable onPress={() => removeBlock(i)} hitSlop={8} accessibilityLabel="Remover exercício">
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </Pressable>
                </View>
                <View style={[styles.row, { justifyContent: 'space-between' }]}>
                  <Label>Séries</Label>
                  <Stepper value={b.sets} onChange={(sets) => updateBlock(i, { sets })} min={1} max={20} />
                </View>
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  {timed ? (
                    <NumberField label="Tempo" suffix="s" value={b.durationSec} onChange={(v) => updateBlock(i, { durationSec: v })} />
                  ) : (
                    <NumberField label="Repetições" value={b.reps} onChange={(v) => updateBlock(i, { reps: v })} />
                  )}
                  <NumberField
                    label={draft.modality === 'calistenia' ? 'Lastro' : 'Carga'}
                    suffix="kg"
                    decimals
                    value={b.weightKg}
                    onChange={(v) => updateBlock(i, { weightKg: v })}
                  />
                  <NumberField label="Descanso" suffix="s" value={b.restSec} onChange={(v) => updateBlock(i, { restSec: v ?? 0 })} />
                </View>
              </Card>
            );
          })}
          <Pressable
            onPress={() => setPickerFor('new')}
            accessibilityRole="button"
            style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: info.color + '88', borderRadius: 20, padding: 18, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            <Ionicons name="add-circle" size={24} color={info.color} />
            <Text style={{ color: info.color, fontWeight: '800', fontSize: 16 }}>Adicionar exercício</Text>
          </Pressable>
        </>
      ) : (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {draft.modality === 'natacao' ? (
              <NumberField label="Distância" suffix="m" value={draft.distanceM} onChange={(v) => update({ distanceM: v ?? 0 })} />
            ) : (
              <NumberField label="Distância" suffix="km" decimals value={draft.distanceKm} onChange={(v) => update({ distanceKm: v ?? 0 })} />
            )}
            <NumberField label="Tempo" suffix="min" value={draft.durationMin} onChange={(v) => update({ durationMin: v ?? 0 })} />
          </View>
          {draft.modality === 'corrida' ? (
            <>
              <Text style={styles.muted}>⚡ Ritmo alvo: {formatPace(draft.durationMin, draft.distanceKm)}</Text>
              <Label>Tipo de corrida</Label>
              <Segmented value={draft.runType} onChange={(runType) => update({ runType })} options={RUN_TYPES} color={info.color} />
            </>
          ) : null}
          {draft.modality === 'ciclismo' ? (
            <>
              <Text style={styles.muted}>
                ⚡ Velocidade média: {draft.durationMin > 0 ? (draft.distanceKm / (draft.durationMin / 60)).toFixed(1) : '-'} km/h
              </Text>
              <NumberField label="Subida acumulada" suffix="m" value={draft.elevationM} onChange={(v) => update({ elevationM: v ?? 0 })} />
            </>
          ) : null}
          {draft.modality === 'natacao' ? (
            <>
              <Text style={styles.muted}>
                ⚡ Ritmo: {draft.distanceM > 0 ? formatPace(draft.durationMin, draft.distanceM / 100).replace('/km', '/100m') : '-'}
              </Text>
              <Label>Estilo</Label>
              <Segmented value={draft.stroke} onChange={(stroke) => update({ stroke })} options={STROKES} color={info.color} />
            </>
          ) : null}
        </Card>
      )}

      {error ? <Text style={{ color: colors.danger, fontWeight: '700' }}>⚠️ {error}</Text> : null}
      <BigButton label="Salvar treino" icon="save" color={colors.success} onPress={save} />
      {existing ? <BigButton label="Excluir treino" icon="trash" color={colors.cardAlt} onPress={remove} /> : null}

      <Sheet visible={pickerFor !== null} title="Escolher exercício" onClose={() => setPickerFor(null)}>
        {availableExercises.map((e) => (
          <ListItem key={e.id} label={e.name} sublabel={`${e.muscles.join(', ')}${e.timed ? ' · por tempo' : ''}`} onPress={() => pickExercise(e.id)} />
        ))}
        <ListItem
          icon="add"
          iconColor={colors.primary}
          label="Criar novo exercício"
          onPress={() => {
            setPickerFor(null);
            router.push({ pathname: '/exercicios', params: { novo: draft.modality } });
          }}
        />
      </Sheet>
    </Screen>
  );
}
