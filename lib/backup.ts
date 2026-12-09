import type { BodyEntry, Exercise, Profile, RecoveryEntry, Session, WeekPlan, Workout } from './types';
import { modalityInfo } from './theme';

export interface BackupData {
  profile: Profile;
  exercises: Exercise[];
  workouts: Workout[];
  weekPlans: Record<string, WeekPlan>;
  sessions: Session[];
  body: BodyEntry[];
  recovery: RecoveryEntry[];
}

export interface BackupFile {
  app: 'fitquest';
  version: 1;
  exportedAt: string;
  data: BackupData;
}

export function makeBackup(data: BackupData, now = new Date()): string {
  const file: BackupFile = { app: 'fitquest', version: 1, exportedAt: now.toISOString(), data };
  return JSON.stringify(file);
}

/** Lê um backup. Lança erro com mensagem amigável se o arquivo não servir. */
export function parseBackup(text: string): BackupFile {
  let json: unknown;
  try {
    json = JSON.parse(text.trim());
  } catch {
    throw new Error('Esse arquivo não é um backup do FitQuest (não é JSON).');
  }
  const f = json as Partial<BackupFile>;
  if (f?.app !== 'fitquest' || !f.data) throw new Error('Esse arquivo não é um backup do FitQuest.');
  if (typeof f.version !== 'number' || f.version > 1) throw new Error('Backup de uma versão mais nova do app. Atualize o FitQuest.');
  const d = f.data;
  if (!Array.isArray(d.sessions) || !Array.isArray(d.workouts) || !Array.isArray(d.exercises) || typeof d.profile !== 'object' || !d.profile) {
    throw new Error('Backup incompleto ou corrompido.');
  }
  return {
    app: 'fitquest',
    version: 1,
    exportedAt: String(f.exportedAt ?? ''),
    data: { ...d, weekPlans: d.weekPlans ?? {}, body: Array.isArray(d.body) ? d.body : [], recovery: Array.isArray(d.recovery) ? d.recovery : [] },
  };
}

const csvCell = (v: string | number | undefined) => {
  if (v === undefined || v === null) return '';
  const s = typeof v === 'number' ? String(v).replace('.', ',') : v;
  return /[";\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/**
 * Planilha de treinos (separada por ";" e com vírgula decimal, que é como o Excel em português abre).
 * Uma linha por sessão.
 */
export function sessionsToCSV(sessions: Session[], workouts: Workout[], exercises: Exercise[]): string {
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? id;
  const header = ['data', 'hora', 'modalidade', 'treino', 'duracao_min', 'distancia_km', 'distancia_m', 'subida_m', 'series', 'tonelagem_kg', 'exercicios', 'xp'];
  const rows = [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) => {
      const d = new Date(s.date);
      const sets = s.sets ?? [];
      const ton = sets.reduce((a, x) => a + (x.weightKg ?? 0) * (x.reps ?? 0), 0);
      const exs = [...new Set(sets.map((x) => x.exerciseId))].map(name).join(', ');
      return [
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
        modalityInfo[s.modality].label,
        s.title ?? workouts.find((w) => w.id === s.workoutId)?.name ?? '',
        s.durationMin,
        s.distanceKm,
        s.distanceM,
        s.elevationM,
        sets.length || undefined,
        ton || undefined,
        exs || undefined,
        s.xp,
      ]
        .map(csvCell)
        .join(';');
    });
  // BOM para o Excel reconhecer acentos.
  return '﻿' + [header.join(';'), ...rows].join('\n');
}
