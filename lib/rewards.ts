// Regras de recompensa: bônus de XP, baú semanal e escudos de sequência.
import { addDays, parseISODate, toISODate, weekStartISO } from './dates';
import { computeStreak } from './gamification';
import type { Notice, Profile, Session } from './types';

export const RECORD_BONUS_XP = 25;
export const STREAK_BONUS_PER_WEEK = 0.05;
export const STREAK_BONUS_MAX = 0.5;
export const MAX_SHIELDS = 3;
/** Ganha 1 escudo a cada N semanas seguidas cumpridas. */
export const WEEKS_PER_SHIELD = 4;

const nextWeek = (w: string) => toISODate(addDays(parseISODate(w), 7));
let noticeCounter = 0;
export const notice = (emoji: string, title: string, text: string): Notice => ({ id: `n-${Date.now().toString(36)}-${noticeCounter++}`, emoji, title, text });

/** Bônus de sequência (0 a 0,5) para quem está com `weeks` semanas seguidas. */
export function streakBonusRate(weeks: number): number {
  return Math.min(STREAK_BONUS_MAX, weeks * STREAK_BONUS_PER_WEEK);
}

export function xpBonuses(baseXp: number, recordCount: number, streakWeeks: number): { label: string; xp: number }[] {
  const out: { label: string; xp: number }[] = [];
  if (recordCount > 0) out.push({ label: recordCount === 1 ? 'Recorde pessoal' : `${recordCount} recordes pessoais`, xp: recordCount * RECORD_BONUS_XP });
  const rate = streakBonusRate(streakWeeks);
  if (rate > 0) out.push({ label: `Sequência de ${streakWeeks} ${streakWeeks === 1 ? 'semana' : 'semanas'} (+${Math.round(rate * 100)}%)`, xp: Math.round(baseXp * rate) });
  return out;
}

/** Semanas que faltam para o próximo escudo. */
export function weeksToNextShield(streakWeeks: number): number {
  return WEEKS_PER_SHIELD - (streakWeeks % WEEKS_PER_SHIELD);
}

/**
 * Fecha as semanas que já terminaram e ainda não foram processadas.
 * Semana sem a meta cumprida: usa um escudo se houver (a sequência continua) ou a sequência zera.
 * Idempotente: só olha semanas depois de `lastSettledWeek`.
 */
export function settleWeeks(params: { profile: Profile; sessions: Session[]; goalForWeek: (w: string) => number; today?: Date }): Profile | null {
  const { sessions, goalForWeek } = params;
  const today = params.today ?? new Date();
  const current = weekStartISO(today);
  const profile = params.profile;
  const lastWeek = toISODate(addDays(parseISODate(current), -7));

  if (!profile.lastSettledWeek) return { ...profile, lastSettledWeek: lastWeek };
  if (profile.lastSettledWeek >= lastWeek) return null;

  const count = new Map<string, number>();
  for (const s of sessions) {
    const k = weekStartISO(new Date(s.date));
    count.set(k, (count.get(k) ?? 0) + 1);
  }

  let shields = profile.shields;
  const protectedWeeks = [...(profile.protectedWeeks ?? [])];
  const notices = [...(profile.notices ?? [])];

  for (let w = nextWeek(profile.lastSettledWeek); w < current; w = nextWeek(w)) {
    if ((count.get(w) ?? 0) >= goalForWeek(w)) continue;
    // Sequência que vinha até a semana anterior a `w` (a própria `w` não foi cumprida).
    const before = computeStreak(sessions, goalForWeek, parseISODate(w), protectedWeeks).weeks;
    if (before === 0) continue;
    if (shields > 0) {
      shields--;
      protectedWeeks.push(w);
      notices.push(notice('🛡️', 'Escudo usado!', `Você não bateu a meta numa semana, mas o escudo salvou sua sequência de ${before} ${before === 1 ? 'semana' : 'semanas'}.`));
    } else {
      notices.push(notice('💔', 'Sequência perdida', `Sua sequência de ${before} ${before === 1 ? 'semana' : 'semanas'} acabou. Bata a meta desta semana para começar outra!`));
    }
  }

  return { ...profile, shields, protectedWeeks, notices: notices.slice(-5), lastSettledWeek: lastWeek };
}

export interface WeekCompletion {
  week: string;
  shieldEarned: boolean;
  streakWeeks: number;
}

/**
 * Verifica se a sessão nova fez a semana dela bater a meta pela primeira vez.
 * Se sim: dá um baú e, a cada 4 semanas seguidas, um escudo.
 */
export function checkWeekCompletion(params: {
  profile: Profile;
  before: Session[];
  after: Session[];
  session: Session;
  goalForWeek: (w: string) => number;
}): { profile: Profile; completion: WeekCompletion | null } {
  const { profile, before, after, session, goalForWeek } = params;
  const week = weekStartISO(new Date(session.date));
  const inWeek = (list: Session[]) => list.filter((s) => weekStartISO(new Date(s.date)) === week).length;
  const goal = goalForWeek(week);
  if (!(inWeek(before) < goal && inWeek(after) >= goal) || (profile.chestWeeks ?? []).includes(week)) return { profile, completion: null };

  const streakWeeks = computeStreak(after, goalForWeek, parseISODate(week), profile.protectedWeeks).weeks;
  const shieldEarned = streakWeeks > 0 && streakWeeks % WEEKS_PER_SHIELD === 0 && profile.shields < MAX_SHIELDS;
  const notices = [...(profile.notices ?? [])];
  if (shieldEarned) notices.push(notice('🛡️', 'Escudo conquistado!', `${streakWeeks} semanas seguidas batendo a meta. O escudo protege sua sequência numa semana difícil.`));

  return {
    profile: {
      ...profile,
      shields: profile.shields + (shieldEarned ? 1 : 0),
      chestWeeks: [...(profile.chestWeeks ?? []), week],
      pendingChests: [...(profile.pendingChests ?? []), week],
      notices: notices.slice(-5),
    },
    completion: { week, shieldEarned, streakWeeks },
  };
}

export interface ChestReward {
  coins: number;
  shield: boolean;
}

/** Conteúdo do baú: 30 a 80 moedas (+5 por semana de sequência, até +50) e 15% de chance de escudo. */
export function rollChest(streakWeeks: number, shields: number, random = Math.random): ChestReward {
  const coins = 30 + Math.floor(random() * 51) + Math.min(50, streakWeeks * 5);
  const shield = shields < MAX_SHIELDS && random() < 0.15;
  return { coins, shield };
}
