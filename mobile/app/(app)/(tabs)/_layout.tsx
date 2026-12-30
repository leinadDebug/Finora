import { Tabs } from 'expo-router';
import { CreditCard, House, TextAlignStart, UserRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { haptic } from '@/utils/haptics';

const TABS = [
  { name: 'index', title: 'Home', icon: House },
  { name: 'cards', title: 'Cards', icon: CreditCard },
  { name: 'activity', title: 'Activity', icon: TextAlignStart },
  { name: 'profile', title: 'Profile', icon: UserRound },
];

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptic.tap() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.canvas, borderTopColor: colors.line, height: 68 + insets.bottom, paddingTop: 8, elevation: 0 },
        tabBarLabelStyle: { fontFamily: FONT, fontSize: 11, marginTop: 2 },
      }}
    >
      {TABS.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <Icon size={21} color={color} strokeWidth={focused ? 2.2 : 1.5} /> }} />
      ))}
    </Tabs>
  );
}
