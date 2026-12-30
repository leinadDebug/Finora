import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Press } from '@/components/ui/Motion';
import { T } from '@/components/ui/Text';
import { GUTTER } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { haptic } from '@/utils/haptics';

export interface Action { label: string; icon: LucideIcon; onPress: () => void; disabled?: boolean }

export function QuickActions({ actions }: { actions: Action[] }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row gap-2" style={{ paddingHorizontal: GUTTER }}>
      {actions.map(({ label, icon: Icon, onPress, disabled }) => (
        <Press outer={{ flex: 1 }} key={label} accessibilityRole="button" disabled={disabled} onPress={() => { haptic.tap(); onPress(); }} className="h-[86px] items-center justify-center rounded-[20px] bg-panel" style={{ opacity: disabled ? 0.4 : 1 }}>
          <View className="h-10 w-10 items-center justify-center rounded-full bg-chip"><Icon size={18} color={colors.ink} strokeWidth={1.5} /></View>
          <T className="mt-2 text-[12.5px]" numberOfLines={1}>{label}</T>
        </Press>
      ))}
    </View>
  );
}
