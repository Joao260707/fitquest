import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';

import { LineChart } from '@/components/charts';
import { confirmAction, NumberField, Segmented, Sheet, SmallButton } from '@/components/forms';
import { BigButton, Card, SectionTitle, styles } from '@/components/ui';
import { formatShortDate, toISODate } from '@/lib/dates';
import { pickPhoto } from '@/lib/photo';
import { shortDay } from '@/lib/stats';
import { colors } from '@/lib/theme';
import type { BodyEntry } from '@/lib/types';
import { newId, useStore } from '@/store/useStore';

type Field = 'weightKg' | 'bodyFatPct' | 'waistCm' | 'chestCm' | 'armCm' | 'thighCm';
const FIELDS: { key: Field; label: string; short: string; unit: string }[] = [
  { key: 'weightKg', label: 'Peso', short: 'Peso', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Gordura corporal', short: 'Gordura', unit: '%' },
  { key: 'waistCm', label: 'Cintura', short: 'Cintura', unit: 'cm' },
  { key: 'chestCm', label: 'Peito', short: 'Peito', unit: 'cm' },
  { key: 'armCm', label: 'Braço', short: 'Braço', unit: 'cm' },
  { key: 'thighCm', label: 'Coxa', short: 'Coxa', unit: 'cm' },
];
const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

function summary(e: BodyEntry) {
  const parts = FIELDS.filter((f) => e[f.key] !== undefined).map((f) => `${f.short} ${num(e[f.key]!)} ${f.unit}`);
  return parts.join(' · ') || 'Só foto';
}

export function BodyView() {
  const { body, saveBodyEntry, deleteBodyEntry } = useStore();
  const [editing, setEditing] = useState<BodyEntry | null>(null);
  const [compare, setCompare] = useState(false);

  const available = FIELDS.filter((f) => body.filter((e) => e[f.key] !== undefined).length >= 1);
  const [field, setField] = useState<Field>('weightKg');
  useEffect(() => {
    if (available.length && !available.some((f) => f.key === field)) setField(available[0].key);
  }, [available, field]);
  const info = FIELDS.find((f) => f.key === field)!;
  const points = useMemo(() => body.filter((e) => e[field] !== undefined).map((e) => ({ date: e.date, value: e[field]! })), [body, field]);
  const photos = body.filter((e) => e.photo);
  const delta = points.length >= 2 ? points[points.length - 1].value - points[0].value : 0;

  const startNew = () => {
    const today = toISODate(new Date());
    const existing = body.find((e) => e.date === today);
    const last = [...body].reverse().find((e) => e.weightKg !== undefined);
    setEditing(existing ?? { id: newId('body'), date: today, weightKg: last?.weightKg });
  };

  return (
    <View style={{ gap: 12 }}>
      <BigButton label="Registrar medidas de hoje" icon="add-circle" onPress={startNew} />

      {points.length > 0 ? (
        <Card>
          <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
            <View>
              <Text style={styles.small}>{info.label}</Text>
              <Text style={styles.h1}>
                {num(points[points.length - 1].value)} {info.unit}
              </Text>
            </View>
            {points.length >= 2 ? (
              <Text style={[styles.small, { textAlign: 'right' }]}>
                {delta > 0 ? '▲' : delta < 0 ? '▼' : '='} {num(Math.abs(delta))} {info.unit}
                {'\n'}desde {shortDay(points[0].date)}
              </Text>
            ) : null}
          </View>
          {available.length > 1 ? <Segmented options={available.map((f) => ({ value: f.key, label: f.short }))} value={field} onChange={setField} /> : null}
          <LineChart points={points} format={(v) => `${num(v)} ${info.unit}`} color={colors.primary} />
        </Card>
      ) : (
        <Card>
          <Text style={styles.muted}>Registre seu peso e medidas uma vez por semana para ver a evolução aqui.</Text>
        </Card>
      )}

      <SectionTitle right={photos.length >= 2 ? <SmallButton label={compare ? 'Ver todas' : 'Comparar'} icon="git-compare" onPress={() => setCompare(!compare)} /> : undefined}>
        Fotos
      </SectionTitle>
      {photos.length === 0 ? (
        <Card>
          <Text style={styles.muted}>Adicione uma foto ao registrar as medidas. Com duas ou mais, dá para comparar o antes e depois.</Text>
        </Card>
      ) : compare ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[photos[0], photos[photos.length - 1]].map((p, i) => (
            <View key={p.id} style={{ flex: 1, gap: 4 }}>
              <Image source={{ uri: p.photo }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: colors.cardAlt }} resizeMode="cover" />
              <Text style={[styles.small, { textAlign: 'center' }]}>
                {i === 0 ? 'Antes' : 'Agora'} · {formatShortDate(p.date)}
                {p.weightKg !== undefined ? ` · ${num(p.weightKg)} kg` : ''}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {photos.map((p) => (
            <Pressable key={p.id} onPress={() => setEditing(p)} style={{ width: '31%' }} accessibilityLabel={`Foto de ${formatShortDate(p.date)}`}>
              <Image source={{ uri: p.photo }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: colors.cardAlt }} resizeMode="cover" />
              <Text style={[styles.small, { textAlign: 'center' }]}>{shortDay(p.date)}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <SectionTitle>Histórico de medidas</SectionTitle>
      <Card>
        {body.length === 0 ? <Text style={styles.muted}>Nenhuma medida registrada.</Text> : null}
        {[...body].reverse().map((e) => (
          <Pressable key={e.id} onPress={() => setEditing(e)} style={[styles.row, { paddingVertical: 6 }]} accessibilityRole="button">
            <Text style={{ fontSize: 20 }}>{e.photo ? '📸' : '📏'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{formatShortDate(e.date)}</Text>
              <Text style={styles.small}>{summary(e)}</Text>
            </View>
            <Text style={styles.muted}>›</Text>
          </Pressable>
        ))}
      </Card>

      <BodySheet
        entry={editing}
        onClose={() => setEditing(null)}
        onSave={(e) => {
          saveBodyEntry(e);
          setEditing(null);
        }}
        onDelete={(id) =>
          confirmAction('Apagar registro?', 'As medidas e a foto deste dia serão apagadas.', () => {
            deleteBodyEntry(id);
            setEditing(null);
          }, 'Apagar')
        }
        exists={!!editing && body.some((e) => e.id === editing.id)}
      />
    </View>
  );
}

function BodySheet({ entry, onClose, onSave, onDelete, exists }: {
  entry: BodyEntry | null;
  onClose: () => void;
  onSave: (e: BodyEntry) => void;
  onDelete: (id: string) => void;
  exists: boolean;
}) {
  const [draft, setDraft] = useState<BodyEntry | null>(entry);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    setDraft(entry);
    setError('');
  }, [entry]);
  if (!draft) return null;

  const addPhoto = async (src: 'galeria' | 'camera') => {
    setBusy(true);
    setError('');
    try {
      const photo = await pickPhoto(src);
      if (photo) setDraft((d) => (d ? { ...d, photo } : d));
    } catch {
      setError('Não deu para carregar a foto. Tente outra imagem.');
    } finally {
      setBusy(false);
    }
  };
  const empty = FIELDS.every((f) => draft[f.key] === undefined) && !draft.photo;

  return (
    <Sheet visible={!!entry} title={`Medidas · ${formatShortDate(draft.date)}`} onClose={onClose}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {FIELDS.map((f) => (
          <View key={f.key} style={{ width: '47%', flexGrow: 1 }}>
            <NumberField label={f.label} value={draft[f.key]} onChange={(v) => setDraft({ ...draft, [f.key]: v })} suffix={f.unit} decimals />
          </View>
        ))}
      </View>

      {draft.photo ? (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Image source={{ uri: draft.photo }} style={{ width: 150, aspectRatio: 3 / 4, borderRadius: 12 }} resizeMode="cover" />
          <SmallButton label="Remover foto" icon="trash" color={colors.danger} onPress={() => setDraft({ ...draft, photo: undefined })} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <SmallButton label={busy ? 'Carregando…' : 'Adicionar foto'} icon="image" onPress={() => addPhoto('galeria')} />
          {Platform.OS !== 'web' ? <SmallButton label="Tirar foto" icon="camera" onPress={() => addPhoto('camera')} /> : null}
        </View>
      )}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Text style={styles.small}>A foto fica só no seu aparelho, em tamanho reduzido.</Text>

      <BigButton label="Salvar" icon="checkmark" disabled={empty || busy} onPress={() => onSave(draft)} />
      {exists ? <SmallButton label="Apagar registro" icon="trash" color={colors.danger} onPress={() => onDelete(draft.id)} /> : null}
    </Sheet>
  );
}
