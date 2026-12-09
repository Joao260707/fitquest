import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { ACHIEVEMENTS, RARITY } from '@/lib/achievements';
import { BOSS_REWARD, type BossState } from '@/lib/bosses';
import type { Mission } from '@/lib/missions';
import { BRANCHES, type SkillProgress } from '@/lib/skilltree';
import { colors, modalityInfo, radius } from '@/lib/theme';
import { TITLES } from '@/lib/titles';
import type { Modality } from '@/lib/types';
import { useStore } from '@/store/useStore';

import { Sheet } from './forms';
import { Card, ProgressBar, styles } from './ui';

const haptic = () => Platform.OS !== 'web' && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

// ---------- Missões ----------

export function MissionRow({ m }: { m: Mission }) {
  const { claimMission, toggleManualMission } = useStore();
  const [justClaimed, setJustClaimed] = useState<{ xp: number; coins: number } | null>(null);
  const pct = Math.min(1, m.value / m.target);
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

  const claim = () => {
    const r = claimMission(m.id);
    if (r) {
      haptic();
      setJustClaimed(r);
    }
  };

  return (
    <View style={[styles.row, { paddingVertical: 6, opacity: m.claimed ? 0.55 : 1 }]}>
      <Text style={{ fontSize: 26, width: 34, textAlign: 'center' }}>{m.claimed ? '✅' : m.emoji}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.body, { fontWeight: '600' }, m.claimed && { textDecorationLine: 'line-through' }]}>{m.title}</Text>
        {m.manual ? (
          <Text style={styles.small}>Marque quando fizer</Text>
        ) : (
          <>
            <ProgressBar progress={pct} color={m.done ? colors.success : colors.primary} height={6} />
            <Text style={styles.small}>
              {fmt(Math.min(m.value, m.target))}/{fmt(m.target)} {m.unit}
            </Text>
          </>
        )}
        {justClaimed ? <Text style={{ color: colors.success, fontWeight: '700' }}>+{justClaimed.xp} XP · +{justClaimed.coins} 🪙</Text> : null}
      </View>
      {m.claimed ? null : m.done ? (
        <Pressable onPress={claim} accessibilityRole="button" accessibilityLabel={`Resgatar ${m.title}`} style={({ pressed }) => ({ backgroundColor: colors.success, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, opacity: pressed ? 0.8 : 1 })}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>Resgatar</Text>
          <Text style={{ color: '#fff', fontSize: 11, textAlign: 'center' }}>+{m.xp} XP</Text>
        </Pressable>
      ) : m.manual ? (
        <Pressable onPress={() => toggleManualMission(m.id)} accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Marcar ${m.title}`} style={{ width: 48, height: 48, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="checkmark" size={24} color={colors.textMuted} />
        </Pressable>
      ) : (
        <Text style={[styles.small, { color: colors.xp, fontWeight: '700' }]}>+{m.xp} XP</Text>
      )}
    </View>
  );
}

export function MissionList({ title, missions, footer }: { title: string; missions: Mission[]; footer?: string }) {
  const done = missions.filter((m) => m.claimed).length;
  return (
    <Card>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={styles.h3}>{title}</Text>
        <Text style={styles.small}>
          {done}/{missions.length} resgatadas
        </Text>
      </View>
      {missions.map((m) => (
        <MissionRow key={m.id} m={m} />
      ))}
      {footer ? <Text style={styles.small}>{footer}</Text> : null}
    </Card>
  );
}

// ---------- Chefão ----------

export function BossCard({ boss, compact, onPress }: { boss: BossState; compact?: boolean; onPress?: () => void }) {
  const claimBoss = useStore((s) => s.claimBoss);
  const reduced = useReducedMotion();
  const shake = useSharedValue(0);
  const [claimed, setClaimed] = useState(false);
  const left = boss.hp - boss.damage;
  const weak = modalityInfo[boss.weakness as Modality];
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const hit = () => {
    if (reduced || boss.defeated) return;
    shake.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(0, { duration: 50 }));
  };

  const content = (
    <Card style={{ borderColor: boss.defeated ? colors.gold : colors.danger + '88', backgroundColor: boss.defeated ? colors.gold + '14' : colors.card }}>
      <View style={styles.row}>
        {onPress ? (
          <Text style={{ fontSize: 44, opacity: boss.defeated ? 0.5 : 1 }}>{boss.defeated ? '💀' : boss.emoji}</Text>
        ) : (
          <Pressable onPress={hit} accessibilityLabel={`Bater no chefão ${boss.name}`}>
            <Animated.Text style={[{ fontSize: compact ? 44 : 72, opacity: boss.defeated ? 0.5 : 1 }, style]}>{boss.defeated ? '💀' : boss.emoji}</Animated.Text>
          </Pressable>
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.small}>Chefão do mês</Text>
          <Text style={[styles.h3, { color: boss.defeated ? colors.gold : colors.text }]}>{boss.name}</Text>
          <Text style={[styles.small, { color: weak.color }]}>
            Fraqueza: {weak.emoji} {weak.label} (dano ×2)
          </Text>
        </View>
      </View>
      <ProgressBar progress={left / boss.hp} color={colors.danger} height={compact ? 10 : 14} />
      <Text style={styles.small}>{boss.defeated ? 'Derrotado! 🎉' : `❤️ ${left} / ${boss.hp} de vida · cada treino causa dano igual ao seu XP base`}</Text>
      {!compact && !boss.defeated ? <Text style={[styles.muted, { fontStyle: 'italic' }]}>{boss.lore}</Text> : null}
      {boss.defeated && !boss.claimed && onPress ? <Text style={{ color: colors.gold, fontWeight: '800' }}>🏆 Toque para coletar o espólio ›</Text> : null}
      {boss.defeated && !boss.claimed && !claimed && !onPress ? (
        <Pressable
          onPress={() => {
            if (claimBoss()) {
              haptic();
              setClaimed(true);
            }
          }}
          accessibilityRole="button"
          style={{ backgroundColor: colors.gold, borderRadius: radius.md, padding: 14, alignItems: 'center' }}>
          <Text style={{ color: '#1a1300', fontWeight: '900', fontSize: 16 }}>
            Coletar espólio: +{BOSS_REWARD.xp} XP · +{BOSS_REWARD.coins} 🪙
          </Text>
        </Pressable>
      ) : null}
      {boss.claimed || claimed ? <Text style={{ color: colors.gold, fontWeight: '700' }}>🏆 Espólio coletado. Novo chefão no mês que vem!</Text> : null}
    </Card>
  );

  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button">
      {content}
    </Pressable>
  ) : (
    content
  );
}

// ---------- Medalhas ----------

export function MedalGrid({ unlocked }: { unlocked: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const sel = ACHIEVEMENTS.find((a) => a.id === open);
  const has = new Set(unlocked);
  return (
    <>
      <Text style={styles.muted}>
        {ACHIEVEMENTS.filter((a) => has.has(a.id)).length} de {ACHIEVEMENTS.length} medalhas
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {ACHIEVEMENTS.map((a) => {
          const got = has.has(a.id);
          const r = RARITY[a.rarity];
          return (
            <Pressable
              key={a.id}
              onPress={() => setOpen(a.id)}
              accessibilityRole="button"
              accessibilityLabel={`${a.name}, ${r.label}, ${got ? 'conquistada' : 'bloqueada'}`}
              style={{ width: '30.5%', flexGrow: 1, aspectRatio: 0.9, borderRadius: radius.lg, borderWidth: 2, borderColor: got ? r.color : colors.border, backgroundColor: got ? r.color + '1f' : colors.card, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 4 }}>
              <Text style={{ fontSize: 34, opacity: got ? 1 : 0.25 }}>{got ? a.emoji : '🔒'}</Text>
              <Text style={{ color: got ? colors.text : colors.textMuted, fontSize: 12, fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>
                {a.name}
              </Text>
              <Text style={{ color: r.color, fontSize: 10, fontWeight: '800' }}>{r.label.toUpperCase()}</Text>
            </Pressable>
          );
        })}
      </View>
      <Sheet visible={!!sel} title={sel?.name ?? ''} onClose={() => setOpen(null)}>
        {sel ? (
          <View style={{ alignItems: 'center', gap: 8, paddingBottom: 8 }}>
            <Text style={{ fontSize: 72, opacity: has.has(sel.id) ? 1 : 0.3 }}>{sel.emoji}</Text>
            <Text style={{ color: RARITY[sel.rarity].color, fontWeight: '900' }}>{RARITY[sel.rarity].label.toUpperCase()}</Text>
            <Text style={[styles.body, { textAlign: 'center' }]}>{sel.description}</Text>
            <Text style={styles.small}>
              Recompensa: +{RARITY[sel.rarity].xp} XP · +{RARITY[sel.rarity].coins} 🪙
            </Text>
            <Text style={{ color: has.has(sel.id) ? colors.success : colors.textMuted, fontWeight: '700' }}>{has.has(sel.id) ? '✅ Conquistada' : '🔒 Ainda não'}</Text>
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

// ---------- Árvore de habilidades ----------

const STATUS_STYLE = {
  feito: { border: colors.success, bg: colors.success + '22', text: colors.text },
  disponivel: { border: colors.gold, bg: colors.card, text: colors.text },
  bloqueado: { border: colors.border, bg: colors.bg, text: colors.textMuted },
};

export function SkillTreeView({ tree }: { tree: SkillProgress[] }) {
  const [open, setOpen] = useState<SkillProgress | null>(null);
  const exercises = useStore((s) => s.exercises);
  const depth = (n: SkillProgress): number => (n.parent ? 1 + depth(tree.find((x) => x.id === n.parent)!) : 0);

  return (
    <>
      <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
        {[['feito', 'Feito'], ['disponivel', 'Próximo desafio'], ['bloqueado', 'Bloqueado']].map(([k, label]) => (
          <View key={k} style={[styles.row, { gap: 6 }]}>
            <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: STATUS_STYLE[k as keyof typeof STATUS_STYLE].border }} />
            <Text style={styles.small}>{label}</Text>
          </View>
        ))}
      </View>
      {BRANCHES.map((b) => {
        const nodes = tree.filter((n) => n.branch === b.id);
        const done = nodes.filter((n) => n.status === 'feito').length;
        return (
          <Card key={b.id}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={styles.h3}>{b.label}</Text>
              <Text style={styles.small}>
                {done}/{nodes.length}
              </Text>
            </View>
            {nodes.map((n) => {
              const st = STATUS_STYLE[n.status];
              return (
                <View key={n.id} style={{ flexDirection: 'row', alignItems: 'stretch', marginLeft: depth(n) * 14 }}>
                  {n.parent ? <View style={{ width: 2, backgroundColor: n.status === 'bloqueado' ? colors.border : colors.success, marginRight: 10, marginLeft: 6 }} /> : null}
                  <Pressable
                    onPress={() => setOpen(n)}
                    accessibilityRole="button"
                    accessibilityLabel={`${n.name}, ${n.status === 'feito' ? 'feito' : n.status === 'disponivel' ? 'próximo desafio' : 'bloqueado'}`}
                    style={[styles.row, { flex: 1, marginVertical: 4, padding: 10, borderRadius: radius.md, borderWidth: 2, borderColor: st.border, backgroundColor: st.bg, gap: 10 }]}>
                    <Text style={{ fontSize: 24, opacity: n.status === 'bloqueado' ? 0.35 : 1 }}>{n.status === 'bloqueado' ? '🔒' : n.emoji}</Text>
                    <Text style={{ flex: 1, color: st.text, fontWeight: '700' }}>{n.name}</Text>
                    {n.status === 'feito' ? <Ionicons name="checkmark-circle" size={22} color={colors.success} /> : null}
                    {n.status === 'disponivel' ? (
                      <Text style={[styles.small, { color: colors.gold }]}>
                        {n.best}/{n.sec ?? n.reps}
                        {n.sec ? 's' : ''}
                      </Text>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </Card>
        );
      })}
      <Sheet visible={!!open} title={open?.name ?? ''} onClose={() => setOpen(null)}>
        {open ? (
          <View style={{ gap: 10, paddingBottom: 8 }}>
            <Text style={{ fontSize: 56, textAlign: 'center' }}>{open.emoji}</Text>
            <Text style={styles.body}>
              🎯 Meta: {open.sec ? `${open.sec}s` : `${open.reps} ${open.reps === 1 ? 'repetição' : 'repetições'}`} de {exercises.find((e) => e.id === open.exerciseId)?.name ?? open.exerciseId} numa série.
            </Text>
            <Text style={styles.body}>
              📈 Seu melhor: {open.best}
              {open.sec ? 's' : ' reps'}
            </Text>
            <Text style={styles.body}>💡 {open.tip}</Text>
            {open.status === 'bloqueado' ? <Text style={styles.small}>Desbloqueie a habilidade anterior primeiro.</Text> : null}
            <Text style={styles.small}>Ao desbloquear: +50 XP · +20 🪙. Registre o exercício num treino de calistenia.</Text>
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

// ---------- Títulos ----------

export function TitleList({ attrLevel, level }: { attrLevel: Record<Modality, number>; level: number }) {
  const { profile, selectTitle } = useStore();
  return (
    <Card>
      <Text style={styles.muted}>Escolha o título que aparece no seu perfil.</Text>
      {TITLES.map((t) => {
        const ok = t.check(attrLevel, level);
        const selected = profile.selectedTitle === t.id;
        return (
          <Pressable
            key={t.id}
            disabled={!ok}
            onPress={() => selectTitle(selected ? undefined : t.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: !ok }}
            style={[styles.row, { paddingVertical: 8, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: radius.md, backgroundColor: selected ? colors.primarySoft : 'transparent', opacity: ok ? 1 : 0.4 }]}>
            <Text style={{ fontSize: 26 }}>{ok ? t.emoji : '🔒'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.body, { fontWeight: '700' }]}>{t.name}</Text>
              <Text style={styles.small}>{t.requirement}</Text>
            </View>
            {selected ? <Ionicons name="radio-button-on" size={22} color={colors.primary} /> : ok ? <Ionicons name="radio-button-off" size={22} color={colors.textMuted} /> : null}
          </Pressable>
        );
      })}
    </Card>
  );
}
