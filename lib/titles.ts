// Títulos por modalidade, liberados pelo nível do atributo.
import { ATTRIBUTE_SCALE, levelInfo, titleForLevel } from './gamification';
import type { Modality } from './types';

export interface TitleDef {
  id: string;
  name: string;
  emoji: string;
  requirement: string;
  check: (attrLevel: Record<Modality, number>, level: number) => boolean;
}

const at = (m: Modality, n: number) => (a: Record<Modality, number>) => a[m] >= n;

export const TITLES: TitleDef[] = [
  { id: 'levantador', name: 'Levantador', emoji: '🏋️', requirement: 'Força nível 3', check: at('musculacao', 3) },
  { id: 'montanha', name: 'Montanha de Ferro', emoji: '⛰️', requirement: 'Força nível 6', check: at('musculacao', 6) },
  { id: 'hercules', name: 'Hércules', emoji: '🦁', requirement: 'Força nível 10', check: at('musculacao', 10) },
  { id: 'acrobata', name: 'Acrobata', emoji: '🤸', requirement: 'Domínio Corporal nível 3', check: at('calistenia', 3) },
  { id: 'mestre-barra', name: 'Mestre da Barra', emoji: '🧗', requirement: 'Domínio Corporal nível 6', check: at('calistenia', 6) },
  { id: 'gravidade', name: 'Senhor da Gravidade', emoji: '🪐', requirement: 'Domínio Corporal nível 10', check: at('calistenia', 10) },
  { id: 'corredor', name: 'Corredor de Rua', emoji: '🏃', requirement: 'Resistência nível 3', check: at('corrida', 3) },
  { id: 'maratonista', name: 'Maratonista', emoji: '🏅', requirement: 'Resistência nível 6', check: at('corrida', 6) },
  { id: 'flecha', name: 'Flecha Humana', emoji: '🏹', requirement: 'Resistência nível 10', check: at('corrida', 10) },
  { id: 'pedaleiro', name: 'Pedaleiro', emoji: '🚴', requirement: 'Velocidade nível 3', check: at('ciclismo', 3) },
  { id: 'rei-estrada', name: 'Rei da Estrada', emoji: '👑', requirement: 'Velocidade nível 6', check: at('ciclismo', 6) },
  { id: 'pelotao', name: 'Lenda do Pelotão', emoji: '🌪️', requirement: 'Velocidade nível 10', check: at('ciclismo', 10) },
  { id: 'golfinho', name: 'Golfinho', emoji: '🐬', requirement: 'Fôlego nível 3', check: at('natacao', 3) },
  { id: 'peixe', name: 'Peixe Humano', emoji: '🐟', requirement: 'Fôlego nível 6', check: at('natacao', 6) },
  { id: 'tubarao', name: 'Tubarão', emoji: '🦈', requirement: 'Fôlego nível 10', check: at('natacao', 10) },
  { id: 'tri-iniciante', name: 'Triatleta Iniciante', emoji: '🔱', requirement: 'Resistência, Velocidade e Fôlego nível 3', check: (a) => a.corrida >= 3 && a.ciclismo >= 3 && a.natacao >= 3 },
  { id: 'triatleta', name: 'Triatleta', emoji: '🏆', requirement: 'Resistência, Velocidade e Fôlego nível 6', check: (a) => a.corrida >= 6 && a.ciclismo >= 6 && a.natacao >= 6 },
  { id: 'completo', name: 'Atleta Completo', emoji: '🌈', requirement: 'Os 5 atributos no nível 5', check: (a) => Object.values(a).every((v) => v >= 5) },
];

export function attributeLevels(xpByModality: Record<Modality, number>): Record<Modality, number> {
  return Object.fromEntries(Object.entries(xpByModality).map(([m, xp]) => [m, levelInfo(xp, ATTRIBUTE_SCALE).level])) as Record<Modality, number>;
}

/** Título que aparece no perfil: o escolhido (se ainda liberado) ou o do nível geral. */
export function displayTitle(selected: string | undefined, attrLevel: Record<Modality, number>, level: number): string {
  const t = TITLES.find((x) => x.id === selected);
  if (t && t.check(attrLevel, level)) return `${t.emoji} ${t.name}`;
  return titleForLevel(level);
}
