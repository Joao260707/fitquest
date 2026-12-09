import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CoachCard, ContractCard, QuickCard, RecoveryCard, WeatherCard } from '@/components/extras';
import { SmallButton } from '@/components/forms';
import { ChestModal } from '@/components/rewards/ChestModal';
import { BossCard, MissionList } from '@/components/progress';
import { BigButton, Card, ModalityIcon, ProgressBar, Screen, SectionTitle, styles } from '@/components/ui';
import { useCoachMessage, useReminderSync } from '@/hooks/useCoach';
import { useNow } from '@/hooks/useNow';
import { DAY_LABELS, dayIndex, toISODate, weekStartISO } from '@/lib/dates';
import { workoutSummary } from '@/lib/format';
import { bossFor } from '@/lib/bosses';
import { ATTRIBUTE_SCALE, computeStreak, levelInfo, playerXp, xpByModality } from '@/lib/gamification';
import { attributeLevels, displayTitle } from '@/lib/titles';
import { MAX_SHIELDS, streakBonusRate, weeksToNextShield } from '@/lib/rewards';
import { colors, modalityInfo, radius } from '@/lib/theme';
import { activeElapsedMs, MODALITIES } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function HomeScreen() {
  const { profile, sessions, workouts, exercises, getWeekPlan, goalForWeek, active, settle, dismissNotice, getMissions } = useStore();
  const [chestOpen, setChestOpen] = useState(false);
  const pendingChests = profile.pendingChests?.length ?? 0;

  // Fecha semanas que terminaram (usa escudo ou zera a sequência) ao abrir o app.
  useEffect(() => {
    settle();
  }, [settle]);
  const activeWorkout = active ? workouts.find((w) => w.id === active.workoutId) : undefined;
  const now = useNow(30000, !!active);

  const today = new Date();
  const todayISO = toISODate(today);
  const plan = getWeekPlan(weekStartISO(today));
  const todaysWorkouts = plan.days[dayIndex(today)].map((id) => workouts.find((w) => w.id === id)).filter((w) => w !== undefined);
  const doneToday = new Set(sessions.filter((s) => toISODate(new Date(s.date)) === todayISO).map((s) => s.workoutId));

  const xp = playerXp(sessions, profile);
  const lvl = levelInfo(xp);
  const attrs = useMemo(() => xpByModality(sessions), [sessions]);
  const streak = useMemo(() => computeStreak(sessions, goalForWeek, today, profile.protectedWeeks), [sessions, goalForWeek, profile.protectedWeeks]); // eslint-disable-line react-hooks/exhaustive-deps
  const coach = useCoachMessage();
  useReminderSync();
  const trainedToday = sessions.some((s) => toISODate(new Date(s.date)) === todayISO);
  const nextWorkout = todaysWorkouts.find((w) => !doneToday.has(w.id));

  return (
    <Screen>
      {/* Cabeçalho: avatar + nível */}
      <View style={styles.row}>
        <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button" accessibilityLabel="Abrir perfil e loja de avatar">
          <Avatar profile={profile} level={lvl.level} />
        </Pressable>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.muted}>Olá, {profile.name}!</Text>
          <Text style={styles.h2}>
            Nível {lvl.level} · <Text style={{ color: colors.xp }}>{displayTitle(profile.selectedTitle, attributeLevels(attrs), lvl.level)}</Text>
          </Text>
          <ProgressBar progress={lvl.progress} color={colors.xp} />
          <Text style={styles.small}>
            {lvl.current} / {lvl.needed} XP para o nível {lvl.level + 1}
          </Text>
        </View>
      </View>

      {/* Avisos (escudo usado, sequência perdida, escudo ganho) */}
      {(profile.notices ?? []).map((n) => (
        <Card key={n.id} style={{ borderColor: colors.primary + '88' }}>
          <View style={styles.row}>
            <Text style={{ fontSize: 30 }}>{n.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>{n.title}</Text>
              <Text style={styles.small}>{n.text}</Text>
            </View>
            <Pressable onPress={() => dismissNotice(n.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fechar aviso">
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>
        </Card>
      ))}

      {/* Baú da semana */}
      {pendingChests > 0 ? (
        <Pressable onPress={() => setChestOpen(true)} accessibilityRole="button">
          <Card style={{ backgroundColor: colors.gold + '1f', borderColor: colors.gold }}>
            <View style={styles.row}>
              <Text style={{ fontSize: 40 }}>🎁</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.h3, { color: colors.gold }]}>{pendingChests === 1 ? 'Baú da semana disponível!' : `${pendingChests} baús disponíveis!`}</Text>
                <Text style={styles.small}>Você bateu a meta. Toque para abrir.</Text>
              </View>
              <Text style={{ color: colors.gold, fontWeight: '800' }}>Abrir ›</Text>
            </View>
          </Card>
        </Pressable>
      ) : null}
      <ChestModal visible={chestOpen} onClose={() => setChestOpen(false)} />

      {/* Treino em andamento */}
      {active && activeWorkout ? (
        <Pressable onPress={() => router.push(`/treino/${active.workoutId}`)} accessibilityRole="button">
          <Card style={{ backgroundColor: colors.success + '22', borderColor: colors.success }}>
            <View style={styles.row}>
              <Text style={{ fontSize: 28 }}>{active.pausedAt ? '⏸️' : '⏱️'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.h3, { color: colors.success }]}>Treino em andamento</Text>
                <Text style={styles.small}>
                  {activeWorkout.name} · {Math.floor(activeElapsedMs(active, now) / 60000)} min
                </Text>
              </View>
              <Text style={{ color: colors.success, fontWeight: '800' }}>Continuar ›</Text>
            </View>
          </Card>
        </Pressable>
      ) : null}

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
          {streakBonusRate(streak.weeks) > 0 ? (
            <Text style={[styles.small, { color: colors.xp, fontWeight: '700' }]}>✨ +{Math.round(streakBonusRate(streak.weeks) * 100)}% de XP por sequência</Text>
          ) : null}
        </Card>
        <Card style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={[styles.h3, { color: colors.gold }]}>🪙 {profile.coins}</Text>
          <Text style={styles.small}>moedas</Text>
          <Text style={[styles.h3, { color: '#60A5FA', marginTop: 4 }]}>
            🛡️ {profile.shields}
            <Text style={styles.small}>/{MAX_SHIELDS}</Text>
          </Text>
          <Text style={styles.small}>
            {profile.shields >= MAX_SHIELDS ? 'escudos (máximo)' : `escudos · próximo em ${weeksToNextShield(streak.weeks)} sem.`}
          </Text>
        </Card>
      </View>

      {/* Recado do treinador e check-in de recuperação */}
      <CoachCard {...coach} />
      <RecoveryCard />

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
      {nextWorkout && !active ? (
        <BigButton label="Começar treino" icon="play" onPress={() => router.push(`/treino/${nextWorkout.id}`)} />
      ) : null}
      {!trainedToday && !active ? <QuickCard /> : null}
      <SmallButton label="Registrar atividade feita fora do app" icon="create-outline" onPress={() => router.push('/registrar')} />
      <WeatherCard planned={todaysWorkouts.map((w) => w.modality)} />

      {/* Contrato da semana */}
      <ContractCard />

      {/* Missões e chefão */}
      <MissionList title="🎯 Missões de hoje" missions={getMissions().daily} />
      <BossCard boss={bossFor(today, sessions, profile.bossesClaimed ?? [])} compact onPress={() => router.push({ pathname: '/conquistas', params: { aba: 'chefao' } })} />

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

    </Screen>
  );
}
