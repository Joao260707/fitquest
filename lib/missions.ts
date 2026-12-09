// Missões diárias e semanais.
import { toISODate, weekStartISO } from './dates';
import { hash, inWeek, km, minutes, modalities, onDay, recordSessions, repsOf, setCount, swimM } from './metrics';
import type { Modality, Session } from './types';

export interface MissionDef {
  key: string;
  title: string;
  emoji: string;
  target: number;
  unit: string;
  xp: number;
  coins: number;
  /** Só aparece se a modalidade estiver no plano do dia. */
  forModality?: Modality;
  /** Missão que você mesmo marca como feita (não dá para medir). */
  manual?: boolean;
  progress: (list: Session[]) => number;
}

export interface Mission extends Omit<MissionDef, 'progress'> {
  id: string;
  kind: 'diaria' | 'semanal';
  value: number;
  done: boolean;
  claimed: boolean;
}

const DAILY: MissionDef[] = [
  { key: 'treinar', title: 'Treine hoje', emoji: '💪', target: 1, unit: 'treino', xp: 30, coins: 10, progress: (l) => l.length },
  { key: 'minutos', title: 'Treine 40 minutos', emoji: '⏱️', target: 40, unit: 'min', xp: 40, coins: 15, progress: minutes },
  { key: 'series', title: 'Complete 12 séries', emoji: '✅', target: 12, unit: 'séries', xp: 40, coins: 15, forModality: 'musculacao', progress: setCount },
  { key: 'series-cali', title: 'Complete 12 séries de calistenia', emoji: '🤸', target: 12, unit: 'séries', xp: 40, coins: 15, forModality: 'calistenia', progress: (l) => setCount(l.filter((s) => s.modality === 'calistenia')) },
  { key: 'flexoes', title: 'Faça 50 flexões', emoji: '🫸', target: 50, unit: 'reps', xp: 50, coins: 20, forModality: 'calistenia', progress: (l) => repsOf(l, ['flexao']) },
  { key: 'barras', title: 'Faça 25 barras', emoji: '🧗', target: 25, unit: 'reps', xp: 50, coins: 20, forModality: 'calistenia', progress: (l) => repsOf(l, ['barra', 'muscle-up']) },
  { key: 'correr', title: 'Corra 5 km', emoji: '🏃', target: 5, unit: 'km', xp: 50, coins: 20, forModality: 'corrida', progress: (l) => km(l, 'corrida') },
  { key: 'pedalar', title: 'Pedale 20 km', emoji: '🚴', target: 20, unit: 'km', xp: 50, coins: 20, forModality: 'ciclismo', progress: (l) => km(l, 'ciclismo') },
  { key: 'nadar', title: 'Nade 1000 m', emoji: '🏊', target: 1000, unit: 'm', xp: 50, coins: 20, forModality: 'natacao', progress: swimM },
  { key: 'alongar', title: 'Alongue 10 minutos', emoji: '🧘', target: 1, unit: '', xp: 20, coins: 10, manual: true, progress: () => 0 },
  { key: 'agua', title: 'Beba 2 litros de água', emoji: '💧', target: 1, unit: '', xp: 15, coins: 5, manual: true, progress: () => 0 },
];

const WEEKLY: MissionDef[] = [
  { key: 'modalidades', title: 'Treine 3 modalidades diferentes', emoji: '🌈', target: 3, unit: 'modalidades', xp: 150, coins: 60, progress: (l) => modalities(l).size },
  { key: 'horas', title: 'Treine 4 horas na semana', emoji: '⌛', target: 240, unit: 'min', xp: 150, coins: 60, progress: minutes },
  { key: 'correr-15', title: 'Corra 15 km na semana', emoji: '🏃', target: 15, unit: 'km', xp: 150, coins: 60, progress: (l) => km(l, 'corrida') },
  { key: 'series-60', title: 'Complete 60 séries', emoji: '🏋️', target: 60, unit: 'séries', xp: 150, coins: 60, progress: setCount },
  { key: 'recorde', title: 'Bata 1 recorde pessoal', emoji: '🏅', target: 1, unit: 'recorde', xp: 120, coins: 50, progress: recordSessions },
  { key: 'pedalar-60', title: 'Pedale 60 km na semana', emoji: '🚴', target: 60, unit: 'km', xp: 150, coins: 60, progress: (l) => km(l, 'ciclismo') },
  { key: 'nadar-3k', title: 'Nade 3 km na semana', emoji: '🏊', target: 3000, unit: 'm', xp: 150, coins: 60, progress: swimM },
];

/** Escolhe `n` itens do pool de forma estável para a mesma chave. */
function pick<T extends { key: string }>(pool: T[], n: number, seed: string): T[] {
  return [...pool].sort((a, b) => hash(seed + a.key) - hash(seed + b.key)).slice(0, n);
}

function build(def: MissionDef, id: string, kind: Mission['kind'], list: Session[], claimed: string[], manualDone: string[]): Mission {
  const { progress, ...rest } = def;
  const value = def.manual ? (manualDone.includes(id) ? 1 : 0) : progress(list);
  return { ...rest, id, kind, value, done: value >= def.target, claimed: claimed.includes(id) };
}

/**
 * 3 missões do dia: "Treine hoje", uma da modalidade planejada (se houver) e uma extra.
 * Em dia de descanso, as extras são de autocuidado (alongar, água).
 */
export function dailyMissions(params: { date: Date; sessions: Session[]; planned: Modality[]; claimed: string[]; manualDone: string[] }): Mission[] {
  const day = toISODate(params.date);
  const list = onDay(params.sessions, day);
  const base = DAILY[0];
  const specific = DAILY.filter((d) => d.forModality && params.planned.includes(d.forModality));
  const generic = DAILY.filter((d) => !d.forModality && d !== base);
  const chosen: MissionDef[] = [base];
  if (params.planned.length === 0) chosen.push(...generic.filter((d) => d.manual));
  else {
    chosen.push(...pick(specific.length ? specific : generic.filter((d) => !d.manual), 1, day));
    chosen.push(...pick(generic.filter((d) => !chosen.includes(d)), 1, day + 'x'));
  }
  return chosen.slice(0, 3).map((d) => build(d, `d-${day}-${d.key}`, 'diaria', list, params.claimed, params.manualDone));
}

/** 3 missões da semana, sorteadas de forma estável (iguais a semana toda). */
export function weeklyMissions(params: { date: Date; sessions: Session[]; claimed: string[] }): Mission[] {
  const week = weekStartISO(params.date);
  const list = inWeek(params.sessions, week);
  return pick(WEEKLY, 3, week).map((d) => build(d, `w-${week}-${d.key}`, 'semanal', list, params.claimed, []));
}
