import { Text, View } from 'react-native';

import { formatPace } from '@/lib/format';
import { colors, modalityInfo } from '@/lib/theme';
import { activeElapsedMs, type ActiveWorkout } from '@/lib/types';
import { useStore } from '@/store/useStore';

import { NumberField } from '../forms';
import { Card, styles } from '../ui';

/** Distância e métricas ao vivo; o cronômetro fica no cabeçalho do treino. */
export function ActiveCardio({ active, now }: { active: ActiveWorkout; now: number }) {
  const updateActive = useStore((s) => s.updateActive);
  const color = modalityInfo[active.modality].color;
  const minutes = activeElapsedMs(active, now) / 60000;

  let live = '';
  if (minutes < 1) live = '';
  else if (active.modality === 'corrida' && active.distanceKm) live = `Ritmo: ${formatPace(minutes, active.distanceKm)}`;
  else if (active.modality === 'ciclismo' && active.distanceKm) live = `Velocidade média: ${(active.distanceKm / (minutes / 60)).toFixed(1)} km/h`;
  else if (active.modality === 'natacao' && active.distanceM) live = `Ritmo: ${formatPace(minutes, active.distanceM / 100).replace('/km', '/100m')}`;

  return (
    <Card style={{ gap: 14 }}>
      <Text style={styles.small}>Ajuste a distância ao terminar. O tempo vem do cronômetro.</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {active.modality === 'natacao' ? (
          <NumberField label="Distância" suffix="m" value={active.distanceM} onChange={(v) => updateActive((a) => ({ ...a, distanceM: v }))} />
        ) : (
          <NumberField label="Distância" suffix="km" decimals value={active.distanceKm} onChange={(v) => updateActive((a) => ({ ...a, distanceKm: v }))} />
        )}
        {active.modality === 'ciclismo' ? (
          <NumberField label="Subida" suffix="m" value={active.elevationM} onChange={(v) => updateActive((a) => ({ ...a, elevationM: v }))} />
        ) : null}
      </View>
      {live ? (
        <>
          <Text style={[styles.h3, { color }]}>⚡ {live}</Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>Com o tempo atual, considerando a distância digitada.</Text>
        </>
      ) : (
        <Text style={styles.small}>O ritmo aparece depois do primeiro minuto.</Text>
      )}
    </Card>
  );
}
