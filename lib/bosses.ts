// Chefão do mês: cada treino causa dano; a modalidade fraqueza causa o dobro.
import { xpForSession } from './gamification';
import { inMonth, monthKey } from './metrics';
import type { Modality, Session } from './types';

export interface BossDef {
  name: string;
  emoji: string;
  weakness: Modality;
  lore: string;
}

/** Um chefão por mês do ano (índice 0 = janeiro). */
export const BOSSES: BossDef[] = [
  { name: 'Yeti da Ressaca', emoji: '🦍', weakness: 'corrida', lore: 'Acordou de mau humor depois das festas. Só correndo para fugir dele.' },
  { name: 'Serpente do Carnaval', emoji: '🐍', weakness: 'calistenia', lore: 'Dança sem parar. Vença com força e controle do próprio corpo.' },
  { name: 'Golem de Ferro', emoji: '🗿', weakness: 'musculacao', lore: 'Feito de anilhas velhas. Só carga pesada racha sua armadura.' },
  { name: 'Grifo dos Ventos', emoji: '🦅', weakness: 'ciclismo', lore: 'Voa rápido pelas estradas. Alcance-o pedalando.' },
  { name: 'Leviatã do Outono', emoji: '🐋', weakness: 'natacao', lore: 'Mora no fundo da piscina. Mergulhe para enfrentá-lo.' },
  { name: 'Ogro da Preguiça', emoji: '👹', weakness: 'corrida', lore: 'Fica mais forte a cada dia no sofá. Corra para longe dele.' },
  { name: 'Hidra das Barras', emoji: '🐉', weakness: 'calistenia', lore: 'Para cada cabeça cortada nascem duas. Barras e flexões resolvem.' },
  { name: 'Minotauro do Labirinto', emoji: '🐂', weakness: 'musculacao', lore: 'Guarda a saída com chifres de aço. Supere-o no muque.' },
  { name: 'Fênix do Asfalto', emoji: '🔥', weakness: 'ciclismo', lore: 'Renasce a cada subida. Pedale até ela cansar.' },
  { name: 'Sereia do Abismo', emoji: '🧜', weakness: 'natacao', lore: 'Canta para você parar de nadar. Ignore e dê mais uma volta.' },
  { name: 'Lobisomem da Madrugada', emoji: '🐺', weakness: 'corrida', lore: 'Aparece nas noites frias. Seja mais rápido que ele.' },
  { name: 'Kraken das Profundezas', emoji: '🦑', weakness: 'natacao', lore: 'Domina os mares no fim do ano. Cada braçada é um golpe.' },
];

export const BOSS_HP = 3000;
export const BOSS_REWARD = { xp: 300, coins: 150 };

export interface BossState extends BossDef {
  month: string;
  hp: number;
  damage: number;
  defeated: boolean;
  claimed: boolean;
}

/** Dano de uma sessão no chefão: o XP base do treino (dobrado na fraqueza). */
export function bossDamage(s: Omit<Session, 'id' | 'xp'>, weakness: Modality): number {
  return xpForSession(s) * (s.modality === weakness ? 2 : 1);
}

export function bossFor(date: Date, sessions: Session[], defeatedMonths: string[]): BossState {
  const def = BOSSES[date.getMonth()];
  const month = monthKey(date);
  const damage = inMonth(sessions, month).reduce((a, s) => a + bossDamage(s, def.weakness), 0);
  return { ...def, month, hp: BOSS_HP, damage: Math.min(BOSS_HP, damage), defeated: damage >= BOSS_HP, claimed: defeatedMonths.includes(month) };
}
