import { addDays, startOfWeek, toISODate, weekStartISO } from './dates';
import { xpForSession } from './gamification';
import { isStrength, type BodyEntry, type DayIndex, type Exercise, type Session, type WeekPlan, type Workout } from './types';

export const SEED_EXERCISES: Exercise[] = [
  // Musculação
  { id: 'supino', name: 'Supino reto', modality: 'musculacao', muscles: ['Peito', 'Tríceps', 'Ombro'], description: 'Deitado no banco, desça a barra até o peito e empurre.' },
  { id: 'agachamento', name: 'Agachamento livre', modality: 'musculacao', muscles: ['Quadríceps', 'Glúteos'], description: 'Barra nas costas, desça até a coxa ficar paralela ao chão.' },
  { id: 'terra', name: 'Levantamento terra', modality: 'musculacao', muscles: ['Posterior', 'Lombar', 'Glúteos'], description: 'Levante a barra do chão mantendo a coluna neutra.' },
  { id: 'remada', name: 'Remada curvada', modality: 'musculacao', muscles: ['Costas', 'Bíceps'], description: 'Tronco inclinado, puxe a barra até o abdômen.' },
  { id: 'desenvolvimento', name: 'Desenvolvimento', modality: 'musculacao', muscles: ['Ombro', 'Tríceps'], description: 'Empurre os halteres acima da cabeça.' },
  { id: 'rosca', name: 'Rosca direta', modality: 'musculacao', muscles: ['Bíceps'], description: 'Flexione os cotovelos levantando a barra.' },
  { id: 'legpress', name: 'Leg press', modality: 'musculacao', muscles: ['Quadríceps', 'Glúteos'], description: 'Empurre a plataforma com os pés.' },
  // Calistenia — progressões
  { id: 'flexao', name: 'Flexão', modality: 'calistenia', muscles: ['Peito', 'Tríceps'], description: 'Corpo reto, desça o peito até perto do chão.', progressionGroup: 'flexao', progressionLevel: 1 },
  { id: 'flexao-diamante', name: 'Flexão diamante', modality: 'calistenia', muscles: ['Tríceps', 'Peito'], description: 'Mãos juntas formando um diamante.', progressionGroup: 'flexao', progressionLevel: 2 },
  { id: 'flexao-archer', name: 'Flexão archer', modality: 'calistenia', muscles: ['Peito', 'Tríceps'], description: 'Desça sobre um braço, o outro fica estendido.', progressionGroup: 'flexao', progressionLevel: 3 },
  { id: 'barra', name: 'Barra fixa', modality: 'calistenia', muscles: ['Costas', 'Bíceps'], description: 'Puxe até o queixo passar da barra.', progressionGroup: 'barra', progressionLevel: 1 },
  { id: 'barra-l', name: 'Barra em L', modality: 'calistenia', muscles: ['Costas', 'Abdômen'], description: 'Barra fixa com as pernas estendidas à frente.', progressionGroup: 'barra', progressionLevel: 2 },
  { id: 'paralelas', name: 'Paralelas (dips)', modality: 'calistenia', muscles: ['Tríceps', 'Peito'], description: 'Desça entre as barras até 90° no cotovelo.' },
  { id: 'agachamento-livre', name: 'Agachamento (peso do corpo)', modality: 'calistenia', muscles: ['Quadríceps', 'Glúteos'], description: 'Agachamento sem carga externa.', progressionGroup: 'pistol', progressionLevel: 1 },
  { id: 'pistol', name: 'Pistol squat', modality: 'calistenia', muscles: ['Quadríceps', 'Glúteos', 'Equilíbrio'], description: 'Agachamento em uma perna.', progressionGroup: 'pistol', progressionLevel: 3 },
  { id: 'prancha', name: 'Prancha', modality: 'calistenia', muscles: ['Abdômen'], description: 'Segure o corpo reto apoiado nos antebraços.', timed: true },
  { id: 'l-sit', name: 'L-sit', modality: 'calistenia', muscles: ['Abdômen', 'Tríceps'], description: 'Apoiado nas mãos, pernas estendidas à frente.', timed: true },
  { id: 'parada-de-maos', name: 'Parada de mãos na parede', modality: 'calistenia', muscles: ['Ombro', 'Core'], description: 'De ponta-cabeça apoiado na parede.', timed: true },
  { id: 'muscle-up', name: 'Muscle-up', modality: 'calistenia', muscles: ['Costas', 'Peito', 'Tríceps'], description: 'Barra explosiva que passa o peito por cima da barra e termina com uma paralela.', progressionGroup: 'barra', progressionLevel: 3 },
  { id: 'front-lever', name: 'Front lever', modality: 'calistenia', muscles: ['Costas', 'Core'], description: 'Pendurado na barra, corpo reto na horizontal, de frente para cima.', timed: true, progressionGroup: 'barra', progressionLevel: 4 },
  { id: 'flexao-um-braco', name: 'Flexão de um braço', modality: 'calistenia', muscles: ['Peito', 'Tríceps', 'Core'], description: 'Flexão apoiada em uma mão, pés afastados.', progressionGroup: 'flexao', progressionLevel: 4 },
  { id: 'hspu', name: 'Flexão em parada de mãos', modality: 'calistenia', muscles: ['Ombro', 'Tríceps'], description: 'Na parada de mãos (pode ser na parede), desça a cabeça até o chão e empurre.' },
  { id: 'tuck-planche', name: 'Tuck planche', modality: 'calistenia', muscles: ['Ombro', 'Core'], description: 'Apoiado nas mãos, joelhos no peito, pés fora do chão.', timed: true, progressionGroup: 'planche', progressionLevel: 1 },
  { id: 'planche', name: 'Planche', modality: 'calistenia', muscles: ['Ombro', 'Core', 'Peito'], description: 'Corpo reto na horizontal, apoiado só nas mãos.', timed: true, progressionGroup: 'planche', progressionLevel: 3 },
];

export const SEED_WORKOUTS: Workout[] = [
  {
    id: 'w-push', name: 'Treino A — Empurrar', modality: 'musculacao',
    blocks: [
      { exerciseId: 'supino', sets: 4, reps: 8, weightKg: 60, restSec: 120 },
      { exerciseId: 'desenvolvimento', sets: 3, reps: 10, weightKg: 16, restSec: 90 },
    ],
  },
  {
    id: 'w-legs', name: 'Treino B — Pernas', modality: 'musculacao',
    blocks: [
      { exerciseId: 'agachamento', sets: 4, reps: 8, weightKg: 70, restSec: 150 },
      { exerciseId: 'legpress', sets: 3, reps: 12, weightKg: 140, restSec: 90 },
      { exerciseId: 'terra', sets: 3, reps: 5, weightKg: 80, restSec: 150 },
    ],
  },
  {
    id: 'w-pull', name: 'Treino C — Puxar', modality: 'musculacao',
    blocks: [
      { exerciseId: 'remada', sets: 4, reps: 10, weightKg: 50, restSec: 90 },
      { exerciseId: 'rosca', sets: 3, reps: 12, weightKg: 25, restSec: 60 },
    ],
  },
  {
    id: 'w-cali', name: 'Calistenia — Full body', modality: 'calistenia',
    blocks: [
      { exerciseId: 'barra', sets: 4, reps: 8, restSec: 90 },
      { exerciseId: 'flexao-diamante', sets: 4, reps: 12, restSec: 60 },
      { exerciseId: 'paralelas', sets: 3, reps: 10, restSec: 90 },
      { exerciseId: 'prancha', sets: 3, durationSec: 60, restSec: 45 },
    ],
  },
  { id: 'w-run-easy', name: 'Corrida leve', modality: 'corrida', distanceKm: 5, durationMin: 30, runType: 'leve' },
  { id: 'w-run-int', name: 'Intervalado 6x400m', modality: 'corrida', distanceKm: 6, durationMin: 35, runType: 'intervalado' },
  { id: 'w-run-long', name: 'Longão', modality: 'corrida', distanceKm: 12, durationMin: 70, runType: 'longao' },
  { id: 'w-bike', name: 'Pedal de fim de semana', modality: 'ciclismo', distanceKm: 40, durationMin: 90, elevationM: 350 },
  { id: 'w-swim', name: 'Natação técnica', modality: 'natacao', distanceM: 1500, durationMin: 45, stroke: 'crawl' },
];

function emptyDays(): Record<DayIndex, string[]> {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

export function defaultWeekPlan(weekStart: string): WeekPlan {
  const days = emptyDays();
  days[0] = ['w-push'];
  days[1] = ['w-run-easy'];
  days[2] = ['w-cali', 'w-swim'];
  days[3] = ['w-legs'];
  days[4] = ['w-run-int'];
  days[5] = ['w-bike'];
  // domingo: descanso
  return { weekStart, days, goalSessions: 5 };
}

/** Gerador pseudoaleatório determinístico para dados de exemplo estáveis. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Gera ~6 semanas de histórico seguindo o plano padrão, com evolução de carga e ritmo. */
export function seedSessions(today = new Date()): Session[] {
  const rand = rng(42);
  const sessions: Session[] = [];
  const weekNow = startOfWeek(today);
  const workoutsById = new Map(SEED_WORKOUTS.map((w) => [w.id, w]));
  const WEEKS = 6;

  for (let w = WEEKS; w >= 0; w--) {
    const weekStart = addDays(weekNow, -7 * w);
    const plan = defaultWeekPlan(toISODate(weekStart));
    const progress = (WEEKS - w) / WEEKS; // 0 → 1 ao longo das semanas

    for (let d = 0; d < 7; d++) {
      const date = addDays(weekStart, d);
      if (date >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) continue; // só passado
      for (const wid of plan.days[d as DayIndex]) {
        if (rand() < 0.15) continue; // às vezes falta um treino
        const wk = workoutsById.get(wid)!;
        const when = new Date(date);
        when.setHours(7 + Math.floor(rand() * 12), Math.floor(rand() * 60));
        let base: Omit<Session, 'id' | 'xp'>;
        if (isStrength(wk)) {
          const sets = wk.blocks.flatMap((b) =>
            Array.from({ length: b.sets }, () => ({
              exerciseId: b.exerciseId,
              reps: b.reps ? b.reps + Math.round(progress * 2) : undefined,
              durationSec: b.durationSec ? b.durationSec + Math.round(progress * 20) : undefined,
              weightKg: b.weightKg ? Math.round((b.weightKg * (0.85 + progress * 0.15)) / 2.5) * 2.5 : undefined,
            })),
          );
          base = { date: when.toISOString(), modality: wk.modality, workoutId: wk.id, durationMin: 50 + Math.round(rand() * 20), sets };
        } else if (wk.modality === 'natacao') {
          base = { date: when.toISOString(), modality: 'natacao', workoutId: wk.id, distanceM: wk.distanceM, durationMin: Math.round(wk.durationMin * (1.12 - progress * 0.12)) };
        } else {
          const pace = 1.1 - progress * 0.1; // fica mais rápido
          base = { date: when.toISOString(), modality: wk.modality, workoutId: wk.id, distanceKm: wk.distanceKm, durationMin: Math.round(wk.durationMin * pace), elevationM: wk.modality === 'ciclismo' ? wk.elevationM : undefined };
        }
        sessions.push({ ...base, id: `seed-${sessions.length}`, xp: xpForSession(base) });
      }
    }
  }
  return sessions;
}

export function seedWeekPlans(today = new Date()): Record<string, WeekPlan> {
  const key = weekStartISO(today);
  return { [key]: defaultWeekPlan(key) };
}

/** Medidas de exemplo: uma por semana nas últimas 6 semanas, peso caindo devagar. */
export function seedBody(today = new Date()): BodyEntry[] {
  const weekNow = startOfWeek(today);
  const out: BodyEntry[] = [];
  for (let w = 6; w >= 1; w--) {
    const i = 6 - w;
    out.push({
      id: `body-seed-${i}`,
      date: toISODate(addDays(weekNow, -7 * w + 5)),
      weightKg: Math.round((79.4 - i * 0.45 + (i % 2 ? 0.2 : 0)) * 10) / 10,
      bodyFatPct: Math.round((19 - i * 0.3) * 10) / 10,
      waistCm: Math.round((86 - i * 0.5) * 10) / 10,
      armCm: Math.round((34.5 + i * 0.15) * 10) / 10,
    });
  }
  return out;
}
