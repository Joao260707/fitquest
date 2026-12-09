import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Sheet, SmallButton, Stepper } from '@/components/forms';
import { Card, ProgressBar, styles } from '@/components/ui';
import { toISODate, weekStartISO } from '@/lib/dates';
import { contractFor, CONTRACT_MULTIPLIER, sessionsInWeek, STAKES } from '@/lib/contract';
import { averageSleep, ENERGY, readiness, SORENESS } from '@/lib/recovery';
import { colors } from '@/lib/theme';
import type { Modality, RecoveryEntry } from '@/lib/types';
import { describeCode, fetchForecast, weatherAdvice } from '@/lib/weather';
import { useStore } from '@/store/useStore';

// ---------- Recado do treinador ----------

export function CoachCard({ emoji, name, message }: { emoji: string; name: string; message: string }) {
  return (
    <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primary + '55' }}>
      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        <Text style={{ fontSize: 30 }}>{emoji}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.small, { color: colors.xp, fontWeight: '700' }]}>{name} diz:</Text>
          <Text style={styles.body}>{message}</Text>
        </View>
      </View>
    </Card>
  );
}

// ---------- Só 10 minutos ----------

export function QuickCard() {
  return (
    <Pressable onPress={() => router.push('/dez-minutos')} accessibilityRole="button">
      <Card style={{ borderStyle: 'dashed' }}>
        <View style={styles.row}>
          <Text style={{ fontSize: 30 }}>😮‍💨</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.h3}>Sem vontade? Só 10 minutos.</Text>
            <Text style={styles.small}>Circuito guiado em casa, sem equipamento. Começar é o mais difícil.</Text>
          </View>
          <Text style={{ color: colors.primary, fontWeight: '800' }}>Bora ›</Text>
        </View>
      </Card>
    </Pressable>
  );
}

// ---------- Recuperação ----------

function EmojiScale({ label, faces, value, onChange, low, high }: { label: string; faces: string[]; value: number; onChange: (n: number) => void; low: string; high: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.body}>{label}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {faces.map((f, i) => (
          <Pressable
            key={i}
            onPress={() => onChange(i + 1)}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${i + 1} de 5`}
            accessibilityState={{ selected: value === i + 1 }}
            style={{ width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: value === i + 1 ? colors.primarySoft : colors.cardAlt, borderWidth: 2, borderColor: value === i + 1 ? colors.primary : 'transparent' }}>
            <Text style={{ fontSize: 26 }}>{f}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.small}>{low}</Text>
        <Text style={styles.small}>{high}</Text>
      </View>
    </View>
  );
}

export function RecoveryCard() {
  const { recovery, saveRecovery } = useStore();
  const today = toISODate(new Date());
  const entry = recovery.find((e) => e.date === today);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<RecoveryEntry>({ date: today, sleepH: 7, energy: 3, soreness: 2 });
  const r = entry ? readiness(entry) : null;
  const avg = averageSleep(recovery);
  const color = r?.level === 'forte' ? colors.success : r?.level === 'moderado' ? colors.gold : colors.fire;

  return (
    <>
      <Pressable
        onPress={() => {
          setDraft(entry ?? { date: today, sleepH: recovery[recovery.length - 1]?.sleepH ?? 7, energy: 3, soreness: 2 });
          setOpen(true);
        }}
        accessibilityRole="button">
        <Card>
          {r ? (
            <>
              <View style={styles.row}>
                <Text style={{ fontSize: 30 }}>{r.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.h3}>{r.title}</Text>
                  <Text style={styles.small}>
                    Prontidão {r.score}/100 · 😴 {String(entry!.sleepH).replace('.', ',')} h{avg !== null ? ` (média ${String(avg).replace('.', ',')} h)` : ''}
                  </Text>
                </View>
                <Text style={styles.muted}>Editar</Text>
              </View>
              <ProgressBar progress={r.score / 100} color={color} height={8} />
              <Text style={styles.small}>{r.advice}</Text>
            </>
          ) : (
            <View style={styles.row}>
              <Text style={{ fontSize: 30 }}>🌅</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.h3}>Como você acordou?</Text>
                <Text style={styles.small}>Sono, energia e dor em 10 segundos. Eu digo se hoje é dia de pegar pesado.</Text>
              </View>
              <Text style={{ color: colors.primary, fontWeight: '800' }}>Responder ›</Text>
            </View>
          )}
        </Card>
      </Pressable>
      <Sheet visible={open} title="Check-in de recuperação" onClose={() => setOpen(false)}>
        <Text style={styles.body}>Quantas horas você dormiu?</Text>
        <Stepper value={draft.sleepH} onChange={(v) => setDraft({ ...draft, sleepH: v })} min={2} max={14} step={0.5} suffix="h" />
        <EmojiScale label="Energia" faces={ENERGY} value={draft.energy} onChange={(v) => setDraft({ ...draft, energy: v })} low="Sem energia" high="A mil" />
        <EmojiScale label="Dor muscular" faces={SORENESS} value={draft.soreness} onChange={(v) => setDraft({ ...draft, soreness: v })} low="Nenhuma" high="Muita" />
        <Text style={[styles.small, { textAlign: 'center' }]}>
          {readiness(draft).emoji} {readiness(draft).title} · {readiness(draft).score}/100
        </Text>
        <SmallButton
          label="Salvar check-in"
          icon="checkmark"
          color="#fff"
          bg={colors.primary}
          onPress={() => {
            saveRecovery(draft);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

// ---------- Contrato da semana ----------

export function ContractCard() {
  const { profile, sessions, goalForWeek, signContract } = useStore();
  const week = weekStartISO(new Date());
  const c = contractFor(profile, week);
  const done = sessionsInWeek(sessions, week);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(Math.max(done + 1, goalForWeek(week)));
  const [stake, setStake] = useState(STAKES[0]);
  const [error, setError] = useState('');

  if (c) {
    const won = c.status === 'cumprido';
    return (
      <Card style={won ? { borderColor: colors.gold } : undefined}>
        <View style={styles.row}>
          <Text style={{ fontSize: 28 }}>📜</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.h3}>{won ? 'Contrato cumprido!' : 'Contrato da semana'}</Text>
            <Text style={styles.small}>
              {won
                ? `Você ganhou ${c.stake * CONTRACT_MULTIPLIER} 🪙. Palavra cumprida!`
                : `${Math.min(done, c.sessions)}/${c.sessions} treinos · apostou ${c.stake} 🪙, prêmio ${c.stake * CONTRACT_MULTIPLIER} 🪙`}
            </Text>
          </View>
        </View>
        {!won ? <ProgressBar progress={done / c.sessions} color={colors.gold} height={8} /> : null}
      </Card>
    );
  }

  return (
    <>
      <Pressable
        onPress={() => {
          setTarget(Math.max(done + 1, goalForWeek(week)));
          setStake(STAKES.find((s) => s <= profile.coins) ?? STAKES[0]);
          setError('');
          setOpen(true);
        }}
        accessibilityRole="button">
        <Card>
          <View style={styles.row}>
            <Text style={{ fontSize: 28 }}>📜</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>Contrato da semana</Text>
              <Text style={styles.small}>Aposte moedas que vai cumprir sua meta. Cumpriu, ganha o dobro.</Text>
            </View>
            <Text style={{ color: colors.gold, fontWeight: '800' }}>Assinar ›</Text>
          </View>
        </Card>
      </Pressable>
      <Sheet visible={open} title="Contrato comigo mesmo" onClose={() => setOpen(false)}>
        <Text style={styles.body}>Nesta semana eu vou fazer</Text>
        <Stepper value={target} onChange={setTarget} min={Math.max(1, done + 1)} max={14} suffix="treinos" />
        <Text style={styles.small}>Já feitos nesta semana: {done}</Text>
        <Text style={styles.body}>e aposto</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {STAKES.map((s) => (
            <Pressable
              key={s}
              disabled={s > profile.coins}
              onPress={() => setStake(s)}
              accessibilityRole="button"
              accessibilityState={{ selected: stake === s, disabled: s > profile.coins }}
              style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: stake === s ? colors.gold : colors.cardAlt, opacity: s > profile.coins ? 0.4 : 1 }}>
              <Text style={{ color: stake === s ? '#000' : colors.text, fontWeight: '800' }}>{s} 🪙</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.small}>
          Você tem {profile.coins} 🪙. Se cumprir até domingo, recebe {stake * CONTRACT_MULTIPLIER} 🪙. Se não, perde a aposta.
        </Text>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <SmallButton
          label="Assinar contrato"
          icon="create"
          color="#000"
          bg={colors.gold}
          onPress={() => {
            const err = signContract(target, stake);
            if (err) setError(err);
            else setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

// ---------- Clima ----------

const HOUR = 60 * 60 * 1000;

export function WeatherCard({ planned }: { planned: Modality[] }) {
  const { profile, forecast, setForecast } = useStore();
  const city = profile.city;
  const key = city ? `${city.lat.toFixed(2)},${city.lon.toFixed(2)}` : '';
  const fresh = forecast && forecast.key === key && Date.now() - forecast.fetchedAt < HOUR;
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  useEffect(() => {
    if (!city || fresh) return;
    let alive = true;
    setState('loading');
    fetchForecast(city)
      .then((days) => {
        if (!alive) return;
        setForecast({ key, fetchedAt: Date.now(), days });
        setState('idle');
      })
      .catch(() => alive && setState('error'));
    return () => {
      alive = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!city) {
    return (
      <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button">
        <Card>
          <Text style={styles.small}>🌤️ Defina sua cidade no Perfil para ver o clima e dicas de treino.</Text>
        </Card>
      </Pressable>
    );
  }
  const days = forecast?.key === key ? forecast.days : [];
  const todayISO = toISODate(new Date());
  const today = days.find((d) => d.date === todayISO) ?? days[0];
  if (!today) {
    return (
      <Card>
        <View style={styles.row}>
          {state === 'loading' ? <ActivityIndicator color={colors.primary} /> : <Text style={{ fontSize: 22 }}>🌐</Text>}
          <Text style={[styles.small, { flex: 1 }]}>{state === 'loading' ? `Buscando o clima de ${city.name}…` : `Sem previsão para ${city.name} agora (sem conexão).`}</Text>
        </View>
      </Card>
    );
  }
  const d = describeCode(today.code);
  const tip = weatherAdvice(today, planned);
  const next = days.filter((x) => x.date > today.date).slice(0, 2);
  return (
    <Card>
      <View style={styles.row}>
        <Text style={{ fontSize: 36 }}>{d.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.h3}>
            {Math.round(today.tMax)}° / {Math.round(today.tMin)}° · {d.text}
          </Text>
          <Text style={styles.small}>
            {city.name} · 💧 {today.rainPct}% · 💨 {Math.round(today.windKmh)} km/h
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          {next.map((x, i) => (
            <Text key={x.date} style={styles.small}>
              {i === 0 ? 'Amanhã' : 'Depois'} {describeCode(x.code).emoji} {Math.round(x.tMax)}°
            </Text>
          ))}
        </View>
      </View>
      <Text style={styles.body}>
        {tip.emoji} {tip.text}
      </Text>
      {state === 'error' ? <Text style={styles.small}>Previsão de {new Date(forecast!.fetchedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} (sem conexão para atualizar).</Text> : null}
    </Card>
  );
}
