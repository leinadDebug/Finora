import { useColorScheme } from 'react-native';
import { dark, light } from '@/constants/theme';
import { useSettings } from '@/stores/settings';

export function useTheme() {
  const appearance = useSettings((s) => s.appearance);
  const system = useColorScheme();
  const isDark = appearance === 'dark' || (appearance === 'system' && system === 'dark');
  return { isDark, colors: isDark ? dark : light };
}
