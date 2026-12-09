import type { Modality } from './types';

export const colors = {
  bg: '#0B0F1A',
  card: '#151B2B',
  cardAlt: '#1D2538',
  border: '#262F45',
  text: '#F2F4FA',
  textMuted: '#8C96B0',
  primary: '#7C5CFF',
  primarySoft: '#2A2154',
  xp: '#A78BFA',
  fire: '#FF7A1A',
  gold: '#FFC93C',
  success: '#2ED47A',
  danger: '#FF5C5C',
};

export interface ModalityInfo {
  label: string;
  attribute: string;
  color: string;
  icon: string; // nome do Ionicons
  emoji: string;
}

export const modalityInfo: Record<Modality, ModalityInfo> = {
  musculacao: { label: 'Musculação', attribute: 'Força', color: '#FF5C7A', icon: 'barbell', emoji: '🏋️' },
  calistenia: { label: 'Calistenia', attribute: 'Domínio Corporal', color: '#FFC93C', icon: 'body', emoji: '🤸' },
  corrida: { label: 'Corrida', attribute: 'Resistência', color: '#2ED47A', icon: 'walk', emoji: '🏃' },
  ciclismo: { label: 'Ciclismo', attribute: 'Velocidade', color: '#FF8A3D', icon: 'bicycle', emoji: '🚴' },
  natacao: { label: 'Natação', attribute: 'Fôlego', color: '#22D3EE', icon: 'water', emoji: '🏊' },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
