import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';
import { T } from '@/components/ui/Text';

export function Ring({ value, size = 48 }: { value: number; size?: number }) {
  const { colors } = useTheme();
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <View accessibilityLabel={`${value} percent used`} style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.chip} strokeWidth={4} fill="none" />
        {value > 0 && <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.accent} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${(Math.min(value, 100) / 100) * c} ${c}`} />}
      </Svg>
      <T className="text-[12px]">{value}%</T>
    </View>
  );
}
