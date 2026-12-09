import { settleWeeks, checkWeekCompletion, xpBonuses, rollChest, weeksToNextShield } from '../lib/rewards';
import { computeStreak } from '../lib/gamification';
import type { Session, Profile } from '../lib/types';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${JSON.stringify(got)}${ok ? '' : ' (esperado ' + JSON.stringify(want) + ')'}`);
};
// Semanas (segundas): W1=2026-11-02 ... W6=2026-12-07 (atual). Hoje: quarta 2026-12-09.
const today = new Date(2026, 11, 9, 12);
const W = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];
const sess = (week: string, n: number): Session[] => Array.from({ length: n }, (_, i) => {
  const [y, m, d] = week.split('-').map(Number);
  return { id: week + i, date: new Date(y, m - 1, d + i, 10).toISOString(), modality: 'corrida', durationMin: 30, xp: 50 };
});
const goal = () => 3;
const base: Profile = { name: 'x', coins: 0, shields: 0 };

// 1. Sequência simples: W1..W3 cumpridas, W4 não, W5 cumprida
let s = [...sess(W[0], 3), ...sess(W[1], 3), ...sess(W[2], 3), ...sess(W[3], 1), ...sess(W[4], 3)];
eq('streak sem escudo (só W5)', computeStreak(s, goal, today).weeks, 1);

// 2. Fechamento sem escudo: perde sequência de 3
let p = settleWeeks({ profile: { ...base, lastSettledWeek: W[2] }, sessions: s, goalForWeek: goal, today })!;
eq('perdeu: aviso', p.notices!.map((n) => n.title), ['Sequência perdida']);
eq('perdeu: lastSettled', p.lastSettledWeek, W[4]);

// 3. Com escudo: W4 protegida, sequência continua = 5
p = settleWeeks({ profile: { ...base, shields: 1, lastSettledWeek: W[2] }, sessions: s, goalForWeek: goal, today })!;
eq('escudo: usado', [p.shields, p.protectedWeeks], [0, [W[3]]]);
eq('escudo: sequência mantida', computeStreak(s, goal, today, p.protectedWeeks).weeks, 5);

// 4. Idempotente
eq('idempotente', settleWeeks({ profile: p, sessions: s, goalForWeek: goal, today }), null);

// 5. Primeira vez: só marca
eq('primeira vez', settleWeeks({ profile: base, sessions: s, goalForWeek: goal, today })!.lastSettledWeek, W[4]);

// 6. Completar a semana atual: baú; com 4 semanas seguidas, escudo
s = [...sess(W[2], 3), ...sess(W[3], 3), ...sess(W[4], 3), ...sess(W[5], 2)];
const novo = { id: 'new', date: today.toISOString(), modality: 'corrida' as const, durationMin: 30, xp: 50 };
let r = checkWeekCompletion({ profile: base, before: s, after: [...s, novo], session: novo, goalForWeek: goal });
eq('semana completa: baú', r.profile.pendingChests, [W[5]]);
eq('4 semanas: escudo', [r.completion?.streakWeeks, r.completion?.shieldEarned, r.profile.shields], [4, true, 1]);

// 7. Mesmo semana não dá dois baús
const s2 = [...s, novo];
const novo2 = { ...novo, id: 'n2' };
eq('não repete baú', checkWeekCompletion({ profile: r.profile, before: s2, after: [...s2, novo2], session: novo2, goalForWeek: goal }).completion, null);

// 8. Escudos no máximo (3) não sobem
r = checkWeekCompletion({ profile: { ...base, shields: 3 }, before: s, after: [...s, novo], session: novo, goalForWeek: goal });
eq('máximo de escudos', [r.completion?.shieldEarned, r.profile.shields], [false, 3]);

// 9. Bônus de XP
eq('bônus', xpBonuses(100, 2, 3), [{ label: '2 recordes pessoais', xp: 50 }, { label: 'Sequência de 3 semanas (+15%)', xp: 15 }]);
eq('bônus teto 50%', xpBonuses(100, 0, 20)[0].xp, 50);
eq('sem bônus', xpBonuses(100, 0, 0), []);
eq('próximo escudo', [weeksToNextShield(0), weeksToNextShield(3), weeksToNextShield(4)], [4, 1, 4]);

// 10. Baú
eq('baú mínimo', rollChest(0, 0, () => 0), { coins: 30, shield: true });
eq('baú máximo', rollChest(20, 3, () => 0.999), { coins: 130, shield: false });

console.log(fails ? `\n${fails} FALHAS` : '\nTodos os testes passaram');
process.exit(fails ? 1 : 0);
