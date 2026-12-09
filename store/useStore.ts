import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addDays, dayIndex, parseISODate, toISODate, weekStartISO } from '@/lib/dates';
import { xpForSession } from '@/lib/gamification';
import { emptyDays, generateWeek } from '@/lib/planner';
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

  // --- Planejamento semanal ---
  /** Plano da semana. Se não existir, repete a última semana planejada (ou um plano vazio). */
  getWeekPlan: (weekStart: string) => WeekPlan;
  setDayWorkouts: (weekStart: string, day: DayIndex, workoutIds: string[]) => void;
  addToDay: (weekStart: string, day: DayIndex, workoutId: string) => void;
  removeFromDay: (weekStart: string, day: DayIndex, index: number) => void;
  moveWorkout: (weekStart: string, from: DayIndex, index: number, to: DayIndex) => void;
  setWeekGoal: (weekStart: string, goal: number) => void;
  /** Copia o plano de uma semana para outra (sobrescreve). */
  copyWeek: (fromWeek: string, toWeek: string) => void;
  /** Gera uma semana sugerida equilibrada e salva. */
  generateWeekPlan: (weekStart: string) => void;
  clearWeek: (weekStart: string) => void;
  goalForWeek: (weekStart: string) => number;

  // --- Treinos e exercícios ---
  /** Cria (sem id) ou atualiza um treino. Retorna o id. */
  saveWorkout: (w: Workout) => string;
  /** Exclui o treino e o retira de todas as semanas futuras e da atual. */
  deleteWorkout: (id: string) => void;
  saveExercise: (e: Exercise) => string;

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
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

function clonePlan(p: WeekPlan, weekStart: string): WeekPlan {
  const days = emptyDays();
  for (const d of [0, 1, 2, 3, 4, 5, 6] as DayIndex[]) days[d] = [...p.days[d]];
  return { weekStart, days, goalSessions: p.goalSessions };
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => {
      /** Aplica uma alteração ao plano da semana, criando-o se preciso. */
      const updatePlan = (weekStart: string, fn: (p: WeekPlan) => WeekPlan) =>
        set((st) => ({ weekPlans: { ...st.weekPlans, [weekStart]: fn(get().getWeekPlan(weekStart)) } }));

      return {
        ...initialState(),

        logSession: (s) => {
          const session: Session = { ...s, id: newId('s'), xp: xpForSession(s) };
          set((st) => ({
            sessions: [...st.sessions, session],
            profile: { ...st.profile, coins: st.profile.coins + Math.round(session.xp / 10) },
          }));
          return session;
        },

        getWeekPlan: (weekStart) => {
          const plans = get().weekPlans;
          if (plans[weekStart]) return plans[weekStart];
          const previous = Object.keys(plans)
            .filter((k) => k < weekStart)
            .sort()
            .pop();
          if (previous) return clonePlan(plans[previous], weekStart);
          return { weekStart, days: emptyDays(), goalSessions: DEFAULT_WEEKLY_GOAL };
        },

        setDayWorkouts: (weekStart, day, ids) => updatePlan(weekStart, (p) => ({ ...p, days: { ...p.days, [day]: ids } })),

        addToDay: (weekStart, day, workoutId) =>
          updatePlan(weekStart, (p) => ({ ...p, days: { ...p.days, [day]: [...p.days[day], workoutId] } })),

        removeFromDay: (weekStart, day, index) =>
          updatePlan(weekStart, (p) => ({ ...p, days: { ...p.days, [day]: p.days[day].filter((_, i) => i !== index) } })),

        moveWorkout: (weekStart, from, index, to) =>
          updatePlan(weekStart, (p) => {
            const id = p.days[from][index];
            if (id === undefined || from === to) return p;
            const days = { ...p.days, [from]: p.days[from].filter((_, i) => i !== index) };
            days[to] = [...days[to], id];
            return { ...p, days };
          }),

        setWeekGoal: (weekStart, goal) =>
          updatePlan(weekStart, (p) => ({ ...p, goalSessions: Math.max(1, Math.min(14, Math.round(goal))) })),

        copyWeek: (fromWeek, toWeek) =>
          set((st) => ({ weekPlans: { ...st.weekPlans, [toWeek]: clonePlan(get().getWeekPlan(fromWeek), toWeek) } })),

        generateWeekPlan: (weekStart) =>
          set((st) => {
            const today = new Date();
            const current = get().getWeekPlan(weekStart);
            // Na semana atual, só planeja de hoje em diante e mantém o que já passou.
            const startDay = weekStart === weekStartISO(today) ? dayIndex(today) : 0;
            return {
              weekPlans: {
                ...st.weekPlans,
                [weekStart]: generateWeek({ weekStart, goalSessions: current.goalSessions, workouts: st.workouts, sessions: st.sessions, startDay, current }),
              },
            };
          }),

        clearWeek: (weekStart) => updatePlan(weekStart, (p) => ({ ...p, days: emptyDays() })),

        goalForWeek: (weekStart) => get().weekPlans[weekStart]?.goalSessions ?? DEFAULT_WEEKLY_GOAL,

        saveWorkout: (w) => {
          const id = w.id || newId('w');
          const workout = { ...w, id } as Workout;
          set((st) => {
            const exists = st.workouts.some((x) => x.id === id);
            return { workouts: exists ? st.workouts.map((x) => (x.id === id ? workout : x)) : [...st.workouts, workout] };
          });
          return id;
        },

        deleteWorkout: (id) =>
          set((st) => {
            // Semanas passadas ficam como estão (histórico); da semana atual em diante, remove.
            const current = weekStartISO(new Date());
            const weekPlans: Record<string, WeekPlan> = {};
            for (const [k, p] of Object.entries(st.weekPlans)) {
              if (k < current) {
                weekPlans[k] = p;
                continue;
              }
              const days = emptyDays();
              for (const d of [0, 1, 2, 3, 4, 5, 6] as DayIndex[]) days[d] = p.days[d].filter((x) => x !== id);
              weekPlans[k] = { ...p, days };
            }
            return { workouts: st.workouts.filter((w) => w.id !== id), weekPlans };
          }),

        saveExercise: (e) => {
          const id = e.id || newId('ex');
          const ex = { ...e, id };
          set((st) => {
            const exists = st.exercises.some((x) => x.id === id);
            return { exercises: exists ? st.exercises.map((x) => (x.id === id ? ex : x)) : [...st.exercises, ex] };
          });
          return id;
        },

        setProfileName: (name) => set((st) => ({ profile: { ...st.profile, name } })),

        resetToSampleData: () => set(initialState()),

        clearAllData: () => {
          const wk = weekStartISO(new Date());
          set({
            ...initialState(),
            sessions: [],
            weekPlans: { [wk]: defaultWeekPlan(wk) },
            profile: { name: get().profile.name, coins: 0, shields: 0 },
          });
        },
      };
    },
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

/** Semana (segunda-feira) deslocada em N semanas. */
export function shiftWeek(weekStart: string, n: number): string {
  return toISODate(addDays(parseISODate(weekStart), 7 * n));
}
