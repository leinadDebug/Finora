import { router } from 'expo-router';
import { Camera, Users } from 'lucide-react-native';
import { View } from 'react-native';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useHub } from '@/hooks/useHub';
import { formatNaira } from '@/utils/money';

export const totalOwed = (balances: Record<string, number>) => Object.values(balances).reduce((a, b) => a + b, 0);
export const owedLabel = (net: number) => net === 0 ? 'Settled up' : `${net > 0 ? 'You’re owed' : 'You owe'} ${formatNaira(Math.abs(net), { decimals: false })}`;

export default function Groups() {
  const hub = useHub();
  return (
    <Screen back title="Groups" subtitle="Split trips, rent and nights out." footer={<Button label="New group" onPress={() => router.push('/groups/new')} />}>
      <QueryState query={hub}>
        {(h) => {
          const net = h.groups.reduce((n, g) => n + totalOwed(g.balances), 0);
          return (
            <>
              <View className="px-[22px]">
                <T className="text-[13px] text-muted">{net >= 0 ? 'Overall, you are owed' : 'Overall, you owe'}</T>
                <BigMoney minor={Math.abs(net)} size={38} />
              </View>
              <SectionHeader title="Your groups" />
              <Panel className="py-1">
                {h.groups.map((g) => <Row key={g.id} leading={<IconTile icon={Users} />} title={g.name} subtitle={`${g.memberIds.length + 1} people`} trailing={<Naira className="text-[12.5px] text-muted">{owedLabel(totalOwed(g.balances))}</Naira>} onPress={() => router.push(`/groups/${g.id}`)} />)}
                {!h.groups.length && <Row title="No groups yet" />}
              </Panel>
              <SectionHeader title="Quick split" />
              <Panel className="py-1"><Row leading={<IconTile icon={Camera} />} title="Split a receipt" subtitle="Enter the items and who had what" chevron onPress={() => router.push('/groups/receipt')} /></Panel>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
