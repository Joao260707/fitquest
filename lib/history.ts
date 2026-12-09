import { formatPace } from './format';
import type { Exercise, LoggedSet, Session } from './types';

/** Séries da última sessão em que o exercício foi feito. */
export function lastPerformance(sessions: Session[], exerciseId: string): { date: string; sets: LoggedSet[] } | null {
  let best: Session | null = null;
  for (const s of sessions) {
    if (!s.sets?.some((x) => x.exerciseId === exerciseId)) continue;
    if (!best || s.date > best.date) best = s;
  }
  if (!best) return null;
  return { date: best.date, sets: best.sets!.filter((x) => x.exerciseId === exerciseId) };
}

/** "3×10 · 40 kg", "3×8, 6 · 40–45 kg", "3×45s". */
export function describeSets(sets: LoggedSet[]): string {
  if (sets.length === 0) return '';
  const timed = sets.every((s) => s.durationSec && !s.reps);
  const values = sets.map((s) => (timed ? s.durationSec ?? 0 : s.reps ?? 0));
  const same = values.every((v) => v === values[0]);
  const unit = timed ? 's' : '';
  const amount = same ? `${sets.length}×${values[0]}${unit}` : values.map((v) => `${v}${unit}`).join(', ');
  const weights = sets.map((s) => s.weightKg ?? 0).filter((w) => w > 0);
  if (weights.length === 0) return amount;
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  return `${amount} · ${min === max ? fmt(min) : `${fmt(min)}–${fmt(max)}`} kg`;
}

const fmt = (n: number) => String(n).replace('.', ',');

/** Estimativa de 1RM (Epley). */
export function estimate1RM(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export interface PersonalRecord {
  label: string;
  detail: string;
}

/**
 * Recordes pessoais que a nova sessão bate em relação às anteriores.
 * Só conta como recorde quando já existe histórico (a primeira vez não vale).
 */
export function detectRecords(previous: Session[], s: Omit<Session, 'id' | 'xp'>, exercises: Exercise[]): PersonalRecord[] {
  const records: PersonalRecord[] = [];
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;

  if (s.sets?.length) {
    const ids = [...new Set(s.sets.map((x) => x.exerciseId))];
    for (const id of ids) {
      const now = s.sets.filter((x) => x.exerciseId === id);
      const before = previous.flatMap((p) => p.sets ?? []).filter((x) => x.exerciseId === id);
      if (before.length === 0) continue;

      const maxW = (list: LoggedSet[]) => Math.max(0, ...list.map((x) => x.weightKg ?? 0));
      const maxReps = (list: LoggedSet[]) => Math.max(0, ...list.map((x) => x.reps ?? 0));
      const maxTime = (list: LoggedSet[]) => Math.max(0, ...list.map((x) => x.durationSec ?? 0));

      if (maxW(now) > 0 && maxW(now) > maxW(before)) {
        records.push({ label: name(id), detail: `${fmt(maxW(now))} kg (antes ${fmt(maxW(before))} kg)` });
      } else if (maxW(now) === 0 && maxReps(now) > maxReps(before)) {
        records.push({ label: name(id), detail: `${maxReps(now)} repetições seguidas (antes ${maxReps(before)})` });
      } else if (maxTime(now) > maxTime(before)) {
        records.push({ label: name(id), detail: `${maxTime(now)}s (antes ${maxTime(before)}s)` });
      }
    }
    return records;
  }

  const same = previous.filter((p) => p.modality === s.modality);
  if (same.length === 0) return records;

  if (s.modality === 'natacao' && s.distanceM) {
    const best = Math.max(...same.map((p) => p.distanceM ?? 0));
    if (s.distanceM > best) records.push({ label: 'Maior distância nadada', detail: `${s.distanceM} m (antes ${best} m)` });
    return records;
  }

  const km = s.distanceKm ?? 0;
  if (km <= 0) return records;
  const bestKm = Math.max(...same.map((p) => p.distanceKm ?? 0));
  if (km > bestKm) records.push({ label: s.modality === 'corrida' ? 'Maior corrida' : 'Maior pedal', detail: `${fmt(km)} km (antes ${fmt(bestKm)} km)` });

  if (s.modality === 'corrida' && km >= 3) {
    // Melhor ritmo entre corridas de distância parecida ou maior.
    const comparable = same.filter((p) => (p.distanceKm ?? 0) >= km * 0.8 && p.durationMin > 0);
    const pace = s.durationMin / km;
    const bestPace = Math.min(...comparable.map((p) => p.durationMin / (p.distanceKm ?? 1)));
    if (comparable.length && pace < bestPace) records.push({ label: 'Melhor ritmo', detail: `${formatPace(s.durationMin, km)} (antes ${formatPace(bestPace, 1)})` });
  }
  if (s.modality === 'ciclismo' && s.durationMin > 0) {
    const speed = km / (s.durationMin / 60);
    const bestSpeed = Math.max(...same.map((p) => (p.distanceKm ?? 0) / (p.durationMin / 60)));
    if (speed > bestSpeed) records.push({ label: 'Maior velocidade média', detail: `${speed.toFixed(1)} km/h (antes ${bestSpeed.toFixed(1)})` });
  }
  return records;
}
