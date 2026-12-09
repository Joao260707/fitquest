import type { DayIndex } from './types';

export const DAY_LABELS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const DAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Data local no formato YYYY-MM-DD. */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Índice do dia na semana começando na segunda (0) até domingo (6). */
export function dayIndex(d: Date): DayIndex {
  return ((d.getDay() + 6) % 7) as DayIndex;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - dayIndex(r));
  return r;
}

export function weekStartISO(d: Date): string {
  return toISODate(startOfWeek(d));
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function formatShortDate(iso: string): string {
  // "YYYY-MM-DD" sozinho seria lido como UTC e mostraria o dia anterior no Brasil.
  const d = iso.length === 10 ? parseISODate(iso) : new Date(iso);
  return `${DAY_SHORT[dayIndex(d)]}, ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
