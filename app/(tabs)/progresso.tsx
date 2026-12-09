import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, ComingSoon, ModalityIcon, Screen, SectionTitle, styles } from '@/components/ui';
import { formatShortDate } from '@/lib/dates';
import { sessionSummary } from '@/lib/format';
import { modalityInfo } from '@/lib/theme';
import { MODALITIES } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function ProgressScreen() {
  const sessions = useStore((s) => s.sessions);

  const totals = useMemo(() => {
    const runKm = sessions.filter((s) => s.modality === 'corrida').reduce((a, s) => a + (s.distanceKm ?? 0), 0);
    const bikeKm = sessions.filter((s) => s.modality === 'ciclismo').reduce((a, s) => a + (s.distanceKm ?? 0), 0);
    const swimM = sessions.filter((s) => s.modality === 'natacao').reduce((a, s) => a + (s.distanceM ?? 0), 0);
    const tonnage = sessions
      .filter((s) => s.modality === 'musculacao')
      .flatMap((s) => s.sets ?? [])
      .reduce((a, set) => a + (set.weightKg ?? 0) * (set.reps ?? 0), 0);
    const minutes = sessions.reduce((a, s) => a + s.durationMin, 0);
    return { runKm, bikeKm, swimM, tonnage, minutes };
  }, [sessions]);

  const countBy = useMemo(() => {
    const r: Record<string, number> = {};
    for (const s of sessions) r[s.modality] = (r[s.modality] ?? 0) + 1;
    return r;
  }, [sessions]);

  const recent = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);

  const stats = [
    { label: 'Treinos', value: String(sessions.length) },
    { label: 'Horas treinando', value: (totals.minutes / 60).toFixed(1) },
    { label: 'km corridos', value: totals.runKm.toFixed(1) },
    { label: 'km pedalados', value: totals.bikeKm.toFixed(0) },
    { label: 'km nadados', value: (totals.swimM / 1000).toFixed(1) },
    { label: 'toneladas levantadas', value: (totals.tonnage / 1000).toFixed(1) },
  ];

  return (
    <Screen title="Progresso" subtitle="Tudo o que você já conquistou">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {stats.map((s) => (
          <Card key={s.label} style={{ width: '47%', flexGrow: 1 }}>
            <Text style={styles.h1}>{s.value}</Text>
            <Text style={styles.small}>{s.label}</Text>
          </Card>
        ))}
      </View>

      <SectionTitle>Por modalidade</SectionTitle>
      <Card>
        {MODALITIES.map((m) => (
          <View key={m} style={[styles.row, { paddingVertical: 4 }]}>
            <ModalityIcon modality={m} size={34} />
            <Text style={[styles.body, { flex: 1 }]}>{modalityInfo[m].label}</Text>
            <Text style={[styles.h3, { color: modalityInfo[m].color }]}>{countBy[m] ?? 0}</Text>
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
            <Text style={{ color: '#A78BFA', fontWeight: '800' }}>+{s.xp} XP</Text>
          </View>
        ))}
      </Card>

      <ComingSoon
        stage="Etapa 6"
        items={[
          'Gráficos de carga, 1RM estimado e ritmo',
          'Radar dos 5 atributos',
          'Mural de recordes pessoais (PRs)',
          'Mapa de calor do ano',
          'Fotos e medidas corporais',
        ]}
      />
    </Screen>
  );
}
