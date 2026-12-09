import { Text, View } from 'react-native';

import { Card, ComingSoon, Screen, SectionTitle, styles } from '@/components/ui';
import { avatarForLevel, levelInfo, titleForLevel, totalXp } from '@/lib/gamification';
import { colors } from '@/lib/theme';
import { useStore } from '@/store/useStore';

const TITLE_STEPS = [1, 3, 6, 10, 15, 22];

export default function AchievementsScreen() {
  const sessions = useStore((s) => s.sessions);
  const level = levelInfo(totalXp(sessions)).level;

  return (
    <Screen title="Conquistas" subtitle="Sua jornada de herói">
      <SectionTitle>Evolução do avatar</SectionTitle>
      <Card>
        {TITLE_STEPS.map((lv) => {
          const unlocked = level >= lv;
          return (
            <View key={lv} style={[styles.row, { paddingVertical: 6, opacity: unlocked ? 1 : 0.4 }]}>
              <Text style={{ fontSize: 30 }}>{unlocked ? avatarForLevel(lv) : '🔒'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.h3, unlocked && { color: colors.xp }]}>{titleForLevel(lv)}</Text>
                <Text style={styles.small}>Nível {lv}</Text>
              </View>
              {unlocked ? <Text style={{ color: colors.success, fontWeight: '700' }}>Desbloqueado</Text> : null}
            </View>
          );
        })}
      </Card>

      <ComingSoon
        stage="Etapa 5"
        items={[
          'Medalhas raras, épicas e lendárias',
          'Chefão do mês com barra de vida',
          'Árvore de habilidades de calistenia (muscle-up, front lever, planche…)',
          'Títulos por modalidade: "Peixe Humano", "Mestre da Barra"…',
        ]}
      />
    </Screen>
  );
}
