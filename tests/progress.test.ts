import { ACHIEVEMENTS, unlockedAchievements } from '../lib/achievements';
import { BOSS_HP, bossDamage, bossFor } from '../lib/bosses';
import { xpForSession } from '../lib/gamification';
import { dailyMissions, weeklyMissions } from '../lib/missions';
import { skillTree } from '../lib/skilltree';
import { attributeLevels, displayTitle, TITLES } from '../lib/titles';
import type { Session } from '../lib/types';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${JSON.stringify(got)}${ok ? '' : ' (esperado ' + JSON.stringify(want) + ')'}`);
};
const day = new Date(2026, 11, 9, 12); // quarta, dezembro
let n = 0;
const S = (p: Partial<Session>): Session => ({ id: 's' + n++, date: day.toISOString(), modality: 'corrida', durationMin: 30, xp: 50, ...p });
const cali = (sets: { exerciseId: string; reps?: number; durationSec?: number; weightKg?: number }[]) => S({ modality: 'calistenia', sets });

// --- Missões ---
const empty = { claimed: [] as string[], manualDone: [] as string[] };
let d = dailyMissions({ date: day, sessions: [], planned: ['calistenia'], ...empty });
eq('3 missões no dia', d.length, 3);
eq('primeira é treinar hoje', d[0].title, 'Treine hoje');
eq('uma é de calistenia', d.some((m) => m.forModality === 'calistenia'), true);
eq('estáveis no mesmo dia', dailyMissions({ date: day, sessions: [], planned: ['calistenia'], ...empty }).map((m) => m.id), d.map((m) => m.id));
const rest = dailyMissions({ date: day, sessions: [], planned: [], ...empty });
eq('descanso: autocuidado', rest.map((m) => m.key), ['treinar', 'alongar', 'agua']);
eq('manual marcada', dailyMissions({ date: day, sessions: [], planned: [], claimed: [], manualDone: [rest[1].id] })[1].done, true);
d = dailyMissions({ date: day, sessions: [S({ distanceKm: 6 })], planned: ['corrida'], ...empty });
eq('corrida 6 km cumpre "Corra 5 km"', d.find((m) => m.key === 'correr')?.done, true);
eq('treinar hoje cumprida', d[0].done, true);
const w = weeklyMissions({ date: day, sessions: [], claimed: [] });
eq('3 missões semanais distintas', new Set(w.map((m) => m.key)).size, 3);

// --- Chefão ---
const boss = bossFor(day, [], []);
eq('chefão de dezembro', [boss.name, boss.weakness], ['Kraken das Profundezas', 'natacao']);
const swim = S({ modality: 'natacao', distanceM: 1000, durationMin: 30 });
eq('fraqueza dá dano dobrado', bossDamage(swim, 'natacao'), xpForSession(swim) * 2);
const lots = Array.from({ length: 20 }, () => S({ modality: 'natacao', distanceM: 2000, durationMin: 60 }));
const b2 = bossFor(day, lots, []);
eq('derrotado com dano suficiente', [b2.defeated, b2.damage], [true, BOSS_HP]);
eq('outro mês não conta', bossFor(new Date(2027, 0, 5), lots, []).damage, 0);
eq('já coletado', bossFor(day, lots, ['2026-12']).claimed, true);

// --- Habilidades ---
let tree = skillTree([cali([{ exerciseId: 'barra', reps: 12 }])]);
const st = (id: string) => tree.find((x) => x.id === id)!.status;
eq('12 barras libera 1 e 10 barras', [st('barra-1'), st('barra-10'), st('barra-l'), st('muscle-up')], ['feito', 'feito', 'disponivel', 'bloqueado']);
tree = skillTree([cali([{ exerciseId: 'muscle-up', reps: 1 }])]);
eq('muscle-up sem a base não conta', st('muscle-up'), 'bloqueado');
tree = skillTree([cali([{ exerciseId: 'prancha', durationSec: 75 }])]);
eq('prancha por tempo', [st('prancha-60'), st('lsit-10')], ['feito', 'disponivel']);

// --- Medalhas ---
const ctx = (sessions: Session[], extra = {}) => unlockedAchievements({ sessions, streakWeeks: 0, level: 1, bossesDefeated: 0, ...extra });
eq('nenhuma sem treino', ctx([]).size, 0);
const tri = [S({ distanceKm: 5 }), S({ modality: 'ciclismo', distanceKm: 20 }), S({ modality: 'natacao', distanceM: 1200 })];
const got = ctx(tri);
eq('triatleta + 5 km + 1 km nadando', ['primeiro-treino', 'primeiros-5k', 'nado-1k', 'triatleta'].every((id) => got.has(id)), true);
eq('pentatleta não', got.has('pentatleta'), false);
eq('tonelada', ctx([S({ modality: 'musculacao', sets: Array.from({ length: 5 }, () => ({ exerciseId: 'supino', reps: 10, weightKg: 25 })) })]).has('tonelada'), true);
eq('chefões', [ctx([], { bossesDefeated: 1 }).has('cacador'), ctx([], { bossesDefeated: 3 }).has('matador')], [true, true]);
eq('ids únicos', new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);

// --- Títulos ---
const lv = attributeLevels({ musculacao: 0, calistenia: 0, corrida: 0, ciclismo: 0, natacao: 1800 });
eq('natação nível 7', lv.natacao, 7);
eq('peixe humano liberado', TITLES.find((t) => t.id === 'peixe')!.check(lv, 1), true);
eq('título escolhido', displayTitle('peixe', lv, 3), '🐟 Peixe Humano');
eq('título bloqueado volta ao do nível', displayTitle('tubarao', lv, 3), 'Aventureiro');

console.log(fails ? `\n${fails} FALHAS` : '\nTodos os testes passaram');
process.exit(fails ? 1 : 0);
