import { router } from 'expo-router';
import { ChevronLeft, CloudOff } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { GUTTER } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useOffline } from '@/stores/network';
import { IconButton } from './Button';
import { Appear } from './Motion';
import { T } from './Text';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function OfflineBanner() {
  const { colors } = useTheme();
  if (!useOffline()) return null;
  return (
    <View accessibilityRole="alert" className="mb-2 flex-row items-center justify-center gap-2 rounded-full bg-chip px-3 py-1.5" style={{ marginHorizontal: GUTTER }}>
      <CloudOff size={13} color={colors.muted} />
      <T className="text-[12px] text-muted">Offline · showing saved data, read only</T>
    </View>
  );
}

export function Screen({ children, title, subtitle, back, right, scroll = true, footer, tab }: {
  children: ReactNode; title?: string; subtitle?: string; back?: boolean; right?: ReactNode; scroll?: boolean; footer?: ReactNode; tab?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await client.refetchQueries({ type: 'active' });
    setRefreshing(false);
  };
  const heading = (
    <>
      {(back || right) && (
        <View className="h-12 flex-row items-center justify-between" style={{ paddingHorizontal: GUTTER }}>
          {back ? <IconButton icon={ChevronLeft} label="Back" onPress={goBack} /> : <View />}
          {right}
        </View>
      )}
      {title && (
        <View style={{ paddingHorizontal: GUTTER }} className="pb-4 pt-3">
          <T accessibilityRole="header" className="text-[30px]">{title}</T>
          {subtitle && <T className="mt-1 text-[14px] text-muted">{subtitle}</T>}
        </View>
      )}
    </>
  );
  return (
    // iOS adjusts its own scroll insets; Android draws edge to edge, so the keyboard needs padding.
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={{ flex: 1 }}>
    <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 6 }}>
      <OfflineBanner />
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.muted} />}>
          {heading}
          <Appear>{children}</Appear>
        </ScrollView>
      ) : (
        <View className="flex-1">{heading}{children}</View>
      )}
      {footer && <View style={{ paddingHorizontal: GUTTER, paddingBottom: Math.max(insets.bottom, 16), paddingTop: 8 }}>{footer}</View>}
      {!footer && !tab && <View style={{ height: insets.bottom }} />}
    </View>
    </KeyboardAvoidingView>
  );
}
