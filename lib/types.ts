// Modelo de dados central do FitQuest.

export type Modality = 'musculacao' | 'calistenia' | 'corrida' | 'ciclismo' | 'natacao';

export const MODALITIES: Modality[] = ['musculacao', 'calistenia', 'corrida', 'ciclismo', 'natacao'];

/** Modalidades baseadas em séries e repetições. */
export type StrengthModality = 'musculacao' | 'calistenia';

export interface Exercise {
  id: string;
  name: string;
  modality: StrengthModality;
  muscles: string[];
  description: string;
  /** Exercício conta por tempo (isometria) em vez de repetições. */
  timed?: boolean;
  /** Agrupa progressões de calistenia (ex.: "flexao"), ordenadas por progressionLevel. */
  progressionGroup?: string;
  progressionLevel?: number;
  custom?: boolean;
}

export interface StrengthBlock {
  exerciseId: string;
  sets: number;
  reps?: number;
  durationSec?: number;
  weightKg?: number;
  restSec: number;
}

interface WorkoutBase {
  id: string;
  name: string;
}

export interface StrengthWorkout extends WorkoutBase {
  modality: StrengthModality;
  blocks: StrengthBlock[];
}

export type RunType = 'leve' | 'intervalado' | 'longao';
export interface RunWorkout extends WorkoutBase {
  modality: 'corrida';
  distanceKm: number;
  durationMin: number;
  runType: RunType;
}

export interface BikeWorkout extends WorkoutBase {
  modality: 'ciclismo';
  distanceKm: number;
  durationMin: number;
  elevationM: number;
}

export type SwimStroke = 'crawl' | 'costas' | 'peito' | 'borboleta' | 'medley';
export interface SwimWorkout extends WorkoutBase {
  modality: 'natacao';
  distanceM: number;
  durationMin: number;
  stroke: SwimStroke;
}

export type Workout = StrengthWorkout | RunWorkout | BikeWorkout | SwimWorkout;

/** 0 = segunda ... 6 = domingo */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WeekPlan {
  /** Segunda-feira da semana, formato YYYY-MM-DD. */
  weekStart: string;
  days: Record<DayIndex, string[]>; // ids de Workout
  /** Meta de sessões na semana (usada pela sequência). */
  goalSessions: number;
}

export interface LoggedSet {
  exerciseId: string;
  reps?: number;
  durationSec?: number;
  weightKg?: number;
}

export interface Session {
  id: string;
  /** ISO datetime de quando terminou. */
  date: string;
  modality: Modality;
  workoutId?: string;
  durationMin: number;
  sets?: LoggedSet[];
  distanceKm?: number; // corrida, ciclismo
  distanceM?: number; // natação
  elevationM?: number;
  /** XP total, já com bônus. */
  xp: number;
  /** Bônus que entraram no XP (recordes, sequência). */
  bonuses?: { label: string; xp: number }[];
  /** Nome livre (ex.: "Só 10 minutos"), para sessões sem treino planejado. */
  title?: string;
}

export interface Notice {
  id: string;
  emoji: string;
  title: string;
  text: string;
}

export interface Profile {
  name: string;
  coins: number;
  shields: number;
  /** Semanas que não bateram a meta, mas foram salvas por um escudo. */
  protectedWeeks?: string[];
  /** Semanas que já deram baú (para não dar duas vezes). */
  chestWeeks?: string[];
  /** Baús ganhos e ainda não abertos (semana de cada um). */
  pendingChests?: string[];
  /** Última semana já fechada (escudo usado ou sequência perdida). */
  lastSettledWeek?: string;
  /** Avisos para mostrar na tela inicial. */
  notices?: Notice[];
  /** XP ganho fora dos treinos (missões, medalhas, chefões, habilidades). */
  extraXp?: number;
  claimedMissions?: string[];
  /** Missões manuais marcadas como feitas (ex.: alongar). */
  manualMissions?: string[];
  /** Meses (YYYY-MM) cujo chefão foi derrotado e a recompensa coletada. */
  bossesClaimed?: string[];
  /** Medalhas já desbloqueadas (e recompensadas). */
  achievements?: string[];
  /** Habilidades da árvore já desbloqueadas (e recompensadas). */
  skills?: string[];
  selectedTitle?: string;
  /** Medalhas e habilidades do histórico antigo já foram registradas sem recompensa. */
  progressInitialized?: boolean;
  /** Contratos da semana (aposta de moedas). */
  contracts?: Contract[];
  /** Personalidade do treinador (mensagens e notificações). */
  coach?: CoachId;
  reminders?: { enabled: boolean; hour: number };
  /** Cidade para a previsão do tempo. */
  city?: City;
  /** Itens da loja já comprados e os que estão em uso. */
  owned?: string[];
  avatar?: { face?: string; frame?: string; bg?: string };
}

export type CoachId = 'sargento' | 'parceiro' | 'zen';

export interface Contract {
  /** Segunda-feira da semana. */
  week: string;
  sessions: number;
  stake: number;
  status: 'ativo' | 'cumprido' | 'quebrado';
}

export interface City {
  name: string;
  region?: string;
  lat: number;
  lon: number;
}

/** Como a pessoa acordou: sono, energia e dor muscular. */
export interface RecoveryEntry {
  /** YYYY-MM-DD */
  date: string;
  sleepH: number;
  /** 1 (sem energia) a 5 (a mil). */
  energy: number;
  /** 1 (sem dor) a 5 (muita dor). */
  soreness: number;
}

export function isStrength(w: Workout): w is StrengthWorkout {
  return w.modality === 'musculacao' || w.modality === 'calistenia';
}

// ---------- Treino em andamento ----------

export interface ActiveSet {
  reps?: number;
  durationSec?: number;
  weightKg?: number;
  done: boolean;
}

export interface ActiveBlock {
  exerciseId: string;
  restSec: number;
  sets: ActiveSet[];
}

/** Treino em andamento. Tempos são timestamps (ms) para sobreviver ao app fechado. */
export interface ActiveWorkout {
  workoutId: string;
  modality: Modality;
  startedAt: number;
  /** Tempo total já pausado (ms). */
  pausedMs: number;
  /** Quando foi pausado, se estiver pausado agora. */
  pausedAt?: number;
  blocks?: ActiveBlock[]; // musculação, calistenia
  distanceKm?: number; // corrida, ciclismo
  distanceM?: number; // natação
  elevationM?: number;
  rest?: { endsAt: number; totalSec: number; label: string };
}

export function activeElapsedMs(a: ActiveWorkout, now = Date.now()): number {
  return Math.max(0, (a.pausedAt ?? now) - a.startedAt - a.pausedMs);
}

/** Registro de medidas corporais (e foto opcional) num dia. */
export interface BodyEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  weightKg?: number;
  bodyFatPct?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  /** Foto reduzida, guardada como data URI (JPEG). */
  photo?: string;
}
