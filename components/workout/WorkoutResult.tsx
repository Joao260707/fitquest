import { router, Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { levelInfo, totalXp } from '@/lib/gamification';
import { sessionSummary } from '@/lib/format';
import { colors, modalityInfo } from '@/lib/theme';
import type { FinishResult } from '@/store/useStore';
import { useStore } from '@/store/useStore';

import { BigButton, Card, ProgressBar, Screen, styles } from '../ui';

export function WorkoutResult({ result, title }: { result: FinishResult; title: string }) {
  const sessions = useStore((s) => s.sessions);
  const lvl = levelInfo(totalXp(sessions));
  const leveledUp = lvl.level > result.levelBefore;
  const info = modalityInfo[result.session.modality];
  const coins = Math.round(result.session.xp / 10);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Treino concluído!', headerBackVisible: false, gestureEnabled: false }} />
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
        <Text style={{ fontSize: 72 }}>{leveledUp ? '🆙' : result.records.length ? '🏅' : '🏆'}</Text>
        <Text style={[styles.h1, { textAlign: 'center' }]}>{leveledUp ? `Subiu para o nível ${lvl.level}!` : result.records.length ? 'Novo recorde!' : 'Missão cumprida!'}</Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          {title} · {sessionSummary(result.session)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.h1, { color: colors.xp }]}>+{result.session.xp}</Text>
          <Text style={styles.small}>XP</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.h1, { color: colors.gold }]}>+{coins}</Text>
          <Text style={styles.small}>moedas</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.h1, { color: info.color }]}>↑</Text>
          <Text style={[styles.small, { textAlign: 'center' }]}>{info.attribute}</Text>
        </Card>
      </View>

      {result.records.length ? (
        <Card style={{ borderColor: colors.gold, backgroundColor: colors.gold + '14' }}>
          <Text style={[styles.h3, { color: colors.gold }]}>🏅 Recordes pessoais</Text>
          {result.records.map((r, i) => (
            <Text key={i} style={styles.body}>
              <Text style={{ fontWeight: '800' }}>{r.label}:</Text> {r.detail}
            </Text>
          ))}
        </Card>
      ) : null}

      <Card>
        <Text style={styles.h3}>Nível {lvl.level}</Text>
        <ProgressBar progress={lvl.progress} color={colors.xp} />
        <Text style={styles.small}>
          {lvl.current} / {lvl.needed} XP
        </Text>
      </Card>
      <BigButton label="Voltar ao início" icon="home" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}
