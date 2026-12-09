import { addDays, parseISODate, startOfWeek, toISODate, weekStartISO } from './dates';
import { estimate1RM } from './history';
import { tonnage } from './metrics';
import type { Exercise, Modality, Session } from './types';
import { MODALITIES } from './types';

export interface Point {
  /** Data (YYYY-MM-DD) do ponto. */
  date: string;
  value: number;
}

const day = (s: Session) => toISODate(new Date(s.date));
const byDate = (a: Session, b: Session) => a.date.localeCompare(b.date);
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

// ---------- Semanas ----------

export interface WeekBar {
  week: string;
  minutes: number;
  sessions: number;
  tonnage: number;
  byModality: Record<Modality, number>;
}

/** Minutos, treinos e tonelagem das últimas N semanas (da mais antiga à atual). */
export function weeklyTotals(sessions: Session[], today = new Date(), n = 12): WeekBar[] {
  const current = startOfWeek(today);
  const weeks: WeekBar[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const week = toISODate(addDays(current, -7 * i));
    const byModality = Object.fromEntries(MODALITIES.map((m) => [m, 0])) as Record<Modality, number>;
    weeks.push({ week, minutes: 0, sessions: 0, tonnage: 0, byModality });
  }
  const index = new Map(weeks.map((w, i) => [w.week, i]));
  for (const s of sessions) {
    const i = index.get(weekStartISO(new Date(s.date)));
    if (i === undefined) continue;
    const w = weeks[i];
    w.minutes += s.durationMin;
    w.sessions += 1;
    w.tonnage += tonnage(s);
    w.byModality[s.modality] += s.durationMin;
  }
  return weeks;
}

// ---------- Mapa de calor ----------

export interface HeatDay {
  date: string;
  minutes: number;
  count: number;
  /** 0 = nada, 1..4 = intensidade por minutos. */
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

export function heatLevel(minutes: number): HeatDay['level'] {
  if (minutes <= 0) return 0;
  if (minutes <= 30) return 1;
  if (minutes <= 60) return 2;
  if (minutes <= 90) return 3;
  return 4;
}

/** Colunas de semanas (segunda a domingo) cobrindo o último ano até hoje. */
export function heatmap(sessions: Session[], today = new Date(), weeks = 53): HeatDay[][] {
  const totals = new Map<string, { minutes: number; count: number }>();
  for (const s of sessions) {
    const t = totals.get(day(s)) ?? { minutes: 0, count: 0 };
    t.minutes += s.durationMin;
    t.count += 1;
    totals.set(day(s), t);
  }
  const todayISO = toISODate(today);
  const first = addDays(startOfWeek(today), -7 * (weeks - 1));
  const cols: HeatDay[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = toISODate(addDays(first, w * 7 + d));
      const t = totals.get(date) ?? { minutes: 0, count: 0 };
      col.push({ date, ...t, level: heatLevel(t.minutes), future: date > todayISO });
    }
    cols.push(col);
  }
  return cols;
}

/** Dias treinados e minutos no último ano (para o título do mapa). */
export function yearSummary(cols: HeatDay[][]) {
  const days = cols.flat().filter((d) => d.count > 0);
  return { days: days.length, minutes: days.reduce((a, d) => a + d.minutes, 0) };
}

// ---------- Séries para gráficos ----------

export type ExerciseMetric = 'carga' | '1rm' | 'reps' | 'tempo';

/** Exercícios com pelo menos 2 sessões registradas, com a métrica principal de cada um. */
export function chartableExercises(sessions: Session[], exercises: Exercise[]): { exercise: Exercise; metric: ExerciseMetric; count: number }[] {
  const out: { exercise: Exercise; metric: ExerciseMetric; count: number }[] = [];
  for (const exercise of exercises) {
    const done = sessions.filter((s) => s.sets?.some((x) => x.exerciseId === exercise.id));
    if (done.length < 2) continue;
    const sets = done.flatMap((s) => s.sets!.filter((x) => x.exerciseId === exercise.id));
    const metric: ExerciseMetric = sets.some((x) => (x.weightKg ?? 0) > 0) ? 'carga' : sets.some((x) => (x.durationSec ?? 0) > 0) ? 'tempo' : 'reps';
    out.push({ exercise, metric, count: done.length });
  }
  return out.sort((a, b) => b.count - a.count);
}

/** Melhor valor do exercício em cada sessão (carga máxima, 1RM estimado, mais reps ou mais segundos). */
export function exerciseSeries(sessions: Session[], exerciseId: string, metric: ExerciseMetric): Point[] {
  const points: Point[] = [];
  for (const s of [...sessions].sort(byDate)) {
    const sets = (s.sets ?? []).filter((x) => x.exerciseId === exerciseId);
    if (sets.length === 0) continue;
    let value = 0;
    for (const x of sets) {
      if (metric === 'carga') value = Math.max(value, x.weightKg ?? 0);
      if (metric === '1rm') value = Math.max(value, estimate1RM(x.weightKg ?? 0, x.reps ?? 0));
      if (metric === 'reps') value = Math.max(value, x.reps ?? 0);
      if (metric === 'tempo') value = Math.max(value, x.durationSec ?? 0);
    }
    if (value > 0) points.push({ date: day(s), value: round(value) });
  }
  return points;
}

export type CardioMetric = 'ritmo' | 'velocidade' | 'ritmo100' | 'distancia';

export const CARDIO_METRIC: Record<CardioMetric, { label: string; unit: string; lowerIsBetter: boolean }> = {
  ritmo: { label: 'Ritmo da corrida', unit: 'min/km', lowerIsBetter: true },
  velocidade: { label: 'Velocidade média do pedal', unit: 'km/h', lowerIsBetter: false },
  ritmo100: { label: 'Ritmo da natação', unit: 'min/100 m', lowerIsBetter: true },
  distancia: { label: 'Distância', unit: 'km', lowerIsBetter: false },
};

/** Ritmo (min/km), velocidade (km/h), ritmo de natação (min/100 m) ou distância de cada sessão. */
export function cardioSeries(sessions: Session[], modality: Modality, metric: CardioMetric): Point[] {
  const points: Point[] = [];
  for (const s of [...sessions].sort(byDate)) {
    if (s.modality !== modality || s.durationMin <= 0) continue;
    const km = s.distanceKm ?? 0;
    const m = s.distanceM ?? 0;
    let value = 0;
    if (metric === 'ritmo' && km >= 1) value = s.durationMin / km;
    if (metric === 'velocidade' && km >= 1) value = km / (s.durationMin / 60);
    if (metric === 'ritmo100' && m >= 100) value = s.durationMin / (m / 100);
    if (metric === 'distancia') value = modality === 'natacao' ? m / 1000 : km;
    if (value > 0) points.push({ date: day(s), value: round(value, 2) });
  }
  return points;
}

/** Ritmo em minutos decimais → "5:30". */
export function formatMinSec(minutes: number): string {
  let m = Math.floor(minutes);
  let s = Math.round((minutes - m) * 60);
  if (s === 60) {
    m += 1;
    s = 0;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---------- Mural de recordes ----------

export interface PR {
  id: string;
  modality: Modality;
  label: string;
  value: string;
  date: string;
}

const fmt = (n: number) => String(round(n)).replace('.', ',');

/** Melhores marcas de cada exercício e de cada modalidade de cardio. */
export function personalRecords(sessions: Session[], exercises: Exercise[]): PR[] {
  const prs: PR[] = [];
  const sorted = [...sessions].sort(byDate);

  for (const ex of exercises) {
    let kg = { v: 0, d: '' };
    let rm = { v: 0, d: '' };
    let reps = { v: 0, d: '' };
    let sec = { v: 0, d: '' };
    for (const s of sorted)
      for (const x of s.sets ?? []) {
        if (x.exerciseId !== ex.id) continue;
        const w = x.weightKg ?? 0;
        if (w > kg.v) kg = { v: w, d: day(s) };
        const e = w > 0 ? estimate1RM(w, x.reps ?? 0) : 0;
        if (e > rm.v) rm = { v: e, d: day(s) };
        if ((x.reps ?? 0) > reps.v) reps = { v: x.reps ?? 0, d: day(s) };
        if ((x.durationSec ?? 0) > sec.v) sec = { v: x.durationSec ?? 0, d: day(s) };
      }
    if (kg.v > 0) prs.push({ id: `${ex.id}-kg`, modality: ex.modality, label: ex.name, value: `${fmt(kg.v)} kg · 1RM ≈ ${fmt(rm.v)} kg`, date: kg.d });
    else if (sec.v > 0) prs.push({ id: `${ex.id}-s`, modality: ex.modality, label: ex.name, value: `${sec.v} s`, date: sec.d });
    else if (reps.v > 0) prs.push({ id: `${ex.id}-r`, modality: ex.modality, label: ex.name, value: `${reps.v} reps`, date: reps.d });
  }

  const best = (list: Session[], score: (s: Session) => number) => {
    let top: Session | null = null;
    let v = 0;
    for (const s of list) {
      const sc = score(s);
      if (sc > v) {
        v = sc;
        top = s;
      }
    }
    return top ? { s: top, v } : null;
  };
  const of = (m: Modality) => sorted.filter((s) => s.modality === m);
  const push = (modality: Modality, id: string, label: string, r: { s: Session; v: number } | null, value: (v: number) => string) => {
    if (r) prs.push({ id, modality, label, value: value(r.v), date: day(r.s) });
  };

  push('corrida', 'run-dist', 'Maior corrida', best(of('corrida'), (s) => s.distanceKm ?? 0), (v) => `${fmt(v)} km`);
  push('corrida', 'run-pace', 'Melhor ritmo (5 km ou mais)', best(of('corrida').filter((s) => (s.distanceKm ?? 0) >= 5), (s) => (s.distanceKm ?? 0) / s.durationMin), (v) => `${formatMinSec(1 / v)} /km`);
  push('ciclismo', 'bike-dist', 'Maior pedal', best(of('ciclismo'), (s) => s.distanceKm ?? 0), (v) => `${fmt(v)} km`);
  push('ciclismo', 'bike-speed', 'Maior velocidade média (10 km ou mais)', best(of('ciclismo').filter((s) => (s.distanceKm ?? 0) >= 10), (s) => (s.distanceKm ?? 0) / (s.durationMin / 60)), (v) => `${fmt(v)} km/h`);
  push('ciclismo', 'bike-climb', 'Maior subida num pedal', best(of('ciclismo'), (s) => s.elevationM ?? 0), (v) => `${Math.round(v)} m`);
  push('natacao', 'swim-dist', 'Maior nado', best(of('natacao'), (s) => s.distanceM ?? 0), (v) => `${Math.round(v)} m`);
  push('natacao', 'swim-pace', 'Melhor ritmo (400 m ou mais)', best(of('natacao').filter((s) => (s.distanceM ?? 0) >= 400), (s) => (s.distanceM ?? 0) / 100 / s.durationMin), (v) => `${formatMinSec(1 / v)} /100 m`);
  return prs;
}

/** "07/12" a partir de "2026-12-07". */
export function shortDay(iso: string): string {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
