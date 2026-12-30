import { ActivityIndicator, Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/hooks/useTheme';
import { haptic } from '@/utils/haptics';
import { Press } from './Motion';
import { T } from './Text';

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon: Icon }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'text' | 'danger'; loading?: boolean; disabled?: boolean; icon?: LucideIcon;
}) {
  const { colors } = useTheme();
  const off = disabled || loading;
  const bg = { primary: 'bg-ink', secondary: 'bg-chip', text: '', danger: 'bg-chip' }[variant];
  const fg = { primary: 'text-inverse', secondary: 'text-ink', text: 'text-accent', danger: 'text-negative' }[variant];
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => { haptic.tap(); onPress(); }}
      className={`h-[52px] flex-row items-center justify-center rounded-full px-5 ${bg}`}
      style={{ opacity: disabled && !loading ? 0.4 : 1 }}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? colors.inverse : colors.ink} /> : (
        <View className="flex-row items-center gap-2">
          {Icon && <Icon size={17} color={variant === 'primary' ? colors.inverse : colors.ink} strokeWidth={1.7} />}
          <T className={`text-[16px] ${fg}`}>{label}</T>
        </View>
      )}
    </Press>
  );
}

export function IconButton({ icon: Icon, label, onPress, badge }: { icon: LucideIcon; label: string; onPress: () => void; badge?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { haptic.tap(); onPress(); }} hitSlop={4} className="h-10 w-10 items-center justify-center rounded-full bg-panel active:opacity-60">
      <Icon size={18} color={colors.ink} strokeWidth={1.6} />
      {badge && <View className="absolute right-[9px] top-[9px] h-2 w-2 rounded-full bg-accent" />}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon: Icon }: { label: string; active?: boolean; onPress: () => void; icon?: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={() => { haptic.tap(); onPress(); }} className={`h-9 flex-row items-center gap-1.5 rounded-full px-4 ${active ? 'bg-ink' : 'bg-panel'}`}>
      {Icon && <Icon size={14} color={active ? colors.inverse : colors.ink} />}
      <T className={`text-[13px] ${active ? 'text-inverse' : 'text-ink'}`}>{label}</T>
    </Pressable>
  );
}
