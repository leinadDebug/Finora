import { router } from 'expo-router';
import { ArrowLeftRight, Globe, Landmark, Plus, Wallet as WalletIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { Ring } from '@/components/charts/Ring';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Chip } from '@/components/ui/Button';
import { BigMoney, Money, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAccount } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatFx, formatNaira } from '@/utils/money';

export default function WalletScreen() {
  const account = useAccount();
  const hub = useHub();
  return (
    <Screen back title="Wallet" subtitle="Your money across every account.">
      <QueryState query={hub}>
        {(h) => {
          const balance = account.data?.balanceMinor ?? 0;
          const saved = h.goals.reduce((n, g) => n + g.savedMinor, 0);
          return (
            <>
              <Panel className="p-4">
                <T className="text-[12.5px] text-muted">Total in naira</T>
                <BigMoney minor={balance + saved} size={34} sensitive />
                <View className="mt-2 flex-row gap-2">
                  <Chip icon={Plus} label="Add money" onPress={() => router.push('/add-money')} />
                  <Chip icon={ArrowLeftRight} label="Move" onPress={() => router.push('/cashout')} />
                  <Chip icon={Globe} label="Convert" onPress={() => router.push('/convert')} />
                </View>
              </Panel>
              <SectionHeader title="Accounts" action="Manage" onAction={() => router.push('/banks')} />
              <Panel className="py-1">
                <Row leading={<IconTile icon={WalletIcon} />} title="Finora balance" subtitle="Available now" trailing={<Money minor={balance} sensitive className="text-[14px]" />} />
                {(['USD', 'GBP', 'EUR'] as const).filter((c) => h.wallets[c] > 0).map((c) => (
                  <Row key={c} leading={<IconTile icon={Globe} />} title={`${c} wallet`} subtitle="Simulated currency" trailing={<T className="text-[14px]">{formatFx(h.wallets[c], c)}</T>} onPress={() => router.push('/convert')} />
                ))}
                {h.banks.map((b) => <Row key={b.id} leading={<IconTile icon={Landmark} />} title={`${b.name} ${b.type}`} subtitle={`•••• ${b.last4}`} trailing={<Money minor={b.balanceMinor} sensitive className="text-[14px]" />} onPress={() => router.push('/banks')} />)}
              </Panel>
              <SectionHeader title="Savings goals" action="New goal" onAction={() => router.push('/savings')} />
              <Panel className="py-1">
                {h.goals.map((g) => <Row key={g.id} leading={<Ring size={40} value={Math.round((g.savedMinor / g.targetMinor) * 100)} />} title={g.name} trailing={<Naira className="text-[12.5px] text-muted">{`${formatNaira(g.savedMinor, { decimals: false })} of ${formatNaira(g.targetMinor, { decimals: false })}`}</Naira>} onPress={() => router.push('/savings')} />)}
                {!h.goals.length && <Row title="No goals yet" subtitle="Tap New goal to start saving." />}
              </Panel>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
