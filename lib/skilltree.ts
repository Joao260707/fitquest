// Árvore de habilidades da calistenia. Cada nó é liberado pelo seu melhor resultado no exercício.
import { bestSet } from './metrics';
import type { Session } from './types';

export interface SkillNode {
  id: string;
  name: string;
  emoji: string;
  branch: 'puxar' | 'empurrar' | 'pernas' | 'core';
  parent?: string;
  exerciseId: string;
  reps?: number;
  sec?: number;
  tip: string;
}

export const BRANCHES: { id: SkillNode['branch']; label: string }[] = [
  { id: 'puxar', label: 'Puxar' },
  { id: 'empurrar', label: 'Empurrar' },
  { id: 'pernas', label: 'Pernas' },
  { id: 'core', label: 'Core' },
];

export const SKILLS: SkillNode[] = [
  { id: 'barra-1', name: 'Primeira barra', emoji: '🧗', branch: 'puxar', exerciseId: 'barra', reps: 1, tip: 'Sem conseguir? Faça negativas: suba com ajuda e desça bem devagar.' },
  { id: 'barra-10', name: '10 barras seguidas', emoji: '💪', branch: 'puxar', parent: 'barra-1', exerciseId: 'barra', reps: 10, tip: 'Treine várias séries perto da falha, 3 vezes por semana.' },
  { id: 'barra-l', name: 'Barra em L ×5', emoji: '🦵', branch: 'puxar', parent: 'barra-10', exerciseId: 'barra-l', reps: 5, tip: 'Pernas estendidas à frente o tempo todo, sem balanço.' },
  { id: 'muscle-up', name: 'Muscle-up', emoji: '🚀', branch: 'puxar', parent: 'barra-l', exerciseId: 'muscle-up', reps: 1, tip: 'Barras explosivas até o peito + paralelas fortes. Puxe a barra para baixo do quadril.' },
  { id: 'front-lever', name: 'Front lever 5s', emoji: '🦇', branch: 'puxar', parent: 'muscle-up', exerciseId: 'front-lever', sec: 5, tip: 'Comece com tuck front lever (joelhos no peito) e vá abrindo.' },

  { id: 'flexao-10', name: '10 flexões', emoji: '🫸', branch: 'empurrar', exerciseId: 'flexao', reps: 10, tip: 'Corpo reto como uma prancha, peito quase no chão.' },
  { id: 'diamante-10', name: '10 flexões diamante', emoji: '💎', branch: 'empurrar', parent: 'flexao-10', exerciseId: 'flexao-diamante', reps: 10, tip: 'Mãos juntas embaixo do peito. Cotovelos colados no corpo.' },
  { id: 'paralela-10', name: '10 paralelas', emoji: '🔱', branch: 'empurrar', parent: 'diamante-10', exerciseId: 'paralelas', reps: 10, tip: 'Desça até 90° no cotovelo, ombros para trás.' },
  { id: 'archer-5', name: 'Flexão archer ×5', emoji: '🏹', branch: 'empurrar', parent: 'paralela-10', exerciseId: 'flexao-archer', reps: 5, tip: 'Desça para um lado com o outro braço reto. Alterne.' },
  { id: 'um-braco', name: 'Flexão de um braço', emoji: '☝️', branch: 'empurrar', parent: 'archer-5', exerciseId: 'flexao-um-braco', reps: 1, tip: 'Pés bem afastados, aperte o abdômen e o glúteo.' },
  { id: 'tuck-planche', name: 'Tuck planche 10s', emoji: '🐸', branch: 'empurrar', parent: 'paralela-10', exerciseId: 'tuck-planche', sec: 10, tip: 'Incline o corpo à frente até os pés saírem do chão.' },
  { id: 'planche', name: 'Planche 5s', emoji: '🛸', branch: 'empurrar', parent: 'tuck-planche', exerciseId: 'planche', sec: 5, tip: 'O chefão final. Anos de tuck e straddle planche.' },

  { id: 'agacha-20', name: '20 agachamentos', emoji: '🦵', branch: 'pernas', exerciseId: 'agachamento-livre', reps: 20, tip: 'Calcanhar no chão, joelhos na direção dos pés.' },
  { id: 'pistol-1', name: 'Primeiro pistol squat', emoji: '🔫', branch: 'pernas', parent: 'agacha-20', exerciseId: 'pistol', reps: 1, tip: 'Comece descendo até um banco com uma perna só.' },
  { id: 'pistol-5', name: 'Pistol squat ×5', emoji: '🎯', branch: 'pernas', parent: 'pistol-1', exerciseId: 'pistol', reps: 5, tip: 'Controle na descida, sem cair no fundo.' },

  { id: 'prancha-60', name: 'Prancha 60s', emoji: '🪵', branch: 'core', exerciseId: 'prancha', sec: 60, tip: 'Glúteo contraído, quadril alinhado.' },
  { id: 'lsit-10', name: 'L-sit 10s', emoji: '📐', branch: 'core', parent: 'prancha-60', exerciseId: 'l-sit', sec: 10, tip: 'Comece com um joelho dobrado (one-leg L-sit).' },
  { id: 'parada-30', name: 'Parada de mãos 30s', emoji: '🤸', branch: 'core', parent: 'lsit-10', exerciseId: 'parada-de-maos', sec: 30, tip: 'Na parede, de barriga para ela. Braços travados.' },
  { id: 'hspu', name: 'Flexão em parada de mãos', emoji: '🙃', branch: 'core', parent: 'parada-30', exerciseId: 'hspu', reps: 1, tip: 'Na parede, desça com controle até a cabeça encostar no chão.' },
];

export type SkillStatus = 'feito' | 'disponivel' | 'bloqueado';

export interface SkillProgress extends SkillNode {
  status: SkillStatus;
  best: number; // repetições ou segundos
}

export function skillMet(n: SkillNode, sessions: Session[]): { met: boolean; best: number } {
  const b = bestSet(sessions, n.exerciseId);
  if (n.sec) return { met: b.sec >= n.sec, best: b.sec };
  return { met: b.reps >= (n.reps ?? 1), best: b.reps };
}

export function skillTree(sessions: Session[]): SkillProgress[] {
  // SKILLS está em ordem (pai antes do filho). Um nó só conta como feito com toda a cadeia acima feita.
  const done = new Set<string>();
  return SKILLS.map((n) => {
    const m = skillMet(n, sessions);
    const parentDone = !n.parent || done.has(n.parent);
    const status: SkillStatus = m.met && parentDone ? 'feito' : parentDone ? 'disponivel' : 'bloqueado';
    if (status === 'feito') done.add(n.id);
    return { ...n, status, best: m.best };
  });
}

export const SKILL_REWARD = { xp: 50, coins: 20 };
