import type { Exercise, Session, Workout } from './types';

export function formatPace(minutes: number, km: number): string {
  if (km <= 0) return '-';
  const pace = minutes / km;
  const m = Math.floor(pace);
  const s = Math.round((pace - m) * 60);
  return `${m}:${String(s).padStart(2, '0')}/km`;
}

/** Resumo de uma linha de um treino planejado. */
export function workoutSummary(w: Workout, exercises: Exercise[]): string {
  switch (w.modality) {
    case 'musculacao':
    case 'calistenia': {
      const names = w.blocks.map((b) => exercises.find((e) => e.id === b.exerciseId)?.name ?? b.exerciseId);
      const totalSets = w.blocks.reduce((a, b) => a + b.sets, 0);
      return `${w.blocks.length} exercícios · ${totalSets} séries · ${names.slice(0, 2).join(', ')}${names.length > 2 ? '…' : ''}`;
    }
    case 'corrida':
      return `${w.distanceKm} km · ${w.durationMin} min · ${formatPace(w.durationMin, w.distanceKm)}`;
    case 'ciclismo':
      return `${w.distanceKm} km · ${w.durationMin} min · ${w.elevationM} m de subida`;
    case 'natacao':
      return `${w.distanceM} m · ${w.durationMin} min · ${w.stroke}`;
  }
}

export function sessionSummary(s: Session): string {
  if (s.title && !s.sets?.length && !s.distanceKm && !s.distanceM) return `${s.title} · ${s.durationMin} min`;
  switch (s.modality) {
    case 'musculacao':
    case 'calistenia':
      return `${s.sets?.length ?? 0} séries · ${s.durationMin} min`;
    case 'corrida':
      return `${s.distanceKm} km · ${formatPace(s.durationMin, s.distanceKm ?? 0)}`;
    case 'ciclismo':
      return `${s.distanceKm} km · ${((s.distanceKm ?? 0) / (s.durationMin / 60)).toFixed(1)} km/h`;
    case 'natacao': {
      const per100 = s.durationMin / ((s.distanceM ?? 0) / 100);
      const m = Math.floor(per100);
      const sec = Math.round((per100 - m) * 60);
      return `${s.distanceM} m · ${m}:${String(sec).padStart(2, '0')}/100m`;
    }
  }
}
