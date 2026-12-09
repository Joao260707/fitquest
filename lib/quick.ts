import { hash } from './metrics';

/** Treino "só 10 minutos": circuito de 40 s de exercício e 20 s de descanso. */
export const WORK_SEC = 40;
export const REST_SEC = 20;
export const ROUNDS = 2;

export type QuickLevel = 'facil' | 'medio' | 'dificil';

const POOL: Record<QuickLevel, { name: string; emoji: string; tip: string }[]> = {
  facil: [
    { name: 'Polichinelo', emoji: '⭐', tip: 'Ritmo leve, só para esquentar.' },
    { name: 'Agachamento', emoji: '🦵', tip: 'Desça até a cadeira imaginária.' },
    { name: 'Flexão com joelhos', emoji: '🫸', tip: 'Corpo reto dos joelhos à cabeça.' },
    { name: 'Prancha', emoji: '🧱', tip: 'Aperte o abdômen e respire.' },
    { name: 'Afundo alternado', emoji: '🚶', tip: 'Joelho de trás quase no chão.' },
    { name: 'Ponte de glúteo', emoji: '🌉', tip: 'Suba o quadril e segure 1 s.' },
  ],
  medio: [
    { name: 'Polichinelo', emoji: '⭐', tip: 'Rápido e solto.' },
    { name: 'Flexão', emoji: '🫸', tip: 'Peito quase no chão.' },
    { name: 'Agachamento com salto', emoji: '🦘', tip: 'Aterrisse macio.' },
    { name: 'Escalador', emoji: '🧗', tip: 'Joelhos no peito, quadril baixo.' },
    { name: 'Prancha lateral', emoji: '📐', tip: 'Troque de lado na metade.' },
    { name: 'Afundo com salto', emoji: '⚡', tip: 'Troque as pernas no ar.' },
  ],
  dificil: [
    { name: 'Burpee', emoji: '🔥', tip: 'Peito no chão, salto no topo.' },
    { name: 'Flexão explosiva', emoji: '💥', tip: 'Tire as mãos do chão.' },
    { name: 'Pistol assistido', emoji: '🦵', tip: 'Segure numa porta se precisar.' },
    { name: 'Escalador rápido', emoji: '🧗', tip: 'Máxima velocidade.' },
    { name: 'Hollow hold', emoji: '🍌', tip: 'Lombar colada no chão.' },
    { name: 'Agachamento com salto', emoji: '🦘', tip: 'Salte o mais alto que puder.' },
  ],
};

export interface QuickStep {
  kind: 'exercicio' | 'descanso';
  name: string;
  emoji: string;
  tip: string;
  sec: number;
}

/** Circuito do dia: 5 exercícios (sorteio estável pela data) × 2 voltas = 10 minutos. */
export function quickCircuit(level: QuickLevel, dateISO: string): QuickStep[] {
  const pool = [...POOL[level]].sort((a, b) => hash(dateISO + a.name) - hash(dateISO + b.name)).slice(0, 5);
  const steps: QuickStep[] = [];
  for (let r = 0; r < ROUNDS; r++)
    for (const ex of pool) {
      steps.push({ kind: 'exercicio', name: ex.name, emoji: ex.emoji, tip: ex.tip, sec: WORK_SEC });
      steps.push({ kind: 'descanso', name: 'Descanso', emoji: '😮‍💨', tip: 'Respire fundo.', sec: REST_SEC });
    }
  steps.pop(); // sem descanso no fim
  // 20 s para se preparar: o total fica em 10 minutos certinhos.
  steps.unshift({ kind: 'descanso', name: 'Prepare-se', emoji: '⏳', tip: `Primeiro: ${pool[0].name}`, sec: REST_SEC });
  return steps;
}

export const totalSec = (steps: QuickStep[]) => steps.reduce((a, s) => a + s.sec, 0);

/** Em que passo está, e quanto falta nele, depois de `elapsed` segundos. */
export function stepAt(steps: QuickStep[], elapsed: number): { index: number; left: number; done: boolean } {
  let t = 0;
  for (let i = 0; i < steps.length; i++) {
    if (elapsed < t + steps[i].sec) return { index: i, left: t + steps[i].sec - elapsed, done: false };
    t += steps[i].sec;
  }
  return { index: steps.length - 1, left: 0, done: true };
}
