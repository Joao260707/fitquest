import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { weekStartISO } from '@/lib/dates';
import { xpForSession } from '@/lib/gamification';
import { defaultWeekPlan, SEED_EXERCISES, SEED_WORKOUTS, seedSessions, seedWeekPlans } from '@/lib/seed';
import type { DayIndex, Exercise, Profile, Session, WeekPlan, Workout } from '@/lib/types';

export const DEFAULT_WEEKLY_GOAL = 4;

interface State {
  profile: Profile;
  exercises: Exercise[];
  workouts: Workout[];
  weekPlans: Record<string, WeekPlan>;
  sessions: Session[];
}

interface Actions {
  /** Registra uma sessão e calcula o XP. Retorna a sessão criada. */
  logSession: (s: Omit<Session, 'id' | 'xp'>) => Session;
  /** Plano da semana (cria um padrão se não existir). */
  getWeekPlan: (weekStart: string) => WeekPlan;
  setDayWorkouts: (weekStart: string, day: DayIndex, workoutIds: string[]) => void;
  goalForWeek: (weekStart: string) => number;
  setProfileName: (name: string) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
}

function initialState(): State {
  return {
    profile: { name: 'Atleta', coins: 120, shields: 1 },
    exercises: SEED_EXERCISES,
    workouts: SEED_WORKOUTS,
    weekPlans: seedWeekPlans(),
    sessions: seedSessions(),
  };
}

let idCounter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initialState(),

      logSession: (s) => {
        const session: Session = { ...s, id: newId('s'), xp: xpForSession(s) };
        set((st) => ({
          sessions: [...st.sessions, session],
          profile: { ...st.profile, coins: st.profile.coins + Math.round(session.xp / 10) },
        }));
        return session;
      },

      getWeekPlan: (weekStart) => get().weekPlans[weekStart] ?? defaultWeekPlan(weekStart),

      setDayWorkouts: (weekStart, day, workoutIds) =>
        set((st) => {
          const plan = st.weekPlans[weekStart] ?? defaultWeekPlan(weekStart);
          return { weekPlans: { ...st.weekPlans, [weekStart]: { ...plan, days: { ...plan.days, [day]: workoutIds } } } };
        }),

      goalForWeek: (weekStart) => get().weekPlans[weekStart]?.goalSessions ?? DEFAULT_WEEKLY_GOAL,

      setProfileName: (name) => set((st) => ({ profile: { ...st.profile, name } })),

      resetToSampleData: () => set(initialState()),

      clearAllData: () =>
        set({
          ...initialState(),
          sessions: [],
          weekPlans: { [weekStartISO(new Date())]: defaultWeekPlan(weekStartISO(new Date())) },
          profile: { name: get().profile.name, coins: 0, shields: 0 },
        }),
    }),
    {
      name: 'fitquest-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        profile: s.profile,
        exercises: s.exercises,
        workouts: s.workouts,
        weekPlans: s.weekPlans,
        sessions: s.sessions,
      }),
    },
  ),
);
