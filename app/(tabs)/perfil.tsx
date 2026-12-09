import { Text, TextInput } from 'react-native';

import { confirmAction } from '@/components/ConfirmHost';

import { BigButton, Card, ComingSoon, Screen, SectionTitle, styles } from '@/components/ui';
import { colors, radius } from '@/lib/theme';
import { useStore } from '@/store/useStore';

export default function ProfileScreen() {
  const { profile, setProfileName, resetToSampleData, clearAllData } = useStore();

  return (
    <Screen title="Perfil">
      <Card>
        <Text style={styles.small}>Seu nome</Text>
        <TextInput
          value={profile.name}
          onChangeText={setProfileName}
          placeholder="Como quer ser chamado?"
          placeholderTextColor={colors.textMuted}
          style={{ color: colors.text, fontSize: 18, backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 12 }}
        />
      </Card>

      <SectionTitle>Dados</SectionTitle>
      <Card style={{ gap: 12 }}>
        <Text style={styles.muted}>
          O app começa com dados de exemplo para você explorar. Quando quiser começar de verdade, apague tudo.
        </Text>
        <BigButton
          label="Recarregar dados de exemplo"
          icon="refresh"
          color={colors.cardAlt}
          onPress={() => confirmAction('Recarregar exemplo?', 'Seus treinos atuais serão substituídos pelos dados de exemplo.', resetToSampleData)}
        />
        <BigButton
          label="Começar do zero"
          icon="trash"
          color={colors.danger}
          onPress={() => confirmAction('Começar do zero?', 'Todo o histórico, XP e moedas serão apagados. Isso não pode ser desfeito.', clearAllData)}
        />
      </Card>

      <ComingSoon
        stage="Etapa 7"
        items={['Metas da semana ("contrato comigo mesmo")', 'Notificações com personalidade', 'Personalizar avatar com moedas', 'Exportar CSV e backup']}
      />
    </Screen>
  );
}
