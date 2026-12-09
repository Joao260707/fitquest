import { makeBackup, parseBackup, sessionsToCSV } from '../lib/backup';
import { coachMessage, type CoachContext } from '../lib/coach';
import { checkContract, settleContracts, signContract } from '../lib/contract';
import { quickCircuit, stepAt, totalSec } from '../lib/quick';
import { readiness } from '../lib/recovery';
import { SEED_EXERCISES, SEED_WORKOUTS } from '../lib/seed';
import { canBuy } from '../lib/shop';
import type { Profile, Session } from '../lib/types';
import { parseForecast, weatherAdvice, type DayForecast } from '../lib/weather';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${JSON.stringify(got)}${ok ? '' : ' (esperado ' + JSON.stringify(want) + ')'}`);
};
const wed = new Date(2026, 11, 9, 12);
const nextMon = new Date(2026, 11, 14, 9);
const at = (d: number) => new Date(2026, 11, d, 10).toISOString();
let n = 0;
const S = (d: number, p: Partial<Session> = {}): Session => ({ id: 's' + n++, date: at(d), modality: 'corrida', durationMin: 30, distanceKm: 5, xp: 50, ...p });
const base: Profile = { name: 'Ana', coins: 100, shields: 0 };

// --- Contrato ---
const two = [S(7), S(8)];
eq('não aposta mais do que tem', signContract(base, two, 4, 200, wed).error, 'Moedas insuficientes para essa aposta.');
eq('meta já batida não vale', signContract(base, two, 2, 50, wed).error, 'Você já fez esses treinos. Aposte num número maior!');
const signed = signContract(base, two, 4, 50, wed).profile!;
eq('assinar tira a aposta', [signed.coins, signed.contracts?.[0].status], [50, 'ativo']);
eq('só um contrato por semana', signContract(signed, two, 5, 20, wed).error, 'Você já assinou o contrato desta semana.');
eq('3 de 4: ainda não paga', checkContract(signed, [...two, S(9)], wed), null);
const won = checkContract(signed, [...two, S(9), S(9)], wed)!;
eq('4 de 4: paga o dobro', [won.profile.coins, won.won.status], [150, 'cumprido']);
eq('contrato cumprido não paga de novo', checkContract(won.profile, [...two, S(9), S(9), S(10)], wed), null);
const lost = settleContracts(signed, [...two, S(9)], nextMon)!;
eq('semana acabou sem cumprir: perde', [lost.coins, lost.contracts?.[0].status, lost.notices?.[0].title], [50, 'quebrado', 'Contrato quebrado']);
eq('semana atual não é fechada', settleContracts(signed, two, wed), null);

// --- Recuperação ---
eq('dormiu bem e com energia: forte', [readiness({ sleepH: 8, energy: 5, soreness: 1 }).score, readiness({ sleepH: 8, energy: 5, soreness: 1 }).level], [100, 'forte']);
eq('médio', readiness({ sleepH: 7, energy: 3, soreness: 3 }).level, 'moderado');
eq('dormiu mal e com dor: leve', readiness({ sleepH: 4.5, energy: 2, soreness: 5 }).level, 'leve');

// --- Só 10 minutos ---
const c = quickCircuit('medio', '2026-12-09');
eq('circuito dura 10 minutos', totalSec(c), 600);
eq('10 exercícios + preparo + 9 descansos', [c.filter((x) => x.kind === 'exercicio').length, c.length], [10, 20]);
eq('mesmo dia, mesmo circuito', quickCircuit('medio', '2026-12-09').map((x) => x.name), c.map((x) => x.name));
eq('aos 25 s: 1º exercício, faltam 35 s', [stepAt(c, 25).index, stepAt(c, 25).left], [1, 35]);
eq('aos 600 s: terminou', stepAt(c, 600).done, true);

// --- Treinador ---
const ctx: CoachContext = { name: 'Ana', daysSinceLast: 1, trainedToday: false, weekDone: 2, weekGoal: 5, streakWeeks: 3 };
eq('treinou hoje', coachMessage('parceiro', { ...ctx, trainedToday: true }, '2026-12-09').includes('🎉') || coachMessage('parceiro', { ...ctx, trainedToday: true }, '2026-12-09').includes('😄'), true);
eq('sumido há 4 dias', /4 dias/.test(coachMessage('sargento', { ...ctx, daysSinceLast: 4 }, '2026-12-09')), true);
eq('treino planejado aparece no recado', /Longão/.test(coachMessage('zen', { ...ctx, plannedToday: 'Longão' }, '2026-12-09')), true);
eq('cansado vem antes de tudo', /leve|calma|suav|trégua|Recupera/i.test(coachMessage('sargento', { ...ctx, readiness: 30, plannedToday: 'Longão' }, '2026-12-09')), true);
eq('sem placeholders sobrando', ['sargento', 'parceiro', 'zen'].every((k) => !/\{/.test(coachMessage(k as 'zen', { ...ctx, contractLeft: 1, bossHpPct: 40 }, '2026-12-10'))), true);

// --- Clima ---
const day = (p: Partial<DayForecast>): DayForecast => ({ date: '2026-12-09', code: 1, tMax: 24, tMin: 16, rainPct: 10, windKmh: 10, ...p });
eq('chuva com corrida planejada', weatherAdvice(day({ code: 63, rainPct: 80 }), ['corrida']).emoji, '☔');
eq('calor', weatherAdvice(day({ tMax: 34 }), ['musculacao']).emoji, '🥵');
eq('dia perfeito', weatherAdvice(day({}), ['ciclismo']).emoji, '😎');
eq('lê resposta do Open-Meteo', parseForecast({ daily: { time: ['2026-12-09'], weather_code: [61], temperature_2m_max: [27.1], temperature_2m_min: [19], precipitation_probability_max: [70], wind_speed_10m_max: [12] } }), [{ date: '2026-12-09', code: 61, tMax: 27.1, tMin: 19, rainPct: 70, windKmh: 12 }]);

// --- Loja ---
eq('loja: moedas', canBuy('face-raposa', 50, 3, []), 'moedas');
eq('loja: nível', canBuy('face-dragao', 999, 3, []), 'nivel');
eq('loja: já tem', canBuy('face-raposa', 999, 3, ['face-raposa']), 'ja-tem');
eq('loja: ok', canBuy('face-raposa', 80, 1, []), null);

// --- Backup e CSV ---
const data = { profile: base, exercises: SEED_EXERCISES, workouts: SEED_WORKOUTS, weekPlans: {}, sessions: [S(7, { workoutId: 'w-run-easy' }), S(8, { modality: 'musculacao', distanceKm: undefined, sets: [{ exerciseId: 'supino', reps: 10, weightKg: 60.5 }] })], body: [], recovery: [] };
const back = parseBackup(makeBackup(data, wed));
eq('backup ida e volta', [back.data.sessions.length, back.data.profile.name, back.exportedAt.slice(0, 10)], [2, 'Ana', '2026-12-09']);
const err = (t: string) => { try { parseBackup(t); return 'ok'; } catch (e) { return (e as Error).message; } };
eq('arquivo qualquer é recusado', err('{"a":1}'), 'Esse arquivo não é um backup do FitQuest.');
eq('texto não-JSON é recusado', err('oi'), 'Esse arquivo não é um backup do FitQuest (não é JSON).');
const csv = sessionsToCSV(data.sessions, SEED_WORKOUTS, SEED_EXERCISES).replace('﻿', '').split('\n');
eq('CSV: cabeçalho e linhas', [csv.length, csv[0].split(';')[0]], [3, 'data']);
eq('CSV: corrida', csv[1].split(';').slice(2, 6), ['Corrida', 'Corrida leve', '30', '5']);
eq('CSV: musculação com vírgula decimal', csv[2].split(';').slice(8, 11), ['1', '605', 'Supino reto']);

if (fails) {
  console.log(`\n${fails} teste(s) falharam`);
  process.exit(1);
}
console.log('\nTodos os testes passaram');
