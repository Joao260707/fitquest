import type { City, Modality } from './types';

export interface DayForecast {
  date: string;
  code: number;
  tMax: number;
  tMin: number;
  rainPct: number;
  windKmh: number;
}

/** Códigos WMO usados pelo Open-Meteo → emoji e descrição. */
export function describeCode(code: number): { emoji: string; text: string } {
  if (code === 0) return { emoji: '☀️', text: 'Céu limpo' };
  if (code <= 2) return { emoji: '🌤️', text: 'Poucas nuvens' };
  if (code === 3) return { emoji: '☁️', text: 'Nublado' };
  if (code === 45 || code === 48) return { emoji: '🌫️', text: 'Neblina' };
  if (code >= 51 && code <= 57) return { emoji: '🌦️', text: 'Garoa' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { emoji: '🌧️', text: 'Chuva' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { emoji: '❄️', text: 'Neve' };
  if (code >= 95) return { emoji: '⛈️', text: 'Tempestade' };
  return { emoji: '🌡️', text: 'Tempo variável' };
}

const OUTDOOR: Modality[] = ['corrida', 'ciclismo'];

/** Dica de treino para o dia, conforme o tempo e o que está planejado. */
export function weatherAdvice(day: DayForecast, planned: Modality[]): { emoji: string; text: string } {
  const outdoor = planned.filter((m) => OUTDOOR.includes(m));
  const wet = day.rainPct >= 60 || day.code >= 61;
  if (day.code >= 95) return { emoji: '⛈️', text: 'Tempestade prevista: hoje é dia de treinar em lugar coberto (academia, calistenia ou natação em piscina coberta).' };
  if (wet && outdoor.length) return { emoji: '☔', text: `Chuva provável (${day.rainPct}%). Que tal trocar ${outdoor.includes('ciclismo') ? 'o pedal' : 'a corrida'} por natação, musculação ou esteira?` };
  if (day.tMax >= 32) return { emoji: '🥵', text: `Calor de ${Math.round(day.tMax)}°. Treine cedo ou no fim da tarde e leve bastante água.` };
  if (day.tMin <= 8) return { emoji: '🥶', text: `Frio de ${Math.round(day.tMin)}°. Aqueça bem antes e vá em camadas.` };
  if (day.windKmh >= 30 && planned.includes('ciclismo')) return { emoji: '💨', text: `Vento forte (${Math.round(day.windKmh)} km/h): pedal mais pesado na volta. Planeje o trajeto.` };
  if (!wet && day.tMax >= 15 && day.tMax <= 28) return { emoji: '😎', text: outdoor.length ? 'Tempo perfeito para treinar ao ar livre!' : 'Dia bonito: bom para uma corrida ou pedal extra.' };
  if (wet) return { emoji: '🌧️', text: `Chance de chuva de ${day.rainPct}%. Bom dia para treino em lugar coberto.` };
  return { emoji: '👍', text: 'Tempo ok para treinar.' };
}

/** Lê a resposta "daily" do Open-Meteo. */
export function parseForecast(json: unknown): DayForecast[] {
  const d = (json as { daily?: Record<string, unknown[]> })?.daily;
  if (!d || !Array.isArray(d.time)) throw new Error('Resposta inválida');
  return d.time.map((date, i) => ({
    date: String(date),
    code: Number(d.weather_code?.[i] ?? 0),
    tMax: Number(d.temperature_2m_max?.[i] ?? 0),
    tMin: Number(d.temperature_2m_min?.[i] ?? 0),
    rainPct: Number(d.precipitation_probability_max?.[i] ?? 0),
    windKmh: Number(d.wind_speed_10m_max?.[i] ?? 0),
  }));
}

export async function fetchForecast(city: City): Promise<DayForecast[]> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}` +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=3';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseForecast(await res.json());
}

export async function searchCity(name: string): Promise<City[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=pt&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] };
  return (json.results ?? []).map((r) => ({ name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}
