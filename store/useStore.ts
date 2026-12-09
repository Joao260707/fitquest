import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addDays, dayIndex, parseISODate, toISODate, weekStartISO } from '@/lib/dates';
import { ACHIEVEMENTS, RARITY, unlockedAchievements, type Rarity } from '@/lib/achievements';
import { BOSS_REWARD, bossFor } from '@/lib/bosses';
import { computeStreak, levelInfo, playerXp, xpForSession } from '@/lib/gamification';
import { dailyMissions, weeklyMissions, type Mission } from '@/lib/missions';
import { SKILL_REWARD, skillTree } from '@/lib/skilltree';
import { checkWeekCompletion, rollChest, settleWeeks, xpBonuses, type ChestReward, type WeekCompletion } from '@/lib/rewards';
import { emptyDays, generateWeek } from '@/lib/planner';
import { defaultWeekPlan, SEED_EXERCISES, SEED_WORKOUTS, seedBody, seedSessions, seedWeekPlans } from '@/lib/seed';
import { detectRecords, type PersonalRecord } from '@/lib/history';
import { checkContract, settleContracts, signContract } from '@/lib/contract';
import { canBuy, shopItem, type BuyError, type ShopKind } from '@/lib/shop';
import type { BackupData } from '@/lib/backup';
import type { DayForecast } from '@/lib/weather';
import { activeElapsedMs, isStrength, type ActiveWorkout, type BodyEntry, type City, type CoachId, type Contract, type RecoveryEntry, type DayIndex, type Exercise, type Profile, type Session, type WeekPlan, type Workout } from '@/lib/types';

export const DEFAULT_WEEKLY_GOAL = 4;

interface State {
  profile: Profile;
  exercises: Exercise[];
  workouts: Workout[];
  weekPlans: Record<string, WeekPlan>;
  sessions: Session[];
  body: BodyEntry[];
  recovery: RecoveryEntry[];
  /** Última previsão do tempo baixada (cache de 1 hora). */
  forecast: { key: string; fetchedAt: number; days: DayForecast[] } | null;
  active: ActiveWorkout | null;
}

export interface FinishResult {
  session: Session;
  records: PersonalRecord[];
  levelBefore: number;
  /** A sessão fez a semana bater a meta (ganhou baú). */
  completion: WeekCompletion | null;
  /** Medalhas e habilidades desbloqueadas por esta sessão. */
  unlocks: Unlock[];
  /** Missões que esta sessão completou (para resgatar). */
  missionsDone: Mission[];
  /** Contrato da semana cumprido com esta sessão. */
  contractWon?: Contract;
}

export interface Unlock {
  kind: 'medalha' | 'habilidade';
  emoji: string;
  name: string;
  rarity?: Rarity;
  xp: number;
  coins: number;
}

interface Actions {
  /** Registra uma sessão e calcula o XP. Retorna a sessão criada. */
  logSession: (s: Omit<Session, 'id' | 'xp' | 'bonuses'>, bonuses?: Session['bonuses']) => Session;

  // --- Recompensas ---
  /** Fecha semanas que terminaram: usa escudo ou zera a sequência. Pode chamar sempre. */
  settle: () => void;
  /** Abre o baú mais antigo pendente. */
  openChest: () => ChestReward | null;
  dismissNotice: (id: string) => void;
  /** Sequência atual (semanas), considerando escudos. */
  streakWeeks: () => number;

  // --- Missões, chefão, medalhas, habilidades, títulos ---
  getMissions: (date?: Date) => { daily: Mission[]; weekly: Mission[] };
  claimMission: (id: string) => { xp: number; coins: number } | null;
  toggleManualMission: (id: string) => void;
  claimBoss: () => { xp: number; coins: number; unlocks: Unlock[] } | null;
  /** Registra medalhas e habilidades novas. Com `silent`, não dá recompensa (histórico antigo). */
  syncProgress: (silent?: boolean) => Unlock[];
  selectTitle: (id: string | undefined) => void;

  // --- Treino em andamento ---
  /** Começa um treino a partir do plano (substitui qualquer treino em andamento). */
  startWorkout: (workoutId: string) => void;
  updateActive: (fn: (a: ActiveWorkout) => ActiveWorkout) => void;
  togglePause: () => void;
  /** Salva uma sessão já pronta (registro manual), com detecção de recordes. */
  commitSession: (draft: Omit<Session, 'id' | 'xp'>) => FinishResult;
  /** Salva o treino em andamento como sessão. Séries não marcadas são ignoradas. */
  finishActive: () => FinishResult | null;
  discardActive: () => void;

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

  // --- Etapa 7 ---
  /** Assina o contrato da semana. Retorna a mensagem de erro, ou null se deu certo. */
  signContract: (sessions: number, stake: number) => string | null;
  saveRecovery: (e: RecoveryEntry) => void;
  buyItem: (id: string) => BuyError | null;
  equipItem: (kind: ShopKind, id: string | undefined) => void;
  setCoach: (id: CoachId) => void;
  setReminders: (r: { enabled: boolean; hour: number }) => void;
  setCity: (c: City | undefined) => void;
  setForecast: (f: State['forecast']) => void;
  exportData: () => BackupData;
  restoreBackup: (d: BackupData) => void;

  saveBodyEntry: (e: BodyEntry) => void;
  deleteBodyEntry: (id: string) => void;
  setProfileName: (name: string) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
}

function initialState(): State {
  return {
    profile: { name: 'Atleta', coins: 120, shields: 1, lastSettledWeek: lastWeekISO() },
    exercises: SEED_EXERCISES,
    workouts: SEED_WORKOUTS,
    weekPlans: seedWeekPlans(),
    sessions: seedSessions(),
    body: seedBody(),
    recovery: [],
    forecast: null,
    active: null,
  };
}

function lastWeekISO(): string {
  return toISODate(addDays(parseISODate(weekStartISO(new Date())), -7));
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

        logSession: (s, bonuses) => {
          const extra = (bonuses ?? []).reduce((a, b) => a + b.xp, 0);
          const session: Session = { ...s, id: newId('s'), xp: xpForSession(s) + extra, ...(bonuses?.length ? { bonuses } : {}) };
          set((st) => ({
            sessions: [...st.sessions, session],
            profile: { ...st.profile, coins: st.profile.coins + Math.round(session.xp / 10) },
          }));
          return session;
        },

        startWorkout: (workoutId) => {
          const w = get().workouts.find((x) => x.id === workoutId);
          if (!w) return;
          const base = { workoutId, modality: w.modality, startedAt: Date.now(), pausedMs: 0 };
          let active: ActiveWorkout;
          if (isStrength(w)) {
            active = {
              ...base,
              blocks: w.blocks.map((b) => ({
                exerciseId: b.exerciseId,
                restSec: b.restSec,
                sets: Array.from({ length: b.sets }, () => ({ reps: b.reps, durationSec: b.durationSec, weightKg: b.weightKg, done: false })),
              })),
            };
          } else if (w.modality === 'natacao') {
            active = { ...base, distanceM: w.distanceM };
          } else {
            active = { ...base, distanceKm: w.distanceKm, elevationM: w.modality === 'ciclismo' ? w.elevationM : undefined };
          }
          set({ active });
        },

        updateActive: (fn) => set((st) => (st.active ? { active: fn(st.active) } : {})),

        togglePause: () =>
          set((st) => {
            const a = st.active;
            if (!a) return {};
            const now = Date.now();
            if (a.pausedAt) return { active: { ...a, pausedMs: a.pausedMs + (now - a.pausedAt), pausedAt: undefined } };
            return { active: { ...a, pausedAt: now, rest: undefined } };
          }),

        finishActive: () => {
          const a = get().active;
          if (!a) return null;
          const durationMin = Math.max(1, Math.round(activeElapsedMs(a) / 60000));
          const base = { date: new Date().toISOString(), modality: a.modality, workoutId: a.workoutId, durationMin };
          const draft: Omit<Session, 'id' | 'xp'> = a.blocks
            ? {
                ...base,
                sets: a.blocks.flatMap((b) =>
                  b.sets.filter((x) => x.done).map((x) => ({ exerciseId: b.exerciseId, reps: x.reps, durationSec: x.durationSec, weightKg: x.weightKg || undefined })),
                ),
              }
            : { ...base, distanceKm: a.distanceKm, distanceM: a.distanceM, elevationM: a.elevationM };
          const result = get().commitSession(draft);
          set({ active: null });
          return result;
        },

        commitSession: (draft) => {
          get().settle();
          const { sessions, exercises } = get();
          const records = detectRecords(sessions, draft, exercises);
          const levelBefore = levelInfo(playerXp(sessions, get().profile)).level;
          const sessionDate = new Date(draft.date);
          const missionsBefore = get().getMissions(sessionDate);
          const bonuses = xpBonuses(xpForSession(draft), records.length, get().streakWeeks());
          const session = get().logSession(draft, bonuses);
          const { profile, completion } = checkWeekCompletion({
            profile: get().profile,
            before: sessions,
            after: get().sessions,
            session,
            goalForWeek: get().goalForWeek,
          });
          if (completion) set({ profile });
          const contract = checkContract(get().profile, get().sessions, sessionDate);
          if (contract) set({ profile: contract.profile });
          const unlocks = get().syncProgress();
          const missionsAfter = get().getMissions(sessionDate);
          const wasDone = new Set([...missionsBefore.daily, ...missionsBefore.weekly].filter((m) => m.done).map((m) => m.id));
          const missionsDone = [...missionsAfter.daily, ...missionsAfter.weekly].filter((m) => m.done && !m.claimed && !wasDone.has(m.id));
          return { session, records, levelBefore, completion, unlocks, missionsDone, contractWon: contract?.won };
        },

        getMissions: (date = new Date()) => {
          const { sessions, profile, workouts } = get();
          const plan = get().getWeekPlan(weekStartISO(date));
          const planned = plan.days[dayIndex(date)].map((id) => workouts.find((w) => w.id === id)?.modality).filter((m) => m !== undefined);
          const claimed = profile.claimedMissions ?? [];
          return {
            daily: dailyMissions({ date, sessions, planned, claimed, manualDone: profile.manualMissions ?? [] }),
            weekly: weeklyMissions({ date, sessions, claimed }),
          };
        },

        claimMission: (id) => {
          const { daily, weekly } = get().getMissions();
          const m = [...daily, ...weekly].find((x) => x.id === id);
          if (!m || !m.done || m.claimed) return null;
          set((st) => ({
            profile: {
              ...st.profile,
              extraXp: (st.profile.extraXp ?? 0) + m.xp,
              coins: st.profile.coins + m.coins,
              claimedMissions: [...(st.profile.claimedMissions ?? []), id].slice(-300),
            },
          }));
          get().syncProgress();
          return { xp: m.xp, coins: m.coins };
        },

        toggleManualMission: (id) =>
          set((st) => {
            const list = st.profile.manualMissions ?? [];
            return { profile: { ...st.profile, manualMissions: list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-100) } };
          }),

        claimBoss: () => {
          const { sessions, profile } = get();
          const boss = bossFor(new Date(), sessions, profile.bossesClaimed ?? []);
          if (!boss.defeated || boss.claimed) return null;
          set((st) => ({
            profile: {
              ...st.profile,
              extraXp: (st.profile.extraXp ?? 0) + BOSS_REWARD.xp,
              coins: st.profile.coins + BOSS_REWARD.coins,
              bossesClaimed: [...(st.profile.bossesClaimed ?? []), boss.month],
            },
          }));
          return { ...BOSS_REWARD, unlocks: get().syncProgress() };
        },

        syncProgress: (silent = false) => {
          const { sessions, profile } = get();
          const level = levelInfo(playerXp(sessions, profile)).level;
          const ach = unlockedAchievements({ sessions, streakWeeks: get().streakWeeks(), level, bossesDefeated: (profile.bossesClaimed ?? []).length });
          const known = new Set(profile.achievements ?? []);
          const knownSkills = new Set(profile.skills ?? []);
          const newAch = ACHIEVEMENTS.filter((a) => ach.has(a.id) && !known.has(a.id));
          const newSkills = skillTree(sessions).filter((n) => n.status === 'feito' && !knownSkills.has(n.id));
          if (newAch.length === 0 && newSkills.length === 0) return [];

          const unlocks: Unlock[] = [
            ...newAch.map((a) => ({ kind: 'medalha' as const, emoji: a.emoji, name: a.name, rarity: a.rarity, xp: RARITY[a.rarity].xp, coins: RARITY[a.rarity].coins })),
            ...newSkills.map((n) => ({ kind: 'habilidade' as const, emoji: n.emoji, name: n.name, ...SKILL_REWARD })),
          ];
          const xp = silent ? 0 : unlocks.reduce((a, u) => a + u.xp, 0);
          const coins = silent ? 0 : unlocks.reduce((a, u) => a + u.coins, 0);
          set((st) => ({
            profile: {
              ...st.profile,
              extraXp: (st.profile.extraXp ?? 0) + xp,
              coins: st.profile.coins + coins,
              achievements: [...known, ...newAch.map((a) => a.id)],
              skills: [...knownSkills, ...newSkills.map((n) => n.id)],
            },
          }));
          return silent ? [] : unlocks;
        },

        selectTitle: (id) => set((st) => ({ profile: { ...st.profile, selectedTitle: id } })),

        settle: () => {
          const { profile, sessions, goalForWeek } = get();
          const next = settleWeeks({ profile, sessions, goalForWeek });
          if (next) set({ profile: next });
          const contracts = settleContracts(get().profile, sessions);
          if (contracts) set({ profile: contracts });
          // Primeira vez com medalhas/habilidades: registra o que já foi conquistado, sem recompensa.
          if (!get().profile.progressInitialized) {
            get().syncProgress(true);
            set((st) => ({ profile: { ...st.profile, progressInitialized: true } }));
          }
        },

        openChest: () => {
          const { profile } = get();
          const pending = profile.pendingChests ?? [];
          if (pending.length === 0) return null;
          const reward = rollChest(get().streakWeeks(), profile.shields);
          set({
            profile: {
              ...profile,
              coins: profile.coins + reward.coins,
              shields: profile.shields + (reward.shield ? 1 : 0),
              pendingChests: pending.slice(1),
            },
          });
          return reward;
        },

        dismissNotice: (id) => set((st) => ({ profile: { ...st.profile, notices: (st.profile.notices ?? []).filter((n) => n.id !== id) } })),

        streakWeeks: () => {
          const { sessions, goalForWeek, profile } = get();
          return computeStreak(sessions, goalForWeek, new Date(), profile.protectedWeeks).weeks;
        },

        discardActive: () => set({ active: null }),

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

        signContract: (target, stake) => {
          const r = signContract(get().profile, get().sessions, target, stake);
          if (r.error) return r.error;
          set({ profile: r.profile });
          return null;
        },

        saveRecovery: (e) => set((st) => ({ recovery: [...st.recovery.filter((x) => x.date !== e.date), e].sort((a, b) => a.date.localeCompare(b.date)).slice(-120) })),

        buyItem: (id) => {
          const { profile, sessions } = get();
          const owned = profile.owned ?? [];
          const err = canBuy(id, profile.coins, levelInfo(playerXp(sessions, profile)).level, owned);
          if (err) return err;
          const item = shopItem(id)!;
          set({ profile: { ...profile, coins: profile.coins - item.price, owned: [...owned, id], avatar: { ...profile.avatar, [item.kind]: id } } });
          return null;
        },

        equipItem: (kind, id) => {
          const { profile } = get();
          if (id && !(profile.owned ?? []).includes(id)) return;
          set({ profile: { ...profile, avatar: { ...profile.avatar, [kind]: id } } });
        },

        setCoach: (id) => set((st) => ({ profile: { ...st.profile, coach: id } })),
        setReminders: (r) => set((st) => ({ profile: { ...st.profile, reminders: r } })),
        setCity: (c) => set((st) => ({ profile: { ...st.profile, city: c }, forecast: null })),
        setForecast: (f) => set({ forecast: f }),

        exportData: () => {
          const { profile, exercises, workouts, weekPlans, sessions, body, recovery } = get();
          return { profile, exercises, workouts, weekPlans, sessions, body, recovery };
        },

        restoreBackup: (d) => set({ ...d, active: null, forecast: null }),

        saveBodyEntry: (e) =>
          set((st) => ({
            body: [...st.body.filter((x) => x.id !== e.id), e].sort((a, b) => a.date.localeCompare(b.date)),
          })),

        deleteBodyEntry: (id) => set((st) => ({ body: st.body.filter((x) => x.id !== id) })),

        setProfileName: (name) => set((st) => ({ profile: { ...st.profile, name } })),

        resetToSampleData: () => set(initialState()),

        clearAllData: () => {
          const wk = weekStartISO(new Date());
          set({
            ...initialState(),
            sessions: [],
            body: [],
            recovery: [],
            weekPlans: { [wk]: defaultWeekPlan(wk) },
            profile: { name: get().profile.name, coins: 0, shields: 0, lastSettledWeek: lastWeekISO() },
          });
        },
      };
    },
    {
      name: 'fitquest-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Dados salvos antes de uma atualização ganham os exercícios novos do app.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        const merged = { ...current, ...p };
        // Medidas só existem a partir da Etapa 6: dados antigos começam sem nenhuma.
        if (p.sessions && !p.body) merged.body = [];
        if (p.exercises) merged.exercises = [...p.exercises, ...SEED_EXERCISES.filter((e) => !p.exercises!.some((x) => x.id === e.id))];
        return merged;
      },
      partialize: (s) => ({
        profile: s.profile,
        exercises: s.exercises,
        workouts: s.workouts,
        weekPlans: s.weekPlans,
        sessions: s.sessions,
        body: s.body,
        recovery: s.recovery,
        forecast: s.forecast,
        active: s.active,
      }),
    },
  ),
);

/** Semana (segunda-feira) deslocada em N semanas. */
export function shiftWeek(weekStart: string, n: number): string {
  return toISODate(addDays(parseISODate(weekStart), 7 * n));
}
