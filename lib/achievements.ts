// Medalhas: conquistas permanentes, com raridade.
import { weekStartISO } from './dates';
import { inMonth, km, modalities, monthKey, tonnage } from './metrics';
import type { Session } from './types';

export type Rarity = 'comum' | 'rara' | 'epica' | 'lendaria';

export const RARITY: Record<Rarity, { label: string; color: string; xp: number; coins: number }> = {
  comum: { label: 'Comum', color: '#9CA3AF', xp: 20, coins: 10 },
  rara: { label: 'Rara', color: '#60A5FA', xp: 50, coins: 25 },
  epica: { label: 'Épica', color: '#C084FC', xp: 100, coins: 50 },
  lendaria: { label: 'Lendária', color: '#FFC93C', xp: 250, coins: 120 },
};

export interface AchievementContext {
  sessions: Session[];
  streakWeeks: number;
  level: number;
  bossesDefeated: number;
}

export interface Achievement {
  id: string;
  name: string;
  emoji: string;
  rarity: Rarity;
  description: string;
  check: (c: AchievementContext) => boolean;
}

const hasSet = (c: AchievementContext, id: string, min = 1) => c.sessions.some((s) => s.sets?.some((x) => x.exerciseId === id && (x.reps ?? 0) >= min));
const maxWeight = (c: AchievementContext, ids: string[]) => Math.max(0, ...c.sessions.flatMap((s) => s.sets ?? []).filter((x) => ids.includes(x.exerciseId)).map((x) => x.weightKg ?? 0));
const byWeek = (c: AchievementContext) => {
  const m = new Map<string, Session[]>();
  for (const s of c.sessions) {
    const k = weekStartISO(new Date(s.date));
    m.set(k, [...(m.get(k) ?? []), s]);
  }
  return [...m.values()];
};
const byMonth = (c: AchievementContext) => [...new Set(c.sessions.map((s) => monthKey(new Date(s.date))))].map((m) => inMonth(c.sessions, m));
const hour = (s: Session) => new Date(s.date).getHours();

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primeiro-treino', name: 'O começo', emoji: '🐣', rarity: 'comum', description: 'Complete seu primeiro treino.', check: (c) => c.sessions.length >= 1 },
  { id: 'primeira-barra', name: 'Primeira barra fixa', emoji: '🧗', rarity: 'comum', description: 'Faça uma barra fixa.', check: (c) => hasSet(c, 'barra') },
  { id: 'primeiros-5k', name: 'Primeiros 5 km', emoji: '🏃', rarity: 'comum', description: 'Corra 5 km num treino.', check: (c) => c.sessions.some((s) => s.modality === 'corrida' && (s.distanceKm ?? 0) >= 5) },
  { id: 'madrugador', name: 'Madrugador', emoji: '🌅', rarity: 'comum', description: 'Termine um treino antes das 7h.', check: (c) => c.sessions.some((s) => hour(s) < 7) },
  { id: 'coruja', name: 'Coruja', emoji: '🦉', rarity: 'comum', description: 'Termine um treino depois das 22h.', check: (c) => c.sessions.some((s) => hour(s) >= 22) },
  { id: 'treinos-10', name: 'Dez na conta', emoji: '🔟', rarity: 'comum', description: 'Complete 10 treinos.', check: (c) => c.sessions.length >= 10 },
  { id: 'nado-1k', name: '1 km sem parar', emoji: '🏊', rarity: 'rara', description: 'Nade 1000 m num treino.', check: (c) => c.sessions.some((s) => (s.distanceM ?? 0) >= 1000) },
  { id: 'pedal-100-mes', name: 'Centenário', emoji: '🚴', rarity: 'rara', description: 'Pedale 100 km num mês.', check: (c) => byMonth(c).some((l) => km(l, 'ciclismo') >= 100) },
  { id: 'tonelada', name: 'Uma tonelada', emoji: '🏋️', rarity: 'rara', description: 'Levante 1.000 kg somados num treino.', check: (c) => c.sessions.some((s) => tonnage(s) >= 1000) },
  { id: 'triatleta', name: 'Triatleta', emoji: '🔱', rarity: 'rara', description: 'Corra, pedale e nade na mesma semana.', check: (c) => byWeek(c).some((l) => ['corrida', 'ciclismo', 'natacao'].every((m) => modalities(l).has(m as Session['modality']))) },
  { id: 'sequencia-4', name: 'Um mês firme', emoji: '🔥', rarity: 'rara', description: '4 semanas seguidas batendo a meta.', check: (c) => c.streakWeeks >= 4 },
  { id: 'treinos-50', name: 'Cinquentão', emoji: '5️⃣', rarity: 'rara', description: 'Complete 50 treinos.', check: (c) => c.sessions.length >= 50 },
  { id: 'nivel-10', name: 'Veterano', emoji: '🥷', rarity: 'rara', description: 'Chegue ao nível 10.', check: (c) => c.level >= 10 },
  { id: 'pentatleta', name: 'Pentatleta', emoji: '🌈', rarity: 'epica', description: 'Treine as 5 modalidades na mesma semana.', check: (c) => byWeek(c).some((l) => modalities(l).size >= 5) },
  { id: 'meia-maratona', name: 'Meia maratona', emoji: '🏅', rarity: 'epica', description: 'Corra 21 km num treino.', check: (c) => c.sessions.some((s) => s.modality === 'corrida' && (s.distanceKm ?? 0) >= 21) },
  { id: 'clube-100', name: 'Clube dos 100 kg', emoji: '💯', rarity: 'epica', description: 'Levante 100 kg no supino, agachamento ou terra.', check: (c) => maxWeight(c, ['supino', 'agachamento', 'terra']) >= 100 },
  { id: 'muscle-up', name: 'Muscle-up!', emoji: '🚀', rarity: 'epica', description: 'Faça um muscle-up.', check: (c) => hasSet(c, 'muscle-up') },
  { id: 'cacador', name: 'Caçador de chefões', emoji: '⚔️', rarity: 'epica', description: 'Derrote um chefão do mês.', check: (c) => c.bossesDefeated >= 1 },
  { id: 'sequencia-12', name: 'Imparável', emoji: '☄️', rarity: 'epica', description: '12 semanas seguidas batendo a meta.', check: (c) => c.streakWeeks >= 12 },
  { id: 'treinos-100', name: 'Centurião', emoji: '🛡️', rarity: 'epica', description: 'Complete 100 treinos.', check: (c) => c.sessions.length >= 100 },
  { id: 'maratona', name: 'Maratonista', emoji: '👑', rarity: 'lendaria', description: 'Corra 42 km num treino.', check: (c) => c.sessions.some((s) => s.modality === 'corrida' && (s.distanceKm ?? 0) >= 42) },
  { id: 'sequencia-26', name: 'Meio ano de fogo', emoji: '🌋', rarity: 'lendaria', description: '26 semanas seguidas batendo a meta.', check: (c) => c.streakWeeks >= 26 },
  { id: 'matador', name: 'Matador de lendas', emoji: '🐉', rarity: 'lendaria', description: 'Derrote 3 chefões.', check: (c) => c.bossesDefeated >= 3 },
  { id: 'lenda', name: 'Lenda', emoji: '🐲', rarity: 'lendaria', description: 'Chegue ao nível 22.', check: (c) => c.level >= 22 },
];

export function unlockedAchievements(c: AchievementContext): Set<string> {
  return new Set(ACHIEVEMENTS.filter((a) => a.check(c)).map((a) => a.id));
}
