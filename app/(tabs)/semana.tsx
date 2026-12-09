import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { confirmAction, ListItem, Segmented, Sheet, SmallButton, Stepper } from '@/components/forms';
import { Card, ModalityIcon, Screen, styles } from '@/components/ui';
import { addDays, DAY_LABELS, DAY_SHORT, dayIndex, parseISODate, toISODate, weekStartISO } from '@/lib/dates';
import { workoutSummary } from '@/lib/format';
import { ALL_DAYS } from '@/lib/planner';
import { colors, modalityInfo, radius } from '@/lib/theme';
import { MODALITIES, type DayIndex } from '@/lib/types';
import { shiftWeek, useStore } from '@/store/useStore';

function weekLabel(weekStart: string, current: string): string {
  if (weekStart === current) return 'Esta semana';
  if (weekStart === shiftWeek(current, 1)) return 'Próxima semana';
  if (weekStart === shiftWeek(current, -1)) return 'Semana passada';
  const d = parseISODate(weekStart);
  const end = addDays(d, 6);
  const f = (x: Date) => `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`;
  return `${f(d)} – ${f(end)}`;
}

type Selected = { day: DayIndex; index: number; workoutId: string };

export default function WeekScreen() {
  const store = useStore();
  const { workouts, exercises, sessions } = store;
  const today = new Date();
  const currentWeek = weekStartISO(today);
  const [week, setWeek] = useState(currentWeek);
  const [addingTo, setAddingTo] = useState<DayIndex | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [filter, setFilter] = useState<'todos' | (typeof MODALITIES)[number]>('todos');

  const plan = store.getWeekPlan(week);
  const isSaved = !!store.weekPlans[week];
  const monday = parseISODate(week);
  const isPastWeek = week < currentWeek;
  const totalPlanned = ALL_DAYS.reduce<number>((a, d) => a + plan.days[d].length, 0);

  const doneByDate = new Map<string, Set<string | undefined>>();
  for (const s of sessions) {
    const k = toISODate(new Date(s.date));
    if (!doneByDate.has(k)) doneByDate.set(k, new Set());
    doneByDate.get(k)!.add(s.workoutId);
  }

  const generate = () => {
    const run = () => store.generateWeekPlan(week);
    if (totalPlanned > 0) confirmAction('Gerar semana sugerida?', 'O plano atual desta semana será substituído por uma sugestão equilibrada.', run, 'Gerar');
    else run();
  };

  const copyToNext = () => {
    const next = shiftWeek(week, 1);
    const run = () => {
      store.copyWeek(week, next);
      setWeek(next);
    };
    if (store.weekPlans[next]) confirmAction('Copiar para a próxima semana?', 'A próxima semana já tem um plano e ele será substituído.', run, 'Copiar');
    else run();
  };

  const selectedWorkout = selected ? workouts.find((w) => w.id === selected.workoutId) : undefined;
  const pickable = workouts.filter((w) => filter === 'todos' || w.modality === filter);

  return (
    <Screen>
      {/* Navegação entre semanas */}
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => setWeek(shiftWeek(week, -1))} hitSlop={10} accessibilityLabel="Semana anterior" style={navBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Pressable onPress={() => setWeek(currentWeek)} style={{ alignItems: 'center' }}>
          <Text style={styles.h1}>{weekLabel(week, currentWeek)}</Text>
          <Text style={styles.small}>
            {totalPlanned} treinos planejados{!isSaved && totalPlanned > 0 ? ' · repetindo a semana anterior' : ''}
          </Text>
        </Pressable>
        <Pressable onPress={() => setWeek(shiftWeek(week, 1))} hitSlop={10} accessibilityLabel="Próxima semana" style={navBtn}>
          <Ionicons name="chevron-forward" size={24} color={colors.text} />
        </Pressable>
      </View>

      {/* Meta da semana */}
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h3}>🎯 Meta da semana</Text>
            <Text style={styles.small}>Treinos para manter a sequência 🔥</Text>
          </View>
          <Stepper value={plan.goalSessions} onChange={(g) => store.setWeekGoal(week, g)} min={1} max={14} />
        </View>
        {totalPlanned < plan.goalSessions ? (
          <Text style={[styles.small, { color: colors.gold }]}>⚠️ Faltam {plan.goalSessions - totalPlanned} treinos no plano para bater a meta.</Text>
        ) : null}
      </Card>

      {/* Ações */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <SmallButton label="Gerar semana" icon="sparkles" onPress={generate} color="#fff" bg={colors.primary} />
        <SmallButton label="Copiar p/ próxima" icon="copy-outline" onPress={copyToNext} />
        <SmallButton label="Limpar" icon="trash-outline" onPress={() => confirmAction('Limpar semana?', 'Todos os treinos desta semana serão retirados do plano.', () => store.clearWeek(week), 'Limpar')} />
        <SmallButton label="Meus treinos" icon="list" onPress={() => router.push('/treinos')} />
      </View>

      {/* Dias */}
      {ALL_DAYS.map((d) => {
        const date = addDays(monday, d);
        const ids = plan.days[d];
        const done = doneByDate.get(toISODate(date)) ?? new Set();
        const isToday = week === currentWeek && d === dayIndex(today);
        return (
          <Card key={d} style={isToday ? { borderColor: colors.primary, borderWidth: 2 } : undefined}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={[styles.h3, isToday && { color: colors.primary }]}>
                {DAY_LABELS[d]}
                {isToday ? ' · hoje' : ''}
              </Text>
              <Text style={styles.small}>
                {String(date.getDate()).padStart(2, '0')}/{String(date.getMonth() + 1).padStart(2, '0')}
              </Text>
            </View>
            {ids.length === 0 ? <Text style={styles.muted}>😴 Descanso</Text> : null}
            {ids.map((id, index) => {
              const w = workouts.find((x) => x.id === id);
              if (!w) return null;
              const isDone = done.has(id);
              return (
                <Pressable
                  key={`${id}-${index}`}
                  onPress={() => setSelected({ day: d, index, workoutId: id })}
                  accessibilityRole="button"
                  accessibilityHint="Abre opções: começar, mover ou remover"
                  style={({ pressed }) => [styles.row, { paddingVertical: 6, paddingHorizontal: 6, marginHorizontal: -6, borderRadius: radius.md, backgroundColor: pressed ? colors.cardAlt : 'transparent' }]}>
                  <ModalityIcon modality={w.modality} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.body, { fontWeight: '600' }]}>{w.name}</Text>
                    <Text style={styles.small} numberOfLines={1}>
                      {workoutSummary(w, exercises)}
                    </Text>
                  </View>
                  {isDone ? <Ionicons name="checkmark-circle" size={24} color={colors.success} /> : <Ionicons name="ellipsis-horizontal" size={20} color={colors.textMuted} />}
                </Pressable>
              );
            })}
            {!isPastWeek ? (
              <Pressable onPress={() => setAddingTo(d)} accessibilityRole="button" style={[styles.row, { gap: 6, paddingVertical: 6 }]}>
                <Ionicons name="add-circle" size={22} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Adicionar treino</Text>
              </Pressable>
            ) : null}
          </Card>
        );
      })}

      {/* Adicionar treino a um dia */}
      <Sheet visible={addingTo !== null} title={addingTo !== null ? `Adicionar na ${DAY_LABELS[addingTo]}` : ''} onClose={() => setAddingTo(null)}>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[{ value: 'todos', label: 'Todos' }, ...MODALITIES.map((m) => ({ value: m, label: modalityInfo[m].emoji + ' ' + modalityInfo[m].label }))]}
        />
        {pickable.map((w) => (
          <ListItem
            key={w.id}
            left={<ModalityIcon modality={w.modality} size={36} />}
            label={w.name}
            sublabel={workoutSummary(w, exercises)}
            onPress={() => {
              if (addingTo !== null) store.addToDay(week, addingTo, w.id);
              setAddingTo(null);
            }}
          />
        ))}
        {pickable.length === 0 ? <Text style={styles.muted}>Nenhum treino dessa modalidade ainda.</Text> : null}
        <ListItem
          icon="add"
          iconColor={colors.primary}
          label="Criar novo treino"
          onPress={() => {
            setAddingTo(null);
            router.push('/treinos/editar');
          }}
        />
      </Sheet>

      {/* Opções de um treino planejado */}
      <Sheet visible={!!selected} title={selectedWorkout?.name ?? ''} onClose={() => setSelected(null)}>
        {selected && selectedWorkout ? (
          <>
            {!isPastWeek ? (
              <ListItem
                icon="play"
                iconColor={colors.success}
                label="Abrir treino"
                onPress={() => {
                  setSelected(null);
                  router.push(`/treino/${selected.workoutId}`);
                }}
              />
            ) : null}
            <ListItem
              icon="create-outline"
              label="Editar treino"
              onPress={() => {
                setSelected(null);
                router.push({ pathname: '/treinos/editar', params: { id: selected.workoutId } });
              }}
            />
            {!isPastWeek ? (
              <>
                <Text style={[styles.small, { marginTop: 8 }]}>MOVER PARA</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {ALL_DAYS.map((d) => (
                    <Pressable
                      key={d}
                      disabled={d === selected.day}
                      onPress={() => {
                        store.moveWorkout(week, selected.day, selected.index, d);
                        setSelected(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Mover para ${DAY_LABELS[d]}`}
                      style={{ minWidth: 56, paddingVertical: 12, alignItems: 'center', borderRadius: radius.md, backgroundColor: d === selected.day ? colors.primary : colors.cardAlt }}>
                      <Text style={{ color: d === selected.day ? '#fff' : colors.text, fontWeight: '700' }}>{DAY_SHORT[d]}</Text>
                    </Pressable>
                  ))}
                </View>
                <ListItem
                  icon="remove-circle-outline"
                  danger
                  label="Remover deste dia"
                  onPress={() => {
                    store.removeFromDay(week, selected.day, selected.index);
                    setSelected(null);
                  }}
                />
              </>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const navBtn = { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' } as const;
