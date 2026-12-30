import { Redirect, router } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Bell, Eye, EyeOff, LayoutGrid, PiggyBank, Plus, Receipt, ReceiptText, ScanLine, Search, Users, Wallet } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { SpendCard } from '@/components/dashboard/SpendCard';
import { PeopleStrip, recentPeople } from '@/components/payments/PeopleStrip';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, Panel, SectionHeader, Skeleton } from '@/components/ui/Blocks';
import { Chip, IconButton } from '@/components/ui/Button';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAccount, useAnalytics, useBeneficiaries, useNotifications, useRecent } from '@/hooks/queries';
import { useTheme } from '@/hooks/useTheme';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';
import { greeting } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function Home() {
  const user = useSession((s) => s.user)!;
  const { hideBalances, set } = useSettings();
  const { colors } = useTheme();
  const account = useAccount();
  const analytics = useAnalytics();
  const people = useBeneficiaries();
  const recent = useRecent(3);
  const unread = useNotifications().data?.some((n) => !n.read);
  const introDone = useSettings((s) => s.introDone);
  const net = analytics.data?.netMinor ?? 0;

  if (!introDone) return <Redirect href="/intro" />;

  return (
    <Screen tab>
      <View className="flex-row items-center gap-3 px-[22px] pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/profile')}>
          <Avatar seed={user.avatar} name={`${user.firstName} ${user.lastName}`} size={42} />
        </Pressable>
        <View className="flex-1">
          <T className="text-[12.5px] text-muted">{greeting()}</T>
          <T className="text-[16px]" numberOfLines={1}>{user.firstName}</T>
        </View>
        <IconButton icon={ScanLine} label="Scan to pay" onPress={() => router.push('/scan')} />
        <IconButton icon={Search} label="Search" onPress={() => router.push('/search')} />
        <IconButton icon={Bell} label={unread ? 'Notifications, unread' : 'Notifications'} badge={unread} onPress={() => router.push('/notifications')} />
      </View>

      <View className="px-[22px] pb-5 pt-7">
        <Pressable accessibilityRole="button" accessibilityLabel={hideBalances ? 'Show balance' : 'Hide balance'} onPress={() => set({ hideBalances: !hideBalances })} hitSlop={8} className="flex-row items-center gap-2 self-start">
          <T className="text-[14px] text-muted">Total balance</T>
          {hideBalances ? <EyeOff size={13} color={colors.faint} /> : <Eye size={13} color={colors.faint} />}
        </Pressable>
        {account.data ? <BigMoney minor={account.data.balanceMinor} sensitive /> : <View className="my-2"><Skeleton height={44} width="70%" /></View>}
        {analytics.data && (
          <View className="flex-row items-center gap-2">
            <View className={`h-1.5 w-1.5 rounded-full ${net < 0 ? 'bg-negative' : 'bg-positive'}`} />
            <Naira className="text-[12.5px] text-muted">{hideBalances ? 'Monthly change hidden' : `${formatNaira(net, { sign: true })} this month`}</Naira>
          </View>
        )}
        <View className="mt-3 flex-row gap-2">
          <Chip icon={Wallet} label="Wallet" onPress={() => router.push('/wallet')} />
          <Chip icon={Receipt} label="Bills" onPress={() => router.push('/bills')} />
          <Chip icon={PiggyBank} label="Save" onPress={() => router.push('/savings')} />
        </View>
      </View>

      <QuickActions actions={[
        { label: 'Send', icon: ArrowUpRight, onPress: () => router.push('/recipient?mode=send') },
        { label: 'Request', icon: ArrowDownLeft, onPress: () => router.push('/recipient?mode=request') },
        { label: 'Add money', icon: Plus, onPress: () => router.push('/add-money') },
        { label: 'More', icon: LayoutGrid, onPress: () => router.push('/more') },
      ]} />
      <View className="mt-3">{analytics.data ? <SpendCard data={analytics.data} /> : <View className="px-[22px]"><Skeleton height={68} /></View>}</View>

      <SectionHeader title="Send again" action="See all" onAction={() => router.push('/recipient?mode=send')} />
      <QueryState query={people} rows={1}>
        {(list) => list.length ? <PeopleStrip people={recentPeople(list)} onSelect={(b) => router.push(`/amount?mode=send&beneficiaryId=${b.id}`)} />
          : <EmptyState icon={Users} title="No one saved yet" action="Add a beneficiary" onAction={() => router.push('/beneficiaries')} />}
      </QueryState>

      <SectionHeader title="Recent activity" action="See all" onAction={() => router.push('/activity')} />
      <QueryState query={recent}>
        {(page) => page.items.length ? <Panel className="py-1">{page.items.map((tx) => <TransactionRow key={tx.id} tx={tx} />)}</Panel>
          : <EmptyState icon={ReceiptText} title="Nothing here yet" body="Your payments will appear here." />}
      </QueryState>

    </Screen>
  );
}
