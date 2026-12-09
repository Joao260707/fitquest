import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { SmallButton } from '@/components/forms';
import { BigButton, Card, ModalityIcon, Screen, SectionTitle, styles } from '@/components/ui';
import { workoutSummary } from '@/lib/format';
import { colors, modalityInfo } from '@/lib/theme';
import { MODALITIES } from '@/lib/types';
import { useStore } from '@/store/useStore';

export default function WorkoutsScreen() {
  const { workouts, exercises } = useStore();

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Meus treinos' }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <BigButton label="Novo treino" icon="add" onPress={() => router.push('/treinos/editar')} />
        </View>
      </View>
      <SmallButton label="Biblioteca de exercícios" icon="book-outline" onPress={() => router.push('/exercicios')} />

      {MODALITIES.map((m) => {
        const list = workouts.filter((w) => w.modality === m);
        if (list.length === 0) return null;
        return (
          <View key={m} style={{ gap: 8 }}>
            <SectionTitle>
              {modalityInfo[m].emoji} {modalityInfo[m].label}
            </SectionTitle>
            {list.map((w) => (
              <Pressable key={w.id} onPress={() => router.push({ pathname: '/treinos/editar', params: { id: w.id } })} accessibilityRole="button">
                <Card>
                  <View style={styles.row}>
                    <ModalityIcon modality={w.modality} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.h3}>{w.name}</Text>
                      <Text style={styles.small}>{workoutSummary(w, exercises)}</Text>
                    </View>
                    <Ionicons name="create-outline" size={22} color={colors.textMuted} />
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}
