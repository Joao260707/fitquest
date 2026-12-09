import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Label, ListItem, Segmented, Sheet, TextField } from '@/components/forms';
import { BigButton, Pill, Screen, SectionTitle, styles } from '@/components/ui';
import { colors, modalityInfo, radius } from '@/lib/theme';
import type { Exercise, StrengthModality } from '@/lib/types';
import { useStore } from '@/store/useStore';

const STRENGTH: StrengthModality[] = ['musculacao', 'calistenia'];

function emptyExercise(modality: StrengthModality): Exercise {
  return { id: '', name: '', modality, muscles: [], description: '', custom: true };
}

export default function ExercisesScreen() {
  const { novo } = useLocalSearchParams<{ novo?: string }>();
  const fromEditor = novo === 'musculacao' || novo === 'calistenia';
  const { exercises, saveExercise } = useStore();

  const [query, setQuery] = useState('');
  const [modality, setModality] = useState<StrengthModality>(fromEditor ? (novo as StrengthModality) : 'musculacao');
  const [viewing, setViewing] = useState<Exercise | null>(null);
  const [editing, setEditing] = useState<Exercise | null>(fromEditor ? emptyExercise(novo as StrengthModality) : null);
  const [musclesText, setMusclesText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const list = exercises
    .filter((e) => e.modality === modality)
    .filter((e) => !q || e.name.toLowerCase().includes(q) || e.muscles.some((m) => m.toLowerCase().includes(q)))
    .sort((a, b) => (a.progressionGroup ?? a.name).localeCompare(b.progressionGroup ?? b.name) || (a.progressionLevel ?? 0) - (b.progressionLevel ?? 0));

  const openEditor = (e: Exercise) => {
    setEditing(e);
    setMusclesText(e.muscles.join(', '));
    setError(null);
  };

  const save = () => {
    if (!editing) return;
    if (!editing.name.trim()) return setError('Dê um nome ao exercício.');
    saveExercise({
      ...editing,
      name: editing.name.trim(),
      muscles: musclesText.split(',').map((m) => m.trim()).filter(Boolean),
    });
    setEditing(null);
    setModality(editing.modality);
    // Veio do editor de treino: volta para lá, onde o exercício já aparece na lista.
    if (fromEditor) router.back();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Exercícios' }} />
      <Segmented value={modality} onChange={setModality} options={STRENGTH.map((m) => ({ value: m, label: `${modalityInfo[m].emoji} ${modalityInfo[m].label}` }))} color={modalityInfo[modality].color} />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar por nome ou músculo…"
        placeholderTextColor={colors.textMuted}
        style={{ color: colors.text, fontSize: 16, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: colors.border }}
      />
      <BigButton label="Novo exercício" icon="add" onPress={() => openEditor(emptyExercise(modality))} />

      <SectionTitle>{list.length} exercícios</SectionTitle>
      <View style={{ gap: 6 }}>
        {list.map((e) => (
          <ListItem
            key={e.id}
            label={e.name}
            sublabel={e.muscles.join(', ')}
            onPress={() => setViewing(e)}
            right={
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {e.timed ? <Pill label="tempo" color={colors.textMuted} /> : null}
                {e.progressionLevel ? <Pill label={`nv ${e.progressionLevel}`} color={modalityInfo[e.modality].color} /> : null}
                {e.custom ? <Pill label="meu" color={colors.primary} /> : null}
              </View>
            }
          />
        ))}
      </View>

      <Sheet visible={!!viewing} title={viewing?.name ?? ''} onClose={() => setViewing(null)}>
        {viewing ? (
          <>
            <Text style={styles.body}>{viewing.description || 'Sem descrição.'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {viewing.muscles.map((m) => (
                <Pill key={m} label={m} color={modalityInfo[viewing.modality].color} />
              ))}
            </View>
            {viewing.custom ? (
              <ListItem
                icon="create-outline"
                label="Editar exercício"
                onPress={() => {
                  const e = viewing;
                  setViewing(null);
                  openEditor(e);
                }}
              />
            ) : null}
          </>
        ) : null}
      </Sheet>

      <Sheet visible={!!editing} title={editing?.id ? 'Editar exercício' : 'Novo exercício'} onClose={() => setEditing(null)}>
        {editing ? (
          <>
            <TextField label="Nome" value={editing.name} onChange={(name) => setEditing({ ...editing, name })} placeholder="Ex.: Muscle-up" />
            <Label>Modalidade</Label>
            <Segmented value={editing.modality} onChange={(m) => setEditing({ ...editing, modality: m })} options={STRENGTH.map((m) => ({ value: m, label: modalityInfo[m].label }))} />
            <Label>Conta por</Label>
            <Segmented
              value={editing.timed ? 'tempo' : 'reps'}
              onChange={(v) => setEditing({ ...editing, timed: v === 'tempo' })}
              options={[{ value: 'reps', label: 'Repetições' }, { value: 'tempo', label: 'Tempo (isometria)' }]}
            />
            <TextField label="Músculos (separados por vírgula)" value={musclesText} onChange={setMusclesText} placeholder="Costas, Bíceps" />
            <TextField label="Descrição / dicas" value={editing.description} onChange={(description) => setEditing({ ...editing, description })} multiline />
            {error ? <Text style={{ color: colors.danger, fontWeight: '700' }}>⚠️ {error}</Text> : null}
            <BigButton label="Salvar exercício" icon="save" color={colors.success} onPress={save} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}
