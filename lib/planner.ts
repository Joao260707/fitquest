import { addDays, parseISODate } from './dates';
import { isStrength, MODALITIES, type DayIndex, type Modality, type Session, type WeekPlan, type Workout } from './types';

export function emptyDays(): Record<DayIndex, string[]> {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

export const ALL_DAYS: DayIndex[] = [0, 1, 2, 3, 4, 5, 6];

/** Duração aproximada de um treino em minutos. */
export function workoutMinutes(w: Workout): number {
  if (isStrength(w)) return Math.round(w.blocks.reduce((a, b) => a + b.sets * (b.restSec + 45), 0) / 60);
  return w.durationMin;
}

/**
 * Gera uma semana equilibrada:
 * - escolhe modalidades em rodízio, começando pela menos treinada nas últimas 4 semanas (o "atributo mais fraco");
 * - alterna força e cardio para não repetir grupos musculares em dias seguidos;
 * - espalha os treinos pela semana deixando dias de descanso;
 * - coloca o treino mais longo no sábado.
 */
export function generateWeek(params: {
  weekStart: string;
  goalSessions: number;
  workouts: Workout[];
  sessions: Session[];
  /** Primeiro dia que pode receber treinos (na semana atual, hoje). Dias antes dele são mantidos. */
  startDay?: DayIndex;
  /** Plano atual, para manter os dias que já passaram. */
  current?: WeekPlan;
}): WeekPlan {
  const { weekStart, workouts, sessions } = params;
  const startDay = params.startDay ?? 0;
  const goal = Math.max(1, Math.min(14, params.goalSessions));
  const days = emptyDays();
  let kept = 0;
  for (const d of ALL_DAYS) {
    if (d < startDay && params.current) {
      days[d] = [...params.current.days[d]];
      kept += days[d].length;
    }
  }
  const toPick = goal - kept;
  if (workouts.length === 0 || toPick <= 0) return { weekStart, days, goalSessions: goal };

  // Quantas vezes cada modalidade foi treinada recentemente.
  const since = addDays(parseISODate(weekStart), -28).toISOString();
  const recent: Record<Modality, number> = Object.fromEntries(MODALITIES.map((m) => [m, 0])) as Record<Modality, number>;
  for (const s of sessions) if (s.date >= since) recent[s.modality]++;

  const byModality = new Map<Modality, Workout[]>();
  for (const w of workouts) {
    if (!byModality.has(w.modality)) byModality.set(w.modality, []);
    byModality.get(w.modality)!.push(w);
  }
  const order = [...byModality.keys()].sort((a, b) => recent[a] - recent[b]);

  // Rodízio de modalidades, e dentro de cada uma, rodízio de treinos.
  const cursor = new Map<Modality, number>();
  const picked: Workout[] = [];
  for (let i = 0; picked.length < toPick; i++) {
    const m = order[i % order.length];
    const list = byModality.get(m)!;
    const c = cursor.get(m) ?? 0;
    picked.push(list[c % list.length]);
    cursor.set(m, c + 1);
  }

  // Intercala força e cardio.
  const strength = picked.filter(isStrength);
  const cardio = picked.filter((w) => !isStrength(w));
  const sequence: Workout[] = [];
  while (strength.length || cardio.length) {
    if (strength.length) sequence.push(strength.shift()!);
    if (cardio.length) sequence.push(cardio.shift()!);
  }

  // Espalha pelos dias disponíveis (domingo é descanso, a menos que seja o único dia que sobrou);
  // se houver mais treinos que dias, dobra.
  const available = ALL_DAYS.filter((d) => d >= startDay && (d < 6 || startDay === 6));
  const n = Math.min(toPick, available.length);
  const slots: DayIndex[] = Array.from({ length: n }, (_, i) => available[Math.floor((i * available.length) / n)]);
  sequence.forEach((w, i) => days[slots[i % slots.length]].push(w.id));

  // Treino mais longo vai para o sábado (se sábado ainda estiver disponível).
  const longest = [...sequence].sort((a, b) => workoutMinutes(b) - workoutMinutes(a))[0];
  if (!available.includes(5)) return { weekStart, days, goalSessions: goal };
  if (days[5].length > 0 && !days[5].includes(longest.id)) {
    const from = available.find((d) => days[d].includes(longest.id))!;
    const idx = days[from].indexOf(longest.id);
    const swap = days[5][0];
    days[from][idx] = swap;
    days[5][0] = longest.id;
  } else if (days[5].length === 0) {
    const from = available.find((d) => days[d].includes(longest.id))!;
    days[from] = days[from].filter((id) => id !== longest.id);
    days[5].push(longest.id);
  }

  return { weekStart, days, goalSessions: goal };
}
