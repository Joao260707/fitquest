// Métricas sobre o histórico, usadas por missões, chefões, medalhas e habilidades.
import { toISODate, weekStartISO } from './dates';
import type { Modality, Session } from './types';

export const onDay = (sessions: Session[], dayISO: string) => sessions.filter((s) => toISODate(new Date(s.date)) === dayISO);
export const inWeek = (sessions: Session[], weekISO: string) => sessions.filter((s) => weekStartISO(new Date(s.date)) === weekISO);
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const inMonth = (sessions: Session[], month: string) => sessions.filter((s) => monthKey(new Date(s.date)) === month);

export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const minutes = (list: Session[]) => sum(list.map((s) => s.durationMin));
export const km = (list: Session[], m: Modality) => sum(list.filter((s) => s.modality === m).map((s) => s.distanceKm ?? 0));
export const swimM = (list: Session[]) => sum(list.filter((s) => s.modality === 'natacao').map((s) => s.distanceM ?? 0));
export const setCount = (list: Session[]) => sum(list.map((s) => s.sets?.length ?? 0));
export const tonnage = (s: Session) => sum((s.sets ?? []).map((x) => (x.weightKg ?? 0) * (x.reps ?? 0)));
export const modalities = (list: Session[]) => new Set(list.map((s) => s.modality));

/** Repetições somadas de exercícios cujo id começa com algum dos prefixos. */
export const repsOf = (list: Session[], prefixes: string[]) =>
  sum(list.flatMap((s) => s.sets ?? []).filter((x) => prefixes.some((p) => x.exerciseId.startsWith(p))).map((x) => x.reps ?? 0));

/** Melhor série de um exercício: mais repetições ou mais segundos. */
export function bestSet(sessions: Session[], exerciseId: string): { reps: number; sec: number; kg: number } {
  let reps = 0;
  let sec = 0;
  let kg = 0;
  for (const s of sessions)
    for (const x of s.sets ?? [])
      if (x.exerciseId === exerciseId) {
        reps = Math.max(reps, x.reps ?? 0);
        sec = Math.max(sec, x.durationSec ?? 0);
        kg = Math.max(kg, x.weightKg ?? 0);
      }
  return { reps, sec, kg };
}

/** Quantas sessões tiveram bônus de recorde. */
export const recordSessions = (list: Session[]) => list.filter((s) => s.bonuses?.some((b) => b.label.includes('recorde'))).length;

/** Hash simples e estável de um texto (para sortear missões do dia sempre iguais). */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
