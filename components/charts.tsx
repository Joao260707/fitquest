import { type ComponentRef, useRef, useState } from 'react';
import { type GestureResponderEvent, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { colors } from '@/lib/theme';
import { type HeatDay, type Point, shortDay } from '@/lib/stats';

const GRID = colors.border;
const AXIS_TEXT = colors.textMuted;
/** No navegador o texto do SVG viria com fonte serifada; usamos a fonte do sistema. */
const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;

/** Largura do componente, medida no primeiro layout. */
function useWidth(initial = 320) {
  const [width, setWidth] = useState(initial);
  return { width, onLayout: (e: { nativeEvent: { layout: { width: number } } }) => setWidth(Math.max(200, e.nativeEvent.layout.width)) };
}

type Measurable = { measureInWindow: (cb: (x: number, y: number) => void) => void };

/**
 * Posição do toque relativa ao componente. No celular vem pronta (locationX/Y);
 * no navegador o clique do mouse não traz isso, então medimos o componente na tela.
 */
function useTouch() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const locate = (e: GestureResponderEvent, cb: (x: number, y: number) => void) => {
    const n = e.nativeEvent as unknown as { locationX?: number; locationY?: number; pageX: number; pageY: number; clientX?: number; clientY?: number };
    if (Platform.OS !== 'web' && Number.isFinite(n.locationX) && Number.isFinite(n.locationY)) return cb(n.locationX!, n.locationY!);
    const px = n.clientX ?? n.pageX;
    const py = n.clientY ?? n.pageY;
    (ref.current as unknown as Measurable | null)?.measureInWindow((x, y) => {
      if (Number.isFinite(px - x) && Number.isFinite(py - y)) cb(px - x, py - y);
    });
  };
  return { ref, locate };
}

/** Três marcas "redondas" no eixo Y. */
function niceTicks(min: number, max: number): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const raw = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 1000) / 1000);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

function Tooltip({ x, width, title, lines }: { x: number; width: number; title: string; lines: string[] }) {
  const w = 150;
  const left = Math.min(Math.max(0, x - w / 2), width - w);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left, width: w, backgroundColor: colors.cardAlt, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 8 }}>
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{title}</Text>
      {lines.map((l) => (
        <Text key={l} style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
          {l}
        </Text>
      ))}
    </View>
  );
}

// ---------- Linha ----------

export function LineChart({ points, color = colors.primary, format, height = 190, invert = false }: {
  points: Point[];
  color?: string;
  format: (v: number) => string;
  height?: number;
  /** Eixo invertido (menor = melhor, ex.: ritmo): a linha sobe quando você melhora. */
  invert?: boolean;
}) {
  const { width, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const { ref, locate } = useTouch();
  if (points.length === 0) return <Text style={{ color: colors.textMuted }}>Sem dados ainda.</Text>;

  const padL = 44;
  const padR = 14;
  const padT = 58;
  const padB = 22;
  const ticks = niceTicks(Math.min(...points.map((p) => p.value)), Math.max(...points.map((p) => p.value)));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const xAt = (i: number) => padL + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const yAt = (v: number) => {
    const t = (v - lo) / (hi - lo || 1);
    return padT + (invert ? t : 1 - t) * plotH;
  };
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(p.value).toFixed(1)}`).join(' ');
  const last = points.length - 1;
  const showDots = points.length <= 16;
  const pick = (e: GestureResponderEvent) =>
    locate(e, (x) => {
      let best = 0;
      for (let i = 1; i < points.length; i++) if (Math.abs(xAt(i) - x) < Math.abs(xAt(best) - x)) best = i;
      setSel(best);
    });
  const shown = sel !== null && sel < points.length ? sel : last;

  return (
    <Pressable ref={ref} onLayout={onLayout} onPress={pick} accessibilityLabel="Gráfico. Toque num ponto para ver o valor." style={{ height }}>
      <View pointerEvents="none">
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line key={t} x1={padL} x2={width - padR} y1={yAt(t)} y2={yAt(t)} stroke={GRID} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText fontFamily={FONT} key={`l${t}`} x={padL - 6} y={yAt(t) + 4} fill={AXIS_TEXT} fontSize={11} textAnchor="end">
              {format(t)}
            </SvgText>
          ))}
          <SvgText fontFamily={FONT} x={padL} y={height - 6} fill={AXIS_TEXT} fontSize={11}>
            {shortDay(points[0].date)}
          </SvgText>
          {points.length > 1 ? (
            <SvgText fontFamily={FONT} x={width - padR} y={height - 6} fill={AXIS_TEXT} fontSize={11} textAnchor="end">
              {shortDay(points[last].date)}
            </SvgText>
          ) : null}
          {sel !== null ? <Line x1={xAt(sel)} x2={xAt(sel)} y1={padT} y2={padT + plotH} stroke={colors.textMuted} strokeWidth={1} strokeDasharray="3 3" /> : null}
          <Path d={d} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) =>
            showDots || i === shown ? <Circle key={i} cx={xAt(i)} cy={yAt(p.value)} r={i === shown ? 6 : 4} fill={color} stroke={colors.card} strokeWidth={2} /> : null,
          )}
        </Svg>
      </View>
      <Tooltip x={xAt(shown)} width={width} title={shortDay(points[shown].date)} lines={[format(points[shown].value)]} />
    </Pressable>
  );
}

// ---------- Barras ----------

export interface Bar {
  label: string;
  value: number;
  title: string;
  lines: string[];
}

/** Barra com os cantos de cima arredondados, presa na base. */
function barPath(x: number, y: number, w: number, h: number, r = 4) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}

export function BarChart({ bars, color = colors.primary, format, height = 200 }: { bars: Bar[]; color?: string; format: (v: number) => string; height?: number }) {
  const { width, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const { ref, locate } = useTouch();
  const padL = 36;
  const padR = 6;
  const padT = 74;
  const padB = 22;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const ticks = niceTicks(0, max).filter((t) => t >= 0);
  const hi = ticks[ticks.length - 1];
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const slot = plotW / bars.length;
  const bw = Math.max(4, slot - 2 - slot * 0.3);
  const yAt = (v: number) => padT + (1 - v / hi) * plotH;
  const shown = sel !== null && sel < bars.length ? sel : bars.length - 1;
  const pick = (e: GestureResponderEvent) => locate(e, (x) => setSel(Math.min(bars.length - 1, Math.max(0, Math.floor((x - padL) / slot)))));

  return (
    <Pressable ref={ref} onLayout={onLayout} onPress={pick} accessibilityLabel="Gráfico de barras. Toque numa barra para ver o detalhe." style={{ height }}>
      <View pointerEvents="none">
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line key={t} x1={padL} x2={width - padR} y1={yAt(t)} y2={yAt(t)} stroke={GRID} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText fontFamily={FONT} key={`l${t}`} x={padL - 6} y={yAt(t) + 4} fill={AXIS_TEXT} fontSize={11} textAnchor="end">
              {format(t)}
            </SvgText>
          ))}
          {bars.map((b, i) => {
            const h = (b.value / hi) * plotH;
            const x = padL + i * slot + (slot - bw) / 2;
            return h > 0 ? <Path key={i} d={barPath(x, padT + plotH - h, bw, h)} fill={color} opacity={i === shown ? 1 : 0.55} /> : null;
          })}
          {bars.map((b, i) =>
            i % 2 === (bars.length - 1) % 2 ? (
              <SvgText fontFamily={FONT} key={`x${i}`} x={padL + i * slot + slot / 2} y={height - 6} fill={AXIS_TEXT} fontSize={10} textAnchor="middle">
                {b.label}
              </SvgText>
            ) : null,
          )}
        </Svg>
      </View>
      <Tooltip x={padL + shown * slot + slot / 2} width={width} title={bars[shown].title} lines={bars[shown].lines} />
    </Pressable>
  );
}

// ---------- Radar ----------

export function RadarChart({ axes, max, color = colors.primary, size = 280 }: {
  axes: { label: string; emoji: string; value: number }[];
  max: number;
  color?: string;
  size?: number;
}) {
  const c = size / 2;
  const r = size / 2 - 56;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
  const pt = (i: number, f: number) => [c + Math.cos(angle(i)) * r * f, c + Math.sin(angle(i)) * r * f] as const;
  const poly = (f: (i: number) => number) => axes.map((_, i) => pt(i, f(i)).map((n) => n.toFixed(1)).join(',')).join(' ');

  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      <Svg width={size} height={size}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <Polygon key={f} points={poly(() => f)} fill="none" stroke={GRID} strokeWidth={1} />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(i, 1);
          return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke={GRID} strokeWidth={1} />;
        })}
        <Polygon points={poly((i) => Math.max(0.04, Math.min(1, axes[i].value / max)))} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={2} strokeLinejoin="round" />
        {axes.map((a, i) => {
          const [x, y] = pt(i, Math.max(0.04, Math.min(1, a.value / max)));
          return <Circle key={i} cx={x} cy={y} r={4} fill={color} stroke={colors.card} strokeWidth={2} />;
        })}
      </Svg>
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1.32);
        return (
          <View key={a.label} pointerEvents="none" style={{ position: 'absolute', left: x - 45, top: y - (y < c ? 34 : 18), width: 90, alignItems: 'center' }}>
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' }} numberOfLines={2}>
              {a.emoji} {a.label}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>nível {a.value}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ---------- Mapa de calor ----------

/** Rampa de um só tom (roxo do app), do vazio ao mais intenso. */
export const HEAT = [colors.cardAlt, '#3A2D7A', '#5640BC', '#7C5CFF', '#B9A8FF'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function Heatmap({ cols, onSelect, selected }: { cols: HeatDay[][]; onSelect: (d: HeatDay) => void; selected?: string }) {
  const cell = 12;
  const gap = 2;
  const top = 16;
  const left = 0;
  const w = cols.length * (cell + gap);
  const h = top + 7 * (cell + gap);
  const months: { x: number; label: string }[] = [];
  cols.forEach((col, i) => {
    const first = col.find((d) => d.date.endsWith('-01') || (i === 0 && d === col[0]));
    if (first && (i > 0 || cols.length < 5)) months.push({ x: left + i * (cell + gap), label: MONTHS[Number(first.date.slice(5, 7)) - 1] });
  });
  const { ref, locate } = useTouch();
  const pick = (e: GestureResponderEvent) =>
    locate(e, (x, y) => {
      const d = cols[Math.floor((x - left) / (cell + gap))]?.[Math.floor((y - top) / (cell + gap))];
      if (d && !d.future) onSelect(d);
    });

  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ paddingTop: top, marginRight: 4 }}>
        {['Seg', '', 'Qua', '', 'Sex', '', 'Dom'].map((l, i) => (
          <Text key={i} style={{ color: AXIS_TEXT, fontSize: 9, height: cell + gap, lineHeight: cell + gap }}>
            {l}
          </Text>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} ref={(r) => r?.scrollToEnd({ animated: false })}>
        <Pressable ref={ref} onPress={pick} accessibilityLabel="Mapa de calor do ano. Toque num dia para ver o total.">
          <View pointerEvents="none">
            <Svg width={w} height={h}>
              {months.map((m) => (
                <SvgText fontFamily={FONT} key={m.x} x={m.x} y={10} fill={AXIS_TEXT} fontSize={10}>
                  {m.label}
                </SvgText>
              ))}
              {cols.map((col, i) =>
                col.map((d, j) =>
                  d.future ? null : (
                    <Rect
                      key={d.date}
                      x={left + i * (cell + gap)}
                      y={top + j * (cell + gap)}
                      width={cell}
                      height={cell}
                      rx={3}
                      fill={HEAT[d.level]}
                      stroke={d.date === selected ? colors.text : 'none'}
                      strokeWidth={d.date === selected ? 1.5 : 0}
                    />
                  ),
                ),
              )}
            </Svg>
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}

export function HeatLegend() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
      <Text style={{ color: AXIS_TEXT, fontSize: 11, marginRight: 2 }}>Menos</Text>
      {HEAT.map((c) => (
        <View key={c} style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c }} />
      ))}
      <Text style={{ color: AXIS_TEXT, fontSize: 11, marginLeft: 2 }}>Mais</Text>
    </View>
  );
}
