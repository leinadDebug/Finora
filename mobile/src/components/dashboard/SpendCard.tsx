import { router } from 'expo-router';
import { ChartNoAxesColumn } from 'lucide-react-native';
import { IconTile, Panel } from '@/components/ui/Blocks';
import { Naira } from '@/components/ui/Money';
import { T } from '@/components/ui/Text';
import { View, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import type { Analytics } from '@/types';
import { monthName } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export const comparison = (a: Analytics) => {
  if (a.changePercent === null) return 'first month tracked';
  if (a.changePercent === 0) return `same as ${monthName(a.previousMonth)}`;
  return `${Math.abs(a.changePercent)}% ${a.changePercent < 0 ? 'less' : 'more'} than ${monthName(a.previousMonth)}`;
};

export function SpendCard({ data }: { data: Analytics }) {
  const { colors } = useTheme();
  return (
    <Panel>
      <Pressable accessibilityRole="button" onPress={() => router.push('/insights')} className="flex-row items-center gap-3 p-3.5 active:opacity-60">
        <IconTile icon={ChartNoAxesColumn} />
        <View className="flex-1">
          <T className="text-[12.5px] text-muted">Spent this month</T>
          <Naira className="mt-0.5 text-[14px]" numberOfLines={2}>{`${formatNaira(data.spentMinor, { decimals: false })} · ${comparison(data)}`}</Naira>
        </View>
        <ChevronRight size={16} color={colors.faint} />
      </Pressable>
    </Panel>
  );
}
