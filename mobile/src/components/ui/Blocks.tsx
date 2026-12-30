import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, View, type DimensionValue } from 'react-native';
import { GUTTER } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { haptic } from '@/utils/haptics';
import { Button } from './Button';
import { T } from './Text';

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-[22px] bg-panel ${className}`} style={{ marginHorizontal: GUTTER }}>{children}</View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mb-3 mt-6 flex-row items-center justify-between" style={{ paddingHorizontal: GUTTER }}>
      <T accessibilityRole="header" className="text-[16px]">{title}</T>
      {action && <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}><T className="text-[13px] text-muted">{action}</T></Pressable>}
    </View>
  );
}

export function IconTile({ icon: Icon, round }: { icon: LucideIcon; round?: boolean }) {
  const { colors } = useTheme();
  return <View className={`h-10 w-10 items-center justify-center bg-chip ${round ? 'rounded-full' : 'rounded-[13px]'}`}><Icon size={18} color={colors.muted} strokeWidth={1.6} /></View>;
}

export function Row({ leading, title, subtitle, trailing, onPress, onLongPress, chevron }: {
  leading?: ReactNode; title: string; subtitle?: string; trailing?: ReactNode; onPress?: () => void; onLongPress?: () => void; chevron?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={() => { haptic.tap(); onPress?.(); }} onLongPress={onLongPress} className="min-h-[60px] flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-60">
      {leading}
      <View className="flex-1">
        <T className="text-[15px]" numberOfLines={1}>{title}</T>
        {subtitle ? <T className="mt-0.5 text-[12.5px] text-muted" numberOfLines={2}>{subtitle}</T> : null}
      </View>
      {trailing}
      {chevron && <ChevronRight size={16} color={colors.faint} />}
    </Pressable>
  );
}

export function Skeleton({ height, width = '100%', radius = 14 }: { height: number; width?: DimensionValue; radius?: number }) {
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: native }),
      Animated.timing(opacity, { toValue: 0.5, duration: 600, useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={{ opacity, width, height }}><View className="flex-1 bg-chip" style={{ borderRadius: radius }} /></Animated.View>;
}
export const SkeletonList = ({ rows = 3 }: { rows?: number }) => (
  <View accessibilityLabel="Loading" className="gap-3" style={{ paddingHorizontal: GUTTER }}>
    {Array.from({ length: rows }, (_, i) => <Skeleton key={i} height={60} />)}
  </View>
);

export function EmptyState({ icon: Icon, title, body, action, onAction }: { icon: LucideIcon; title: string; body?: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View className="items-center px-10 py-10">
      <Icon size={28} color={colors.faint} strokeWidth={1.4} />
      <T className="mt-3 text-center text-[17px]">{title}</T>
      {body && <T className="mt-1 text-center text-[13px] leading-5 text-muted">{body}</T>}
      {action && onAction && <View className="mt-5"><Button label={action} variant="secondary" onPress={onAction} /></View>}
    </View>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <T accessibilityRole="alert" className="py-2 text-center text-[13px] leading-5 text-negative">{error instanceof Error ? error.message : String(error)}</T>;
}
