import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BigButton, Card, ComingSoon, ModalityIcon, ProgressBar, Screen, SectionTitle, styles } from '@/components/ui';
import { DAY_LABELS, dayIndex, toISODate, weekStartISO } from '@/lib/dates';
import { workoutSummary } from '@/lib/format';
import { ATTRIBUTE_SCALE, avatarForLevel, computeStreak, levelInfo, titleForLevel, totalXp, xpByModality } from '@/lib/gamification';
import { colors, modalityInfo, radius } from '@/lib/theme';
import { MODALITIES } from '@/lib/types';
import { useStore } from '@/store/useStore';

const QUOTES = [
  'Disciplina é fazer mesmo sem vontade.',
  'Um treino ruim ainda vence o treino que não aconteceu.',
  'Seu eu do futuro está assistindo. Dê um show.',
  'Pequenos passos todo dia viram grandes saltos.',
  'O suor de hoje é o recorde de amanhã.',
];

export default function HomeScreen() {
  const { profile, sessions, workouts, exercises, getWeekPlan, goalForWeek } = useStore();

  const today = new Date();
  const todayISO = toISODate(today);
  const plan = getWeekPlan(weekStartISO(today));
  const todaysWorkouts = plan.days[dayIndex(today)].map((id) => workouts.find((w) => w.id === id)).filter((w) => w !== undefined);
  const doneToday = new Set(sessions.filter((s) => toISODate(new Date(s.date)) === todayISO).map((s) => s.workoutId));

  const xp = useMemo(() => totalXp(sessions), [sessions]);
  const lvl = levelInfo(xp);
  const attrs = useMemo(() => xpByModality(sessions), [sessions]);
  const streak = useMemo(() => computeStreak(sessions, goalForWeek, today), [sessions, goalForWeek]); // eslint-disable-line react-hooks/exhaustive-deps
  const quote = QUOTES[today.getDate() % QUOTES.length];
  const nextWorkout = todaysWorkouts.find((w) => !doneToday.has(w.id));

  return (
    <Screen>
      {/* Cabeçalho: avatar + nível */}
      <View style={styles.row}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.primary }}>
          <Text style={{ fontSize: 38 }}>{avatarForLevel(lvl.level)}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.muted}>Olá, {profile.name}!</Text>
          <Text style={styles.h2}>
            Nível {lvl.level} · <Text style={{ color: colors.xp }}>{titleForLevel(lvl.level)}</Text>
          </Text>
          <ProgressBar progress={lvl.progress} color={colors.xp} />
          <Text style={styles.small}>
            {lvl.current} / {lvl.needed} XP para o nível {lvl.level + 1}
          </Text>
        </View>
      </View>

      {/* Sequência + moedas */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1.4 }}>
          <View style={styles.row}>
            <Text style={{ fontSize: 30 + Math.min(streak.weeks, 10) * 1.5 }}>🔥</Text>
            <View>
              <Text style={[styles.h2, { color: colors.fire }]}>{streak.weeks} {streak.weeks === 1 ? 'semana' : 'semanas'}</Text>
              <Text style={styles.small}>de sequência</Text>
            </View>
          </View>
          <ProgressBar progress={streak.currentWeekDone / streak.currentWeekGoal} color={colors.fire} height={8} />
          <Text style={styles.small}>
            {streak.currentWeekComplete
              ? 'Meta da semana batida! 🎉'
              : `${streak.currentWeekDone}/${streak.currentWeekGoal} treinos nesta semana`}
          </Text>
        </Card>
        <Card style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={[styles.h3, { color: colors.gold }]}>🪙 {profile.coins}</Text>
          <Text style={styles.small}>moedas</Text>
          <Text style={[styles.h3, { color: '#60A5FA', marginTop: 4 }]}>🛡️ {profile.shields}</Text>
          <Text style={styles.small}>escudos</Text>
        </Card>
      </View>

      {/* Frase do dia */}
      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primary + '55' }}>
        <Text style={[styles.body, { fontStyle: 'italic' }]}>“{quote}”</Text>
      </Card>

      {/* Treino de hoje */}
      <SectionTitle>Treino de hoje · {DAY_LABELS[dayIndex(today)]}</SectionTitle>
      {todaysWorkouts.length === 0 ? (
        <Card>
          <Text style={styles.h3}>😴 Dia de descanso</Text>
          <Text style={styles.muted}>Recuperar também é treinar. Que tal um alongamento leve?</Text>
        </Card>
      ) : (
        todaysWorkouts.map((w) => {
          const done = doneToday.has(w.id);
          return (
            <Pressable key={w.id} onPress={() => router.push(`/treino/${w.id}`)}>
              <Card style={done ? { opacity: 0.6 } : undefined}>
                <View style={styles.row}>
                  <ModalityIcon modality={w.modality} size={48} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.h3}>{w.name}</Text>
                    <Text style={styles.small}>{workoutSummary(w, exercises)}</Text>
                  </View>
                  {done ? <Ionicons name="checkmark-circle" size={28} color={colors.success} /> : <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />}
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
      {nextWorkout ? (
        <BigButton label="Começar treino" icon="play" onPress={() => router.push(`/treino/${nextWorkout.id}`)} />
      ) : null}

      {/* Atributos */}
      <SectionTitle>Atributos</SectionTitle>
      <Card style={{ gap: 14 }}>
        {MODALITIES.map((m) => {
          const info = modalityInfo[m];
          const a = levelInfo(attrs[m], ATTRIBUTE_SCALE);
          return (
            <View key={m} style={{ gap: 6 }}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <Text style={styles.body}>
                  {info.emoji} {info.attribute}
                </Text>
                <View style={{ backgroundColor: info.color + '26', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 }}>
                  <Text style={{ color: info.color, fontWeight: '800' }}>Nv {a.level}</Text>
                </View>
              </View>
              <ProgressBar progress={a.progress} color={info.color} height={8} />
            </View>
          );
        })}
      </Card>

      {/* Missões */}
      <SectionTitle>Missões diárias</SectionTitle>
      <ComingSoon stage="Etapa 5" items={['Missões diárias e semanais com recompensa de XP e moedas', 'Chefão do mês com barra de vida']} />
    </Screen>
  );
}
