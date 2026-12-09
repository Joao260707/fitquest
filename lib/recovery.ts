import type { RecoveryEntry } from './types';

export interface Readiness {
  score: number;
  level: 'forte' | 'moderado' | 'leve';
  emoji: string;
  title: string;
  advice: string;
}

/** Prontidão de 0 a 100: sono (até 40), energia (até 35) e pouca dor (até 25). */
export function readiness(e: Pick<RecoveryEntry, 'sleepH' | 'energy' | 'soreness'>): Readiness {
  const sleep = e.sleepH >= 8 ? 40 : e.sleepH >= 7 ? 32 : e.sleepH >= 6 ? 22 : e.sleepH >= 5 ? 12 : 5;
  const energy = ((clamp(e.energy) - 1) / 4) * 35;
  const pain = ((5 - clamp(e.soreness)) / 4) * 25;
  const score = Math.round(sleep + energy + pain);
  if (score >= 70) return { score, level: 'forte', emoji: '💪', title: 'Pronto para treinar forte', advice: 'Corpo descansado. Bom dia para buscar recorde ou fazer o treino mais pesado da semana.' };
  if (score >= 45) return { score, level: 'moderado', emoji: '🙂', title: 'Treino moderado', advice: 'Faça o treino do dia sem forçar o máximo. Capriche no aquecimento.' };
  return { score, level: 'leve', emoji: '😴', title: 'Dia leve', advice: 'Prefira mobilidade, alongamento ou um cardio bem leve. Descansar também é treinar.' };
}

const clamp = (n: number) => Math.min(5, Math.max(1, n));

export function averageSleep(entries: RecoveryEntry[], lastN = 7): number | null {
  const last = [...entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-lastN);
  if (last.length === 0) return null;
  return Math.round((last.reduce((a, e) => a + e.sleepH, 0) / last.length) * 10) / 10;
}

export const ENERGY = ['😫', '😕', '😐', '🙂', '🤩'];
export const SORENESS = ['😌', '🙂', '😐', '😣', '🥵'];
