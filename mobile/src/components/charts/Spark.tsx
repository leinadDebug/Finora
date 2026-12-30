import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';

/** An invented but stable price path ending at `end`, for the demo market. */
export function walk(seed: string, end: number, change: number, points = 40) {
  let n = [...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 233280;
  const next = () => (n = (n * 9301 + 49297) % 233280) / 233280;
  const start = end / (1 + change / 10_000);
  return Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    return start + (end - start) * t + (next() - 0.5) * end * 0.02 * Math.sin(Math.PI * t);
  });
}

export function Spark({ data, height = 140, up = true }: { data: number[]; height?: number; up?: boolean }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const min = Math.min(...data), span = Math.max(...data) - min || 1;
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * width).toFixed(1)} ${(height - 6 - ((v - min) / span) * (height - 12)).toFixed(1)}`).join(' ');
  const colour = up ? colors.positive : colors.negative;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }} accessibilityLabel="Simulated price chart">
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path d={`${line} L${width} ${height} L0 ${height}Z`} fill={colour} fillOpacity={0.08} />
          <Path d={line} stroke={colour} strokeWidth={2} fill="none" />
        </Svg>
      )}
    </View>
  );
}
