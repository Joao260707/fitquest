import { addDays, startOfWeek, weekStartISO } from './dates';
import { MODALITIES, type Modality, type Session } from './types';

// ---------- XP ----------

/**
 * XP de uma sessão. Versão inicial (Etapa 1): recompensa tempo + esforço.
 * Será refinada na Etapa 4 (bônus de recorde, missões, sequência).
 */
export function xpForSession(s: Omit<Session, 'id' | 'xp'>): number {
  let xp = 20 + s.durationMin * 1.5;
  switch (s.modality) {
    case 'musculacao':
    case 'calistenia':
      xp += (s.sets?.length ?? 0) * 5;
      break;
    case 'corrida':
      xp += (s.distanceKm ?? 0) * 4;
      break;
    case 'ciclismo':
      xp += (s.distanceKm ?? 0) * 1.2 + (s.elevationM ?? 0) / 25;
      break;
    case 'natacao':
      xp += ((s.distanceM ?? 0) / 100) * 3;
      break;
  }
  return Math.round(xp);
}

// ---------- Níveis ----------

/** XP acumulado necessário para chegar ao nível `level` (nível 1 = 0 XP). */
export function xpForLevel(level: number, scale = 1): number {
  return Math.round(100 * scale * Math.pow(level - 1, 2));
}

export interface LevelInfo {
  level: number;
  /** XP dentro do nível atual. */
  current: number;
  /** XP total do nível atual até o próximo. */
  needed: number;
  progress: number; // 0..1
}

export function levelInfo(totalXp: number, scale = 1): LevelInfo {
  let level = 1;
  while (xpForLevel(level + 1, scale) <= totalXp) level++;
  const base = xpForLevel(level, scale);
  const next = xpForLevel(level + 1, scale);
  const current = totalXp - base;
  const needed = next - base;
  return { level, current, needed, progress: needed > 0 ? current / needed : 0 };
}

/** Atributos sobem mais rápido que o nível geral. */
export const ATTRIBUTE_SCALE = 0.5;

export function totalXp(sessions: Session[]): number {
  return sessions.reduce((acc, s) => acc + s.xp, 0);
}

/** XP total do jogador: treinos + extras (missões, medalhas, chefões). */
export function playerXp(sessions: Session[], profile: { extraXp?: number }): number {
  return totalXp(sessions) + (profile.extraXp ?? 0);
}

export function xpByModality(sessions: Session[]): Record<Modality, number> {
  const r = Object.fromEntries(MODALITIES.map((m) => [m, 0])) as Record<Modality, number>;
  for (const s of sessions) r[s.modality] += s.xp;
  return r;
}

// ---------- Títulos ----------

const TITLES: { minLevel: number; title: string }[] = [
  { minLevel: 1, title: 'Recruta' },
  { minLevel: 3, title: 'Aventureiro' },
  { minLevel: 6, title: 'Guerreiro' },
  { minLevel: 10, title: 'Veterano' },
  { minLevel: 15, title: 'Campeão' },
  { minLevel: 22, title: 'Lenda' },
];

export function titleForLevel(level: number): string {
  let t = TITLES[0].title;
  for (const x of TITLES) if (level >= x.minLevel) t = x.title;
  return t;
}

/** Avatar evolui por faixa de nível (versão emoji até a Etapa 7). */
export function avatarForLevel(level: number): string {
  if (level >= 22) return '🐉';
  if (level >= 15) return '🦸';
  if (level >= 10) return '🥷';
  if (level >= 6) return '⚔️';
  if (level >= 3) return '🛡️';
  return '🐣';
}

// ---------- Sequência semanal ----------

export interface StreakInfo {
  /** Semanas seguidas com a meta cumprida (inclui a atual se já cumprida). */
  weeks: number;
  currentWeekDone: number;
  currentWeekGoal: number;
  currentWeekComplete: boolean;
}

export function computeStreak(
  sessions: Session[],
  goalForWeek: (weekStart: string) => number,
  today = new Date(),
  /** Semanas salvas por escudo contam como cumpridas. */
  protectedWeeks: string[] = [],
): StreakInfo {
  const saved = new Set(protectedWeeks);
  const perWeek = new Map<string, number>();
  for (const s of sessions) {
    const k = weekStartISO(new Date(s.date));
    perWeek.set(k, (perWeek.get(k) ?? 0) + 1);
  }

  const thisWeek = startOfWeek(today);
  const thisKey = weekStartISO(thisWeek);
  const currentWeekDone = perWeek.get(thisKey) ?? 0;
  const currentWeekGoal = goalForWeek(thisKey);
  const currentWeekComplete = currentWeekDone >= currentWeekGoal;

  // A semana atual ainda não terminou: não quebra a sequência.
  let weeks = currentWeekComplete ? 1 : 0;
  let cursor = addDays(thisWeek, -7);
  for (let i = 0; i < 520; i++) {
    const key = weekStartISO(cursor);
    if ((perWeek.get(key) ?? 0) >= goalForWeek(key) || saved.has(key)) {
      weeks++;
      cursor = addDays(cursor, -7);
    } else break;
  }

  return { weeks, currentWeekDone, currentWeekGoal, currentWeekComplete };
}
