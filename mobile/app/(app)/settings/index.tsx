import { router } from 'expo-router';
import { ArrowDownToLine, Bell, Gauge, Landmark, Palette, ShieldCheck, Sparkles, UserRound, Wallet, XCircle, BadgeCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api/services';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { clearCache } from '@/hooks/queryClient';
import { passcode } from '@/stores/passcode';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';

const GROUPS = [
  ['Account', [['Personal info', UserRound, '/settings/personal'], ['Verify identity', BadgeCheck, '/verify'], ['Account and budget', Wallet, '/settings/account'], ['Linked banks', Landmark, '/banks'], ['Direct deposit', ArrowDownToLine, '/direct-deposit'], ['Limits', Gauge, '/limits']]],
  ['Preferences', [['Notifications', Bell, '/settings/notifications'], ['Security', ShieldCheck, '/settings/security'], ['Appearance', Palette, '/settings/appearance'], ['What’s new', Sparkles, '/whats-new'], ['Close account', XCircle, '/close-account']]],
] as const;

export default function Settings() {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const logout = async () => {
    setBusy(true);
    await api.logout().catch(() => {}); // Sign out locally even when offline.
    await clearCache();
    await passcode.clear().catch(() => {});
    useSettings.getState().set({ passcodeOn: false, biometricLock: false, recentSearches: [] });
    await useSession.getState().signOut();
  };
  return (
    <Screen back title="Settings">
      {GROUPS.map(([heading, rows]) => (
        <View key={heading}>
          <SectionHeader title={heading} />
          <Panel className="py-1">{rows.map(([title, icon, path]) => <Row key={path} leading={<IconTile icon={icon} />} title={title} chevron onPress={() => router.push(path)} />)}</Panel>
        </View>
      ))}
      <View className="px-[22px] pt-5"><Button label="Log out" variant="text" onPress={() => setConfirm(true)} /></View>
      <T className="text-center text-[12px] text-faint">Finora 1.1 · simulated money only</T>
      <Confirm visible={confirm} title="Log out?" body="Saved data and your passcode on this phone will be cleared." action="Log out" loading={busy} onClose={() => setConfirm(false)} onConfirm={() => void logout()} />
    </Screen>
  );
}
