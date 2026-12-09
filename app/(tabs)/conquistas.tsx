import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { Segmented } from '@/components/forms';
import { BossCard, MedalGrid, MissionList, SkillTreeView, TitleList } from '@/components/progress';
import { Card, Screen, SectionTitle, styles } from '@/components/ui';
import { bossFor } from '@/lib/bosses';
import { avatarForLevel, levelInfo, playerXp, titleForLevel, xpByModality } from '@/lib/gamification';
import { skillTree } from '@/lib/skilltree';
import { colors } from '@/lib/theme';
import { attributeLevels } from '@/lib/titles';
import { useStore } from '@/store/useStore';

type Tab = 'missoes' | 'chefao' | 'medalhas' | 'habilidades' | 'titulos';
const TABS: { value: Tab; label: string }[] = [
  { value: 'missoes', label: '🎯 Missões' },
  { value: 'chefao', label: '👹 Chefão' },
  { value: 'medalhas', label: '🏅 Medalhas' },
  { value: 'habilidades', label: '🌳 Habilidades' },
  { value: 'titulos', label: '👑 Títulos' },
];
const AVATAR_STEPS = [1, 3, 6, 10, 15, 22];

export default function AchievementsScreen() {
  const { aba } = useLocalSearchParams<{ aba?: Tab }>();
  const [tab, setTab] = useState<Tab>(aba ?? 'missoes');
  useEffect(() => {
    if (aba) setTab(aba);
  }, [aba]);

  const { sessions, profile, getMissions } = useStore();
  const level = levelInfo(playerXp(sessions, profile)).level;
  const attrLevel = useMemo(() => attributeLevels(xpByModality(sessions)), [sessions]);
  const tree = useMemo(() => skillTree(sessions), [sessions]);
  const boss = bossFor(new Date(), sessions, profile.bossesClaimed ?? []);
  const { daily, weekly } = getMissions();

  return (
    <Screen title="Conquistas" subtitle="Sua jornada de herói">
      <Segmented value={tab} onChange={setTab} options={TABS} />

      {tab === 'missoes' ? (
        <>
          <MissionList title="Missões de hoje" missions={daily} footer="Novas missões todo dia, de acordo com o treino planejado." />
          <MissionList title="Missões da semana" missions={weekly} footer="Renovam toda segunda-feira." />
        </>
      ) : null}

      {tab === 'chefao' ? (
        <>
          <BossCard boss={boss} />
          <Card>
            <Text style={styles.h3}>Como funciona</Text>
            <Text style={styles.muted}>• Todo mês aparece um chefão novo com {boss.hp} de vida.</Text>
            <Text style={styles.muted}>• Cada treino causa dano igual ao XP base dele. A modalidade fraqueza causa o dobro.</Text>
            <Text style={styles.muted}>• Derrote-o antes do mês acabar para coletar o espólio e ganhar medalhas de caçador.</Text>
            <Text style={styles.small}>Chefões derrotados: {(profile.bossesClaimed ?? []).length}</Text>
          </Card>
        </>
      ) : null}

      {tab === 'medalhas' ? <MedalGrid unlocked={profile.achievements ?? []} /> : null}

      {tab === 'habilidades' ? (
        <>
          <Text style={styles.muted}>Progressões da calistenia. Cada nó é liberado pela sua melhor série registrada num treino.</Text>
          <SkillTreeView tree={tree} />
        </>
      ) : null}

      {tab === 'titulos' ? (
        <>
          <TitleList attrLevel={attrLevel} level={level} />
          <SectionTitle>Evolução do avatar</SectionTitle>
          <Card>
            {AVATAR_STEPS.map((lv) => {
              const unlocked = level >= lv;
              return (
                <View key={lv} style={[styles.row, { paddingVertical: 6, opacity: unlocked ? 1 : 0.4 }]}>
                  <Text style={{ fontSize: 30 }}>{unlocked ? avatarForLevel(lv) : '🔒'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.h3, unlocked && { color: colors.xp }]}>{titleForLevel(lv)}</Text>
                    <Text style={styles.small}>Nível {lv}</Text>
                  </View>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
