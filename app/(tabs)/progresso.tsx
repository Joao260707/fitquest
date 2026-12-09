import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { BodyView } from '@/components/body';
import { BarChart, HeatLegend, Heatmap, LineChart, RadarChart } from '@/components/charts';
import { Segmented } from '@/components/forms';
import { Card, ModalityIcon, Pill, Screen, SectionTitle, styles } from '@/components/ui';
import { addDays, formatShortDate, toISODate } from '@/lib/dates';
import { sessionSummary } from '@/lib/format';
import { xpByModality } from '@/lib/gamification';
import { km, sum, swimM, tonnage } from '@/lib/metrics';
import {
  CARDIO_METRIC,
  type CardioMetric,
  cardioSeries,
  chartableExercises,
  type ExerciseMetric,
  exerciseSeries,
  formatMinSec,
  type HeatDay,
  heatmap,
  personalRecords,
  shortDay,
  weeklyTotals,
  yearSummary,
} from '@/lib/stats';
import { colors, modalityInfo } from '@/lib/theme';
import { attributeLevels } from '@/lib/titles';
import { type Modality, MODALITIES } from '@/lib/types';
import { useStore } from '@/store/useStore';

type Tab = 'resumo' | 'graficos' | 'recordes' | 'corpo';
const TABS: { value: Tab; label: string }[] = [
  { value: 'resumo', label: '📊 Resumo' },
  { value: 'graficos', label: '📈 Gráficos' },
  { value: 'recordes', label: '🏆 Recordes' },
  { value: 'corpo', label: '📏 Corpo' },
];

const num = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d).replace('.', ',');

export default function ProgressScreen() {
  const { aba } = useLocalSearchParams<{ aba?: Tab }>();
  const [tab, setTab] = useState<Tab>(aba ?? 'resumo');
  useEffect(() => {
    if (aba) setTab(aba);
  }, [aba]);

  return (
    <Screen title="Progresso" subtitle="Tudo o que você já conquistou">
      <Segmented options={TABS} value={tab} onChange={setTab} />
      {tab === 'resumo' ? <Summary /> : null}
      {tab === 'graficos' ? <Charts /> : null}
      {tab === 'recordes' ? <Records /> : null}
      {tab === 'corpo' ? <BodyView /> : null}
    </Screen>
  );
}

// ---------- Resumo ----------

function Summary() {
  const sessions = useStore((s) => s.sessions);
  const cols = useMemo(() => heatmap(sessions), [sessions]);
  const year = yearSummary(cols);
  const [day, setDay] = useState<HeatDay | null>(null);
  const weeks = useMemo(() => weeklyTotals(sessions), [sessions]);
  const levels = useMemo(() => attributeLevels(xpByModality(sessions)), [sessions]);
  const maxLevel = Math.max(5, ...Object.values(levels));

  const stats = [
    { label: 'Treinos', value: String(sessions.length) },
    { label: 'Horas treinando', value: num(sum(sessions.map((s) => s.durationMin)) / 60) },
    { label: 'km corridos', value: num(km(sessions, 'corrida')) },
    { label: 'km pedalados', value: num(km(sessions, 'ciclismo'), 0) },
    { label: 'km nadados', value: num(swimM(sessions) / 1000) },
    { label: 'toneladas levantadas', value: num(sum(sessions.map(tonnage)) / 1000) },
  ];
  const countBy = (m: Modality) => sessions.filter((s) => s.modality === m).length;
  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const daySessions = day ? sessions.filter((s) => toISODate(new Date(s.date)) === day.date) : [];

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {stats.map((s) => (
          <Card key={s.label} style={{ width: '47%', flexGrow: 1 }}>
            <Text style={styles.h1}>{s.value}</Text>
            <Text style={styles.small}>{s.label}</Text>
          </Card>
        ))}
      </View>

      <SectionTitle>📅 Seu ano</SectionTitle>
      <Card>
        <Text style={styles.body}>
          <Text style={{ fontWeight: '800' }}>{year.days} dias</Text> treinados no último ano · {num(year.minutes / 60, 0)} h
        </Text>
        <Heatmap cols={cols} onSelect={setDay} selected={day?.date} />
        <HeatLegend />
        <Text style={styles.small}>
          {day
            ? `${formatShortDate(day.date)}: ${day.count ? `${day.minutes} min · ${daySessions.map((s) => modalityInfo[s.modality].emoji + ' ' + modalityInfo[s.modality].label).join(', ')}` : 'descanso'}`
            : 'Toque num dia para ver o que você treinou. Cor mais forte = mais minutos (até 30, 60, 90 ou mais).'}
        </Text>
      </Card>

      <SectionTitle>⏱️ Minutos por semana</SectionTitle>
      <Card>
        <BarChart
          bars={weeks.map((w) => ({
            label: shortDay(w.week),
            value: w.minutes,
            title: `Semana de ${shortDay(w.week)}`,
            lines: [`${w.minutes} min · ${w.sessions} ${w.sessions === 1 ? 'treino' : 'treinos'}`],
          }))}
          format={(v) => String(Math.round(v))}
        />
        <Text style={styles.small}>Últimas 12 semanas. Toque numa barra para ver o detalhe.</Text>
      </Card>

      <SectionTitle>🕸️ Atributos</SectionTitle>
      <Card>
        <RadarChart axes={MODALITIES.map((m) => ({ label: modalityInfo[m].attribute, emoji: modalityInfo[m].emoji, value: levels[m] }))} max={maxLevel} />
        <Text style={[styles.small, { textAlign: 'center' }]}>Nível de cada atributo. Treine o mais fraco para equilibrar o desenho.</Text>
      </Card>

      <SectionTitle>Por modalidade</SectionTitle>
      <Card>
        {MODALITIES.map((m) => (
          <View key={m} style={[styles.row, { paddingVertical: 4 }]}>
            <ModalityIcon modality={m} size={34} />
            <Text style={[styles.body, { flex: 1 }]}>{modalityInfo[m].label}</Text>
            <Text style={styles.h3}>{countBy(m)} treinos</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>Últimos treinos</SectionTitle>
      <Card>
        {recent.length === 0 ? <Text style={styles.muted}>Nenhum treino ainda. Bora começar!</Text> : null}
        {recent.map((s) => (
          <View key={s.id} style={[styles.row, { paddingVertical: 4 }]}>
            <ModalityIcon modality={s.modality} size={34} />
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{modalityInfo[s.modality].label}</Text>
              <Text style={styles.small}>
                {formatShortDate(s.date)} · {sessionSummary(s)}
              </Text>
            </View>
            <Text style={{ color: colors.xp, fontWeight: '800' }}>+{s.xp} XP</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

// ---------- Gráficos ----------

type Kind = 'forca' | 'cardio';
const CARDIO_OPTIONS: { id: string; modality: Modality; metric: CardioMetric; label: string }[] = [
  { id: 'run-pace', modality: 'corrida', metric: 'ritmo', label: '🏃 Ritmo' },
  { id: 'run-dist', modality: 'corrida', metric: 'distancia', label: '🏃 Distância' },
  { id: 'bike-speed', modality: 'ciclismo', metric: 'velocidade', label: '🚴 Velocidade' },
  { id: 'bike-dist', modality: 'ciclismo', metric: 'distancia', label: '🚴 Distância' },
  { id: 'swim-pace', modality: 'natacao', metric: 'ritmo100', label: '🏊 Ritmo' },
  { id: 'swim-dist', modality: 'natacao', metric: 'distancia', label: '🏊 Distância' },
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: active ? colors.primarySoft : colors.cardAlt, borderWidth: 1, borderColor: active ? colors.primary : colors.border }}>
      <Text style={{ color: colors.text, fontWeight: active ? '800' : '600' }}>{label}</Text>
    </Pressable>
  );
}

function Trend({ first, last, format, lowerIsBetter }: { first: { date: string; value: number }; last: { date: string; value: number }; format: (v: number) => string; lowerIsBetter?: boolean }) {
  const diff = last.value - first.value;
  const better = lowerIsBetter ? diff < 0 : diff > 0;
  const word = diff === 0 ? 'igual' : better ? 'melhorou' : 'caiu';
  return (
    <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
      <View>
        <Text style={styles.small}>Último</Text>
        <Text style={styles.h1}>{format(last.value)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.small}>desde {shortDay(first.date)}</Text>
        <Text style={[styles.h3, { color: diff === 0 ? colors.textMuted : better ? colors.success : colors.fire }]}>
          {diff === 0 ? '=' : better ? '▲' : '▼'} {format(Math.abs(diff))}
        </Text>
        <Text style={styles.small}>{word}</Text>
      </View>
    </View>
  );
}

function Charts() {
  const { sessions, exercises } = useStore();
  const [kind, setKind] = useState<Kind>('forca');
  const list = useMemo(() => chartableExercises(sessions, exercises), [sessions, exercises]);
  const [exId, setExId] = useState<string | undefined>(list[0]?.exercise.id);
  const [loadMetric, setLoadMetric] = useState<'carga' | '1rm'>('carga');
  const [cardioId, setCardioId] = useState('run-pace');
  const weeks = useMemo(() => weeklyTotals(sessions), [sessions]);

  const chosen = list.find((x) => x.exercise.id === exId) ?? list[0];
  const metric: ExerciseMetric | undefined = chosen ? (chosen.metric === 'carga' ? loadMetric : chosen.metric) : undefined;
  const exPoints = chosen && metric ? exerciseSeries(sessions, chosen.exercise.id, metric) : [];
  const exFormat = (v: number) => (metric === 'tempo' ? `${num(v, 0)} s` : metric === 'reps' ? `${num(v, 0)} reps` : `${num(v)} kg`);

  const cardio = CARDIO_OPTIONS.find((c) => c.id === cardioId)!;
  const cPoints = cardioSeries(sessions, cardio.modality, cardio.metric);
  const cInfo = CARDIO_METRIC[cardio.metric];
  const cFormat = (v: number) =>
    cardio.metric === 'ritmo' || cardio.metric === 'ritmo100' ? formatMinSec(v) : cardio.metric === 'velocidade' ? `${num(v)} km/h` : `${num(v)} km`;
  const tonWeeks = weeks.map((w) => ({
    label: shortDay(w.week),
    value: Math.round(w.tonnage),
    title: `Semana de ${shortDay(w.week)}`,
    lines: [`${num(w.tonnage / 1000)} t levantadas`],
  }));

  return (
    <View style={{ gap: 12 }}>
      <Segmented
        options={[
          { value: 'forca', label: '💪 Força' },
          { value: 'cardio', label: '❤️ Cardio' },
        ]}
        value={kind}
        onChange={setKind}
      />

      {kind === 'forca' ? (
        <>
          {list.length === 0 ? (
            <Card>
              <Text style={styles.muted}>Registre o mesmo exercício pelo menos 2 vezes para ver a evolução.</Text>
            </Card>
          ) : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {list.map((x) => (
                  <Chip key={x.exercise.id} label={x.exercise.name} active={x.exercise.id === chosen?.exercise.id} onPress={() => setExId(x.exercise.id)} />
                ))}
              </ScrollView>
              <Card>
                <Text style={styles.h3}>
                  {chosen!.exercise.name} · {metric === 'carga' ? 'carga máxima' : metric === '1rm' ? '1RM estimado' : metric === 'tempo' ? 'maior tempo' : 'mais repetições'}
                </Text>
                {chosen!.metric === 'carga' ? (
                  <Segmented
                    options={[
                      { value: 'carga', label: 'Carga máxima' },
                      { value: '1rm', label: '1RM estimado' },
                    ]}
                    value={loadMetric}
                    onChange={setLoadMetric}
                  />
                ) : null}
                {exPoints.length >= 2 ? <Trend first={exPoints[0]} last={exPoints[exPoints.length - 1]} format={exFormat} /> : null}
                <LineChart points={exPoints} format={exFormat} color={modalityInfo[chosen!.exercise.modality].color} />
                {metric === '1rm' ? <Text style={styles.small}>1RM = carga que você levantaria 1 vez, estimada pela fórmula de Epley a partir da sua melhor série.</Text> : null}
              </Card>
            </>
          )}
          <Card>
            <Text style={styles.h3}>🏋️ Volume semanal (tonelagem)</Text>
            <BarChart bars={tonWeeks} format={(v) => (v >= 1000 ? `${num(v / 1000)}t` : String(v))} color={modalityInfo.musculacao.color} />
            <Text style={styles.small}>Soma de carga × repetições de cada semana.</Text>
          </Card>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CARDIO_OPTIONS.map((c) => (
              <Chip key={c.id} label={c.label} active={c.id === cardioId} onPress={() => setCardioId(c.id)} />
            ))}
          </View>
          <Card>
            <Text style={styles.h3}>
              {cardio.metric === 'distancia' ? `Distância · ${modalityInfo[cardio.modality].label}` : cInfo.label} ({cardio.metric === 'distancia' ? 'km' : cInfo.unit})
            </Text>
            {cPoints.length >= 2 ? <Trend first={cPoints[0]} last={cPoints[cPoints.length - 1]} format={cFormat} lowerIsBetter={cInfo.lowerIsBetter} /> : null}
            <LineChart points={cPoints} format={cFormat} color={modalityInfo[cardio.modality].color} invert={cInfo.lowerIsBetter} />
            {cInfo.lowerIsBetter ? <Text style={styles.small}>Menor é mais rápido: o eixo está invertido, então a linha sobe quando você melhora.</Text> : null}
          </Card>
        </>
      )}
    </View>
  );
}

// ---------- Recordes ----------

function Records() {
  const { sessions, exercises } = useStore();
  const prs = useMemo(() => personalRecords(sessions, exercises), [sessions, exercises]);
  const recent = toISODate(addDays(new Date(), -7));

  return (
    <View style={{ gap: 12 }}>
      <Card style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 40 }}>🏆</Text>
        <Text style={styles.h2}>{prs.length} recordes pessoais</Text>
        <Text style={styles.small}>Suas melhores marcas em cada exercício e modalidade.</Text>
      </Card>
      {MODALITIES.map((m) => {
        const list = prs.filter((p) => p.modality === m);
        if (list.length === 0) return null;
        return (
          <Card key={m}>
            <View style={styles.row}>
              <ModalityIcon modality={m} size={34} />
              <Text style={styles.h3}>{modalityInfo[m].label}</Text>
            </View>
            {list.map((p) => (
              <View key={p.id} style={[styles.row, { paddingVertical: 4, alignItems: 'flex-start' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.body}>{p.label}</Text>
                  <Text style={styles.small}>{formatShortDate(p.date)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2, maxWidth: '55%' }}>
                  <Text style={[styles.body, { fontWeight: '800', textAlign: 'right' }]}>{p.value}</Text>
                  {p.date >= recent ? <Pill label="NOVO" color={colors.gold} /> : null}
                </View>
              </View>
            ))}
          </Card>
        );
      })}
    </View>
  );
}
