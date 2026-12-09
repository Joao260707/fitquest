import { weekStartISO } from './dates';
import { notice } from './rewards';
import type { Contract, Profile, Session } from './types';

/** Valores de aposta oferecidos. O prêmio é o dobro da aposta. */
export const STAKES = [20, 50, 100, 200];
export const CONTRACT_MULTIPLIER = 2;

export const sessionsInWeek = (sessions: Session[], week: string) => sessions.filter((s) => weekStartISO(new Date(s.date)) === week).length;

export const contractFor = (profile: Profile, week: string): Contract | undefined => profile.contracts?.find((c) => c.week === week);

/** Assina o contrato da semana atual: tira as moedas da aposta agora. Retorna null se não puder. */
export function signContract(profile: Profile, sessions: Session[], target: number, stake: number, today = new Date()): { profile: Profile; error?: undefined } | { profile?: undefined; error: string } {
  const week = weekStartISO(today);
  if (contractFor(profile, week)) return { error: 'Você já assinou o contrato desta semana.' };
  if (target < 1 || target > 14) return { error: 'Escolha de 1 a 14 treinos.' };
  if (stake <= 0 || stake > profile.coins) return { error: 'Moedas insuficientes para essa aposta.' };
  if (sessionsInWeek(sessions, week) >= target) return { error: 'Você já fez esses treinos. Aposte num número maior!' };
  const contract: Contract = { week, sessions: target, stake, status: 'ativo' };
  return { profile: { ...profile, coins: profile.coins - stake, contracts: [...(profile.contracts ?? []), contract].slice(-12) } };
}

/** Depois de um treino: se o contrato da semana foi cumprido, paga o prêmio. */
export function checkContract(profile: Profile, sessions: Session[], today = new Date()): { profile: Profile; won: Contract } | null {
  const week = weekStartISO(today);
  const c = contractFor(profile, week);
  if (!c || c.status !== 'ativo' || sessionsInWeek(sessions, week) < c.sessions) return null;
  const won: Contract = { ...c, status: 'cumprido' };
  return {
    profile: { ...profile, coins: profile.coins + c.stake * CONTRACT_MULTIPLIER, contracts: profile.contracts!.map((x) => (x.week === week ? won : x)) },
    won,
  };
}

/** Fecha contratos de semanas que já acabaram sem cumprir: a aposta é perdida. */
export function settleContracts(profile: Profile, sessions: Session[], today = new Date()): Profile | null {
  const current = weekStartISO(today);
  const open = (profile.contracts ?? []).filter((c) => c.status === 'ativo' && c.week < current);
  if (open.length === 0) return null;
  const notices = [...(profile.notices ?? [])];
  let coins = profile.coins;
  const contracts = profile.contracts!.map((c) => {
    if (c.status !== 'ativo' || c.week >= current) return c;
    const done = sessionsInWeek(sessions, c.week);
    // Treinos registrados depois (atividade manual com data antiga) ainda valem.
    if (done >= c.sessions) {
      coins += c.stake * CONTRACT_MULTIPLIER;
      notices.push(notice('📜', 'Contrato cumprido!', `Você fez ${done} de ${c.sessions} treinos e ganhou ${c.stake * CONTRACT_MULTIPLIER} moedas.`));
      return { ...c, status: 'cumprido' as const };
    }
    notices.push(notice('📜', 'Contrato quebrado', `Foram ${done} de ${c.sessions} treinos. As ${c.stake} moedas apostadas ficaram pelo caminho. Nova semana, nova chance!`));
    return { ...c, status: 'quebrado' as const };
  });
  return { ...profile, coins, contracts, notices: notices.slice(-5) };
}
