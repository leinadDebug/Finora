import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import type { Analytics } from '@/types';
import { shortMonth } from '@/utils/date';
import { compactNaira, formatNaira } from '@/utils/money';
import { T } from '@/components/ui/Text';

const HEIGHT = 150;
const AXIS = 40;

/** Cumulative spend, this month vs last. Touch or drag to inspect a day. */
export function SpendChart({ data }: { data: Analytics }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const { current, previous } = data.series;
  // Round the axis up to a readable figure: 1, 2, 4, 5 or 8 x a power of ten.
  const peak = Math.max(100_000, ...current, ...previous);
  const unit = 10 ** Math.floor(Math.log10(peak));
  const max = [1, 2, 4, 5, 8, 10].map((n) => n * unit).find((n) => n >= peak)!;
  const plot = width - AXIS;
  const x = (i: number) => (i / 30) * (plot - 6) + 3;
  const y = (v: number) => HEIGHT - 4 - (v / max) * (HEIGHT - 12);
  const path = (series: number[]) => series.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const day = Math.min(picked ?? current.length - 1, current.length - 1);
  const pick = (px: number) => setPicked(Math.max(0, Math.round(((px - 3) / (plot - 6)) * 30)));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      accessibilityLabel={`Spent ${formatNaira(data.spentMinor)} so far this month`}
    >
      <View className="mb-1 self-start rounded-full bg-ink px-3 py-1.5">
        <T className="text-[12px] text-inverse">{formatNaira(current[day] ?? 0, { decimals: false }).replace('₦', 'NGN ')}  ·  {shortMonth(data.month)} {day + 1}</T>
      </View>
      {width > 0 && (
        <View pointerEvents="none">
          <Svg width={width} height={HEIGHT + 20}>
            {[0, 0.5, 1].map((f) => {
              const value = max * f;
              return [
                <Line key={`l${f}`} x1={0} x2={plot} y1={y(value)} y2={y(value)} stroke={colors.line} />,
                <SvgText key={`t${f}`} x={width} y={y(value) + 3} fontSize={10} fill={colors.faint} textAnchor="end">{compactNaira(value)}</SvgText>,
              ];
            })}
            <Path d={path(previous)} stroke={colors.faint} strokeWidth={1.3} fill="none" />
            {current.length > 1 && <Path d={`${path(current)} L${x(current.length - 1)} ${HEIGHT - 4} L${x(0)} ${HEIGHT - 4}Z`} fill={colors.accent} fillOpacity={0.08} />}
            <Path d={path(current)} stroke={colors.accent} strokeWidth={2} fill="none" />
            <Line x1={x(day)} x2={x(day)} y1={0} y2={HEIGHT} stroke={colors.faint} strokeDasharray="3 3" />
            <Circle cx={x(day)} cy={y(current[day] ?? 0)} r={3.5} fill={colors.accent} />
            {[1, 8, 15, 22, 31].map((d) => <SvgText key={d} x={x(d - 1)} y={HEIGHT + 16} fontSize={10} fill={colors.faint} textAnchor={d === 1 ? 'start' : d === 31 ? 'end' : 'middle'}>{d === 1 ? `${shortMonth(data.month)} 1` : String(d)}</SvgText>)}
          </Svg>
        </View>
      )}
    </View>
  );
}
