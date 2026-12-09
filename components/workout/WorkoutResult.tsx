import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { sessionSummary } from '@/lib/format';
import { RARITY } from '@/lib/achievements';
import { levelInfo, playerXp, xpForSession } from '@/lib/gamification';
import { colors, modalityInfo } from '@/lib/theme';
import type { FinishResult } from '@/store/useStore';
import { useStore } from '@/store/useStore';

import { CountUp } from '../rewards/CountUp';
import { LevelUpOverlay } from '../rewards/LevelUpOverlay';
import { BigButton, Card, ProgressBar, Screen, styles } from '../ui';

export function WorkoutResult({ result, title }: { result: FinishResult; title: string }) {
  const sessions = useStore((s) => s.sessions);
  const profile = useStore((s) => s.profile);
  const lvl = levelInfo(playerXp(sessions, profile));
  const leveledUp = lvl.level > result.levelBefore;
  const [showLevelUp, setShowLevelUp] = useState(leveledUp);
  const { session, records, completion, unlocks, missionsDone } = result;
  const info = modalityInfo[session.modality];
  const coins = Math.round(session.xp / 10);
  const baseXp = xpForSession(session);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Treino concluído!', headerBackVisible: false, gestureEnabled: false }} />
      {showLevelUp ? <LevelUpOverlay level={lvl.level} previousLevel={result.levelBefore} onClose={() => setShowLevelUp(false)} /> : null}

      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 16 }}>
        <Text style={{ fontSize: 72 }}>{leveledUp ? '🆙' : records.length ? '🏅' : completion ? '🎯' : '🏆'}</Text>
        <Text style={[styles.h1, { textAlign: 'center' }]}>
          {leveledUp ? `Subiu para o nível ${lvl.level}!` : records.length ? 'Novo recorde!' : completion ? 'Meta da semana batida!' : 'Missão cumprida!'}
        </Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          {title} · {sessionSummary(session)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <CountUp value={session.xp} prefix="+" style={{ ...styles.h1, color: colors.xp }} />
          <Text style={styles.small}>XP</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <CountUp value={coins} prefix="+" style={{ ...styles.h1, color: colors.gold }} />
          <Text style={styles.small}>moedas</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.h1, { color: info.color }]}>↑</Text>
          <Text style={[styles.small, { textAlign: 'center' }]}>{info.attribute}</Text>
        </Card>
      </View>

      {session.bonuses?.length ? (
        <Card>
          <Text style={styles.h3}>Como você ganhou {session.xp} XP</Text>
          <Row label="Treino" value={baseXp} />
          {session.bonuses.map((b, i) => (
            <Row key={i} label={b.label} value={b.xp} bonus />
          ))}
        </Card>
      ) : null}

      {records.length ? (
        <Card style={{ borderColor: colors.gold, backgroundColor: colors.gold + '14' }}>
          <Text style={[styles.h3, { color: colors.gold }]}>🏅 Recordes pessoais</Text>
          {records.map((r, i) => (
            <Text key={i} style={styles.body}>
              <Text style={{ fontWeight: '800' }}>{r.label}:</Text> {r.detail}
            </Text>
          ))}
        </Card>
      ) : null}

      {unlocks.length ? (
        <Card style={{ borderColor: colors.xp, backgroundColor: colors.xp + '14' }}>
          <Text style={[styles.h3, { color: colors.xp }]}>✨ Desbloqueado!</Text>
          {unlocks.map((u, i) => (
            <View key={i} style={[styles.row, { paddingVertical: 4 }]}>
              <Text style={{ fontSize: 30 }}>{u.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.body, { fontWeight: '800' }]}>{u.name}</Text>
                <Text style={[styles.small, u.rarity && { color: RARITY[u.rarity].color, fontWeight: '700' }]}>
                  {u.kind === 'medalha' ? `Medalha ${RARITY[u.rarity!].label.toLowerCase()}` : 'Habilidade de calistenia'}
                </Text>
              </View>
              <Text style={{ color: colors.xp, fontWeight: '800' }}>+{u.xp} XP</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {missionsDone.length ? (
        <Card style={{ borderColor: colors.success }}>
          <Text style={[styles.h3, { color: colors.success }]}>🎯 Missões cumpridas</Text>
          {missionsDone.map((m) => (
            <Text key={m.id} style={styles.body}>
              {m.emoji} {m.title} <Text style={{ color: colors.xp }}>· +{m.xp} XP</Text>
            </Text>
          ))}
          <Text style={styles.small}>Resgate as recompensas na tela inicial ou em Conquistas.</Text>
        </Card>
      ) : null}

      {completion ? (
        <Card style={{ borderColor: colors.fire, backgroundColor: colors.fire + '14' }}>
          <Text style={[styles.h3, { color: colors.fire }]}>🎯 Meta da semana batida!</Text>
          <Text style={styles.body}>🔥 Sequência: {completion.streakWeeks} {completion.streakWeeks === 1 ? 'semana' : 'semanas'}</Text>
          <Text style={styles.body}>🎁 Um baú está esperando na tela inicial.</Text>
          {completion.shieldEarned ? <Text style={styles.body}>🛡️ Você ganhou um escudo de sequência!</Text> : null}
        </Card>
      ) : null}

      {result.contractWon ? (
        <Card style={{ borderColor: colors.gold, backgroundColor: colors.gold + '14' }}>
          <Text style={[styles.h3, { color: colors.gold }]}>📜 Contrato cumprido!</Text>
          <Text style={styles.body}>
            Você fez os {result.contractWon.sessions} treinos prometidos e ganhou {result.contractWon.stake * 2} 🪙 (o dobro da aposta).
          </Text>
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

function Row({ label, value, bonus }: { label: string; value: number; bonus?: boolean }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between' }]}>
      <Text style={[styles.body, bonus && { color: colors.xp }]}>{bonus ? '✨ ' : ''}{label}</Text>
      <Text style={[styles.body, { fontWeight: '800', color: bonus ? colors.xp : colors.text }]}>+{value}</Text>
    </View>
  );
}
