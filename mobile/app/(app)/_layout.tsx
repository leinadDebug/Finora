import { Stack } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { useSettings } from '@/stores/settings';

export default function AppLayout() {
  const { colors } = useTheme();
  const still = useSettings((s) => s.reduceMotion);
  return <Stack screenOptions={{ headerShown: false, animation: still ? 'fade' : 'default', contentStyle: { backgroundColor: colors.canvas } }} />;
}
