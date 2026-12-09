import { useEffect } from 'react';

import { addDays, dayIndex, parseISODate, toISODate, weekStartISO } from '@/lib/dates';
import { bossFor, BOSS_HP } from '@/lib/bosses';
import { coachMessage, coachTitle, COACHES, type CoachContext } from '@/lib/coach';
import { contractFor, sessionsInWeek } from '@/lib/contract';
import { computeStreak } from '@/lib/gamification';
import { readiness } from '@/lib/recovery';
import { remindersSupported, scheduleReminders } from '@/lib/reminders';
import type { CoachId } from '@/lib/types';
import { useStore } from '@/store/useStore';

type StoreState = ReturnType<typeof useStore.getState>;

/** Situação do dia para o treinador. Para dias futuros, supõe que nada mais foi treinado até lá. */
export function coachContext(st: StoreState, day: Date): CoachContext {
  const { sessions, profile, workouts, recovery } = st;
  const dayISO = toISODate(day);
  const week = weekStartISO(day);
  const past = sessions.filter((s) => toISODate(new Date(s.date)) <= dayISO);
  const last = past.reduce<string | null>((a, s) => (a && a > s.date ? a : s.date), null);
  const daysSinceLast = last ? Math.round((parseISODate(dayISO).getTime() - parseISODate(toISODate(new Date(last))).getTime()) / 86400000) : null;
  const trainedToday = daysSinceLast === 0;
  const doneIds = new Set(sessions.filter((s) => toISODate(new Date(s.date)) === dayISO).map((s) => s.workoutId));
  const planned = st
    .getWeekPlan(week)
    .days[dayIndex(day)].map((id) => workouts.find((w) => w.id === id))
    .find((w) => w && !doneIds.has(w.id));
  const rec = recovery.find((r) => r.date === dayISO);
  const boss = bossFor(day, sessions, profile.bossesClaimed ?? []);
  const contract = contractFor(profile, week);
  const weekDone = sessionsInWeek(sessions, week);
  return {
    name: profile.name,
    daysSinceLast,
    trainedToday,
    plannedToday: planned?.name,
    weekDone,
    weekGoal: st.goalForWeek(week),
    streakWeeks: computeStreak(sessions, st.goalForWeek, day, profile.protectedWeeks).weeks,
    readiness: rec ? readiness(rec).score : undefined,
    bossHpPct: boss.defeated ? undefined : ((BOSS_HP - boss.damage) / BOSS_HP) * 100,
    contractLeft: contract?.status === 'ativo' ? Math.max(0, contract.sessions - weekDone) : undefined,
  };
}

export const coachOf = (id?: CoachId) => COACHES.find((c) => c.id === (id ?? 'parceiro'))!;

/** Recado do treinador para hoje. */
export function useCoachMessage(): { emoji: string; name: string; message: string } {
  const st = useStore();
  const coach = coachOf(st.profile.coach);
  const today = new Date();
  return { emoji: coach.emoji, name: coach.name, message: coachMessage(coach.id, coachContext(st, today), toISODate(today)) };
}

/** Reagenda os lembretes da próxima semana sempre que o app abre (ou as preferências mudam). */
export function useReminderSync() {
  const reminders = useStore((s) => s.profile.reminders);
  const coach = useStore((s) => s.profile.coach);
  const sessionsCount = useStore((s) => s.sessions.length);
  useEffect(() => {
    if (!remindersSupported || !reminders?.enabled) return;
    const st = useStore.getState();
    const c = coachOf(coach);
    const messages = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(new Date(), i);
      day.setHours(reminders.hour, 0, 0, 0);
      const ctx = coachContext(st, day);
      // Dias futuros: ainda não treinou nesse dia.
      return { date: day, title: coachTitle(c.id), body: coachMessage(c.id, { ...ctx, trainedToday: i === 0 && ctx.trainedToday }, toISODate(day)) };
    });
    scheduleReminders(messages).catch(() => undefined);
  }, [reminders?.enabled, reminders?.hour, coach, sessionsCount]);
}
