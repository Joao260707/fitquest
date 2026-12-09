import { Text, View } from 'react-native';

import { avatarForLevel } from '@/lib/gamification';
import { shopItem } from '@/lib/shop';
import { colors } from '@/lib/theme';
import type { Profile } from '@/lib/types';

/** Avatar do jogador: personagem, moldura e fundo comprados na loja (ou o padrão do nível). */
export function Avatar({ profile, level, size = 72 }: { profile: Pick<Profile, 'avatar'>; level: number; size?: number }) {
  const face = shopItem(profile.avatar?.face)?.value ?? avatarForLevel(level);
  const frame = shopItem(profile.avatar?.frame)?.value ?? colors.primary;
  const bg = shopItem(profile.avatar?.bg)?.value ?? colors.primarySoft;
  const thick = profile.avatar?.frame === 'frame-lenda' ? 4 : profile.avatar?.frame ? 3 : 2;
  return (
    <View
      accessibilityLabel="Seu avatar"
      style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: thick, borderColor: frame }}>
      <Text style={{ fontSize: size * 0.53 }}>{face}</Text>
    </View>
  );
}
