import { formatShortDate } from '../lib/dates';
import { SEED_EXERCISES } from '../lib/seed';
import { cardioSeries, chartableExercises, exerciseSeries, formatMinSec, heatLevel, heatmap, personalRecords, weeklyTotals } from '../lib/stats';
import type { Session } from '../lib/types';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${JSON.stringify(got)}${ok ? '' : ' (esperado ' + JSON.stringify(want) + ')'}`);
};
const today = new Date(2026, 11, 9, 12); // quarta, 09/12
const at = (d: number, m = 11) => new Date(2026, m, d, 10).toISOString();
let n = 0;
const S = (p: Partial<Session>): Session => ({ id: 's' + n++, date: at(9), modality: 'corrida', durationMin: 30, xp: 50, ...p });

const sessions: Session[] = [
  S({ date: at(1), modality: 'musculacao', durationMin: 60, sets: [{ exerciseId: 'supino', reps: 10, weightKg: 60 }, { exerciseId: 'supino', reps: 5, weightKg: 70 }] }),
  S({ date: at(8), modality: 'musculacao', durationMin: 50, sets: [{ exerciseId: 'supino', reps: 3, weightKg: 75 }] }),
  S({ date: at(2), modality: 'corrida', durationMin: 30, distanceKm: 5 }),
  S({ date: at(7), modality: 'corrida', durationMin: 27.5, distanceKm: 5 }),
  S({ date: at(7), modality: 'natacao', durationMin: 20, distanceM: 1000 }),
  S({ date: at(3), modality: 'ciclismo', durationMin: 60, distanceKm: 30, elevationM: 250 }),
];

// --- Semanas ---
const weeks = weeklyTotals(sessions, today, 3);
eq('3 semanas, a última é a atual', weeks.map((w) => w.week), ['2026-11-23', '2026-11-30', '2026-12-07']);
eq('minutos da semana de 30/11', weeks[1].minutes, 60 + 30 + 60);
eq('semana atual: treinos e tonelagem', [weeks[2].sessions, weeks[2].tonnage], [3, 225]);
eq('minutos por modalidade', weeks[2].byModality.corrida, 27.5);

// --- Mapa de calor ---
eq('níveis de intensidade', [0, 20, 45, 80, 120].map(heatLevel), [0, 1, 2, 3, 4]);
const cols = heatmap(sessions, today);
eq('53 colunas de 7 dias', [cols.length, cols.every((c) => c.length === 7)], [53, true]);
const last = cols[cols.length - 1];
eq('última coluna começa na segunda atual', last[0].date, '2026-12-07');
eq('dia 07/12 soma corrida + natação', [last[0].minutes, last[0].count, last[0].level], [47.5, 2, 2]);
eq('dias depois de hoje são futuros', [last[2].future, last[3].future], [false, true]);

// --- Séries ---
eq('carga máxima do supino', exerciseSeries(sessions, 'supino', 'carga'), [{ date: '2026-12-01', value: 70 }, { date: '2026-12-08', value: 75 }]);
eq('1RM estimado (Epley) do supino', exerciseSeries(sessions, 'supino', '1rm').map((p) => p.value), [81.7, 82.5]);
eq('ritmo da corrida', cardioSeries(sessions, 'corrida', 'ritmo').map((p) => p.value), [6, 5.5]);
eq('ritmo da natação', cardioSeries(sessions, 'natacao', 'ritmo100').map((p) => p.value), [2]);
eq('velocidade do pedal', cardioSeries(sessions, 'ciclismo', 'velocidade').map((p) => p.value), [30]);
eq('formatar ritmo', [formatMinSec(5.5), formatMinSec(4.999)], ['5:30', '5:00']);
eq('exercícios com 2+ sessões', chartableExercises(sessions, SEED_EXERCISES).map((x) => [x.exercise.id, x.metric]), [['supino', 'carga']]);

// --- Recordes ---
const prs = personalRecords(sessions, SEED_EXERCISES);
const pr = (id: string) => prs.find((p) => p.id === id);
eq('recorde do supino', [pr('supino-kg')?.value, pr('supino-kg')?.date], ['75 kg · 1RM ≈ 82,5 kg', '2026-12-08']);
eq('melhor ritmo da corrida', pr('run-pace')?.value, '5:30 /km');
eq('maior subida no pedal', pr('bike-climb')?.value, '250 m');
eq('ritmo de natação', pr('swim-pace')?.value, '2:00 /100 m');

// --- Datas ---
eq('data sem hora não volta um dia', formatShortDate('2026-12-07'), 'Seg, 07/12');

if (fails) {
  console.log(`\n${fails} teste(s) falharam`);
  process.exit(1);
}
console.log('\nTodos os testes passaram');
