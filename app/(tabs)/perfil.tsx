import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { confirmAction, Segmented, Sheet, SmallButton, Stepper } from '@/components/forms';
import { BigButton, Card, Screen, SectionTitle, styles } from '@/components/ui';
import { coachContext } from '@/hooks/useCoach';
import { makeBackup, parseBackup, sessionsToCSV } from '@/lib/backup';
import { coachMessage, COACHES } from '@/lib/coach';
import { toISODate } from '@/lib/dates';
import { pickTextFile, saveTextFile } from '@/lib/files';
import { levelInfo, playerXp } from '@/lib/gamification';
import { remindersSupported } from '@/lib/reminders';
import { SHOP, type ShopItem, type ShopKind } from '@/lib/shop';
import { colors, radius } from '@/lib/theme';
import type { City } from '@/lib/types';
import { searchCity } from '@/lib/weather';
import { useStore } from '@/store/useStore';

const KINDS: { value: ShopKind; label: string }[] = [
  { value: 'face', label: '🙂 Personagem' },
  { value: 'frame', label: '🖼️ Moldura' },
  { value: 'bg', label: '🎨 Fundo' },
];

const inputStyle = { color: colors.text, fontSize: 17, backgroundColor: colors.cardAlt, borderRadius: radius.md, padding: 12 } as const;

export default function ProfileScreen() {
  const st = useStore();
  const { profile, sessions, setProfileName } = st;
  const level = levelInfo(playerXp(sessions, profile)).level;

  return (
    <Screen title="Perfil">
      <Card style={{ alignItems: 'center', gap: 10 }}>
        <Avatar profile={profile} level={level} size={104} />
        <Text style={styles.muted}>
          Nível {level} · 🪙 {profile.coins} moedas
        </Text>
        <TextInput
          value={profile.name}
          onChangeText={setProfileName}
          placeholder="Como quer ser chamado?"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Seu nome"
          style={[inputStyle, { alignSelf: 'stretch', textAlign: 'center' }]}
        />
      </Card>

      <Shop level={level} />
      <CoachSection />
      <WeatherSection />
      <DataSection />
    </Screen>
  );
}

// ---------- Loja ----------

function ItemPreview({ item }: { item: ShopItem }) {
  if (item.kind === 'face') return <Text style={{ fontSize: 34 }}>{item.value}</Text>;
  if (item.kind === 'frame') return <View style={{ width: 40, height: 40, borderRadius: 14, borderWidth: 4, borderColor: item.value, backgroundColor: colors.primarySoft }} />;
  return <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: item.value, borderWidth: 1, borderColor: colors.border }} />;
}

function Shop({ level }: { level: number }) {
  const { profile, buyItem, equipItem } = useStore();
  const [kind, setKind] = useState<ShopKind>('face');
  const [msg, setMsg] = useState('');
  const owned = profile.owned ?? [];
  const using = profile.avatar?.[kind];
  const items = SHOP.filter((i) => i.kind === kind);

  const press = (item: ShopItem) => {
    setMsg('');
    if (owned.includes(item.id)) return equipItem(kind, using === item.id ? undefined : item.id);
    if (item.minLevel && level < item.minLevel) return setMsg(`🔒 ${item.name} libera no nível ${item.minLevel}.`);
    if (profile.coins < item.price) return setMsg(`Faltam ${item.price - profile.coins} 🪙 para ${item.name}. Treine, cumpra missões e abra baús!`);
    confirmAction(`Comprar ${item.name}?`, `Custa ${item.price} moedas. Você tem ${profile.coins}.`, () => {
      const err = buyItem(item.id);
      setMsg(err ? 'Não deu para comprar.' : `✨ ${item.name} comprado e equipado!`);
    }, 'Comprar');
  };

  return (
    <>
      <SectionTitle>🛍️ Loja do avatar</SectionTitle>
      <Segmented options={KINDS} value={kind} onChange={(k) => { setKind(k); setMsg(''); }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Pressable
          onPress={() => equipItem(kind, undefined)}
          accessibilityRole="button"
          accessibilityLabel="Usar o padrão"
          style={[shopCell, { borderColor: !using ? colors.primary : colors.border }]}>
          <Text style={{ fontSize: 26 }}>↩️</Text>
          <Text style={styles.small}>Padrão</Text>
          <Text style={[styles.small, { color: !using ? colors.primary : colors.textMuted, fontWeight: '800' }]}>{!using ? 'Usando' : 'Usar'}</Text>
        </Pressable>
        {items.map((item) => {
          const has = owned.includes(item.id);
          const locked = !has && !!item.minLevel && level < item.minLevel;
          const active = using === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => press(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${has ? (active ? 'em uso' : 'comprado') : `${item.price} moedas`}`}
              style={[shopCell, { borderColor: active ? colors.primary : colors.border, opacity: locked ? 0.5 : 1 }]}>
              <ItemPreview item={item} />
              <Text style={styles.small} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.small, { fontWeight: '800', color: active ? colors.primary : has ? colors.text : locked ? colors.textMuted : colors.gold }]}>
                {active ? 'Usando' : has ? 'Usar' : locked ? `🔒 Nv ${item.minLevel}` : `${item.price} 🪙`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {msg ? <Text style={styles.body}>{msg}</Text> : null}
    </>
  );
}

const shopCell = { width: '30%', flexGrow: 1, alignItems: 'center', gap: 4, padding: 10, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 2 } as const;

// ---------- Treinador e lembretes ----------

function CoachSection() {
  const st = useStore();
  const { profile, setCoach, setReminders } = st;
  const current = profile.coach ?? 'parceiro';
  const reminders = profile.reminders ?? { enabled: false, hour: 7 };
  const ctx = coachContext(st, new Date());

  return (
    <>
      <SectionTitle>🗣️ Seu treinador</SectionTitle>
      {COACHES.map((c) => {
        const active = c.id === current;
        return (
          <Pressable key={c.id} onPress={() => setCoach(c.id)} accessibilityRole="button" accessibilityState={{ selected: active }}>
            <Card style={{ borderColor: active ? colors.primary : colors.border, borderWidth: active ? 2 : 1 }}>
              <View style={styles.row}>
                <Text style={{ fontSize: 30 }}>{c.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.h3}>{c.name}</Text>
                  <Text style={styles.small}>{c.description}</Text>
                </View>
                {active ? <Text style={{ color: colors.primary, fontWeight: '800' }}>✓</Text> : null}
              </View>
              {active ? <Text style={[styles.body, { fontStyle: 'italic' }]}>“{coachMessage(c.id, ctx, toISODate(new Date()))}”</Text> : null}
            </Card>
          </Pressable>
        );
      })}

      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h3}>🔔 Lembrete diário</Text>
            <Text style={styles.small}>Um recado do seu treinador todo dia, no horário escolhido.</Text>
          </View>
          <Switch
            value={reminders.enabled}
            onValueChange={(v) => setReminders({ ...reminders, enabled: v })}
            disabled={!remindersSupported}
            accessibilityLabel="Ativar lembrete diário"
            trackColor={{ true: colors.primary, false: colors.cardAlt }}
          />
        </View>
        {reminders.enabled ? (
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={styles.body}>Horário</Text>
            <Stepper value={reminders.hour} onChange={(h) => setReminders({ ...reminders, hour: h })} min={5} max={22} suffix="h" />
          </View>
        ) : null}
        {!remindersSupported ? <Text style={styles.small}>Os lembretes funcionam no app do celular. No navegador, o recado aparece na tela inicial.</Text> : null}
      </Card>
    </>
  );
}

// ---------- Clima ----------

function WeatherSection() {
  const { profile, setCity } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[] | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  const search = async () => {
    if (query.trim().length < 2) return;
    setState('loading');
    try {
      setResults(await searchCity(query.trim()));
      setState('idle');
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <SectionTitle>🌤️ Clima</SectionTitle>
      <Card>
        {profile.city ? (
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>📍 {profile.city.name}</Text>
              {profile.city.region ? <Text style={styles.small}>{profile.city.region}</Text> : null}
            </View>
            <SmallButton label="Remover" icon="close" onPress={() => setCity(undefined)} />
          </View>
        ) : (
          <Text style={styles.small}>Escolha sua cidade para ver a previsão e dicas de treino na tela inicial.</Text>
        )}
        <View style={[styles.row, { gap: 8 }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Buscar cidade (ex.: Campinas)"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Buscar cidade"
            returnKeyType="search"
            style={[inputStyle, { flex: 1 }]}
          />
          <SmallButton label="Buscar" icon="search" onPress={search} />
        </View>
        {state === 'loading' ? <ActivityIndicator color={colors.primary} /> : null}
        {state === 'error' ? <Text style={{ color: colors.danger }}>Sem conexão para buscar agora. Tente de novo mais tarde.</Text> : null}
        {results?.length === 0 ? <Text style={styles.small}>Nenhuma cidade encontrada.</Text> : null}
        {results?.map((c) => (
          <Pressable
            key={`${c.lat},${c.lon}`}
            onPress={() => {
              setCity(c);
              setResults(null);
              setQuery('');
            }}
            accessibilityRole="button"
            style={[styles.row, { paddingVertical: 8 }]}>
            <Text style={{ fontSize: 18 }}>📍</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{c.name}</Text>
              <Text style={styles.small}>{c.region}</Text>
            </View>
          </Pressable>
        ))}
        <Text style={styles.small}>Previsão do Open-Meteo. Só a cidade escolhida é enviada, nada sobre você.</Text>
      </Card>
    </>
  );
}

// ---------- Dados ----------

function DataSection() {
  const { sessions, workouts, exercises, exportData, restoreBackup, resetToSampleData, clearAllData } = useStore();
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState<string | null>(null);
  const stamp = useMemo(() => toISODate(new Date()), []);

  const outcome = (o: string, what: string) =>
    setMsg(o === 'salvo' ? `✅ ${what} salvo.` : o === 'compartilhado' ? `✅ ${what} pronto para enviar.` : o === 'cancelado' ? 'Download cancelado.' : 'Não deu para salvar o arquivo aqui.');

  const restore = (text: string) => {
    try {
      const b = parseBackup(text);
      confirmAction(
        'Restaurar backup?',
        `Backup de ${b.exportedAt ? new Date(b.exportedAt).toLocaleDateString('pt-BR') : 'data desconhecida'} com ${b.data.sessions.length} treinos. Tudo o que está no app agora será substituído.`,
        () => {
          restoreBackup(b.data);
          setPaste(null);
          setMsg(`✅ Backup restaurado: ${b.data.sessions.length} treinos.`);
        },
        'Restaurar',
      );
    } catch (e) {
      setMsg(`⚠️ ${(e as Error).message}`);
    }
  };

  return (
    <>
      <SectionTitle>💾 Seus dados</SectionTitle>
      <Card style={{ gap: 10 }}>
        <Text style={styles.small}>Tudo fica salvo só neste aparelho. Faça backup de vez em quando para não perder nada.</Text>
        <SmallButton
          label={`Exportar treinos (planilha CSV · ${sessions.length})`}
          icon="grid-outline"
          onPress={async () => outcome(await saveTextFile(`fitquest-treinos-${stamp}.csv`, sessionsToCSV(sessions, workouts, exercises), 'text/csv'), 'Planilha')}
        />
        <SmallButton
          label="Fazer backup completo"
          icon="cloud-download-outline"
          onPress={async () => outcome(await saveTextFile(`fitquest-backup-${stamp}.json`, makeBackup(exportData()), 'application/json'), 'Backup')}
        />
        <SmallButton
          label="Restaurar backup de um arquivo"
          icon="folder-open-outline"
          onPress={async () => {
            try {
              const text = await pickTextFile();
              if (text) restore(text);
            } catch {
              setMsg('Não deu para abrir o arquivo. Tente colar o conteúdo do backup.');
            }
          }}
        />
        <SmallButton label="Colar backup" icon="clipboard-outline" onPress={() => setPaste('')} />
        {msg ? <Text style={styles.body}>{msg}</Text> : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={styles.muted}>O app começa com dados de exemplo para você explorar. Quando quiser começar de verdade, apague tudo.</Text>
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

      <Sheet visible={paste !== null} title="Colar backup" onClose={() => setPaste(null)}>
        <Text style={styles.small}>Abra o arquivo de backup (.json), copie todo o texto e cole aqui.</Text>
        <TextInput
          value={paste ?? ''}
          onChangeText={setPaste}
          multiline
          placeholder='{"app":"fitquest", ...}'
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Conteúdo do backup"
          style={[inputStyle, { minHeight: 140, textAlignVertical: 'top', fontSize: 13 }]}
        />
        <BigButton label="Restaurar" icon="checkmark" disabled={!paste?.trim()} onPress={() => restore(paste ?? '')} />
      </Sheet>
    </>
  );
}
