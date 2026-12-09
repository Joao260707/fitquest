import { useEffect, useState } from 'react';
import { Text, type TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** Número que sobe de 0 até `value` (contador de XP). */
export function CountUp({ value, prefix = '', duration = 900, style }: { value: number; prefix?: string; duration?: number; style?: TextStyle }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    const start = Date.now();
    const t = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [value, duration, reduced]);

  return (
    <Text style={style} accessibilityLabel={`${prefix}${value}`}>
      {prefix}
      {shown}
    </Text>
  );
}
