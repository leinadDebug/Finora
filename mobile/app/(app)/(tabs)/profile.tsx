import { router } from 'expo-router';
import { CreditCard, FileText, Gift, HelpCircle, QrCode, Settings, Share2, Star, UserRound } from 'lucide-react-native';
import { Share, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Chip, IconButton } from '@/components/ui/Button';
import { Money } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useHistory } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { useSession } from '@/stores/session';

export default function Profile() {
  const user = useSession((s) => s.user)!;
  const hub = useHub().data;
  const sent = useHistory({ direction: 'out' }).data?.pages[0].items ?? [];
  const received = useHistory({ direction: 'in' }).data?.pages[0].items ?? [];
  const sum = (items: typeof sent) => items.reduce((n, t) => n + t.amountMinor, 0);
  const items = [
    { title: 'Personal info', icon: UserRound, path: '/settings/personal' },
    { title: 'Payment methods', subtitle: hub ? `${hub.banks.length} linked banks` : undefined, icon: CreditCard, path: '/banks' },
    { title: 'Invite friends', icon: Gift, path: '/referral' },
    { title: 'Rewards', subtitle: 'Points and offers', icon: Star, path: '/rewards' },
    { title: 'Statements', subtitle: 'Monthly summaries', icon: FileText, path: '/statements' },
    { title: 'Help', icon: HelpCircle, path: '/help' },
  ] as const;
  return (
    <Screen tab right={<IconButton icon={Settings} label="Settings" onPress={() => router.push('/settings')} />}>
      <View className="items-center pb-5">
        <Avatar seed={user.avatar} name={`${user.firstName} ${user.lastName}`} size={84} />
        <T className="mt-3 text-[24px]">{user.firstName} {user.lastName}</T>
        <T className="text-[13px] text-muted">@{user.username}</T>
        <View className="mt-3 flex-row gap-2">
          <Chip icon={Share2} label="Share profile" onPress={() => void Share.share({ message: `Pay me on Finora (demo): @${user.username}` }).catch(() => {})} />
          <Chip icon={QrCode} label="My code" onPress={() => router.push('/scan?tab=code')} />
        </View>
      </View>
      <Panel className="flex-row p-4">
        <View className="flex-1"><T className="text-[12px] text-muted">Recent out</T><Money minor={sum(sent)} decimals={false} sensitive className="text-[14px]" /></View>
        <View className="flex-1 border-l border-line pl-3"><T className="text-[12px] text-muted">Recent in</T><Money minor={sum(received)} decimals={false} sensitive className="text-[14px]" /></View>
        <View className="flex-1 border-l border-line pl-3"><T className="text-[12px] text-muted">Rewards</T><T className="text-[14px]">{(hub?.points ?? 0).toLocaleString()} pts</T></View>
      </Panel>
      <View className="h-3" />
      <Panel className="py-1">
        {items.map((i) => <Row key={i.path} leading={<IconTile icon={i.icon} />} title={i.title} subtitle={'subtitle' in i ? i.subtitle : undefined} chevron onPress={() => router.push(i.path)} />)}
      </Panel>
    </Screen>
  );
}
