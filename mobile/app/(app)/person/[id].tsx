import { router, useLocalSearchParams } from 'expo-router';
import { Gift, Users } from 'lucide-react-native';
import { View } from 'react-native';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Money } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useBeneficiaries, useHistory } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const person = useBeneficiaries().data?.find((p) => p.id === id);
  const history = useHistory({ q: person?.name });
  const items = (person && history.data?.pages[0].items.filter((t) => t.beneficiaryId === id)) || [];
  const sum = (direction: 'in' | 'out') => items.filter((t) => t.direction === direction).reduce((n, t) => n + t.amountMinor, 0);
  const groups = useHub().data?.groups.filter((g) => g.memberIds.includes(id)) ?? [];
  if (!person) return <Screen back><T className="px-6 text-muted">Person not found.</T></Screen>;
  return (
    <Screen back>
      <View className="items-center pb-4">
        <Avatar seed={person.avatar} name={person.name} size={84} />
        <T className="mt-3 text-[24px]">{person.name}</T>
        <T className="text-[13px] text-muted">@{person.username} · {person.bankName}</T>
      </View>
      <View className="flex-row gap-3 px-[22px] pb-4">
        <View className="flex-1"><Button label="Pay" onPress={() => router.push(`/amount?mode=send&beneficiaryId=${id}`)} /></View>
        <View className="flex-1"><Button label="Request" variant="secondary" onPress={() => router.push(`/amount?mode=request&beneficiaryId=${id}`)} /></View>
      </View>
      <Panel className="flex-row p-4">
        <View className="flex-1"><T className="text-[12px] text-muted">You sent</T><Money minor={sum('out')} className="text-[16px]" /></View>
        <View className="flex-1 border-l border-line pl-4"><T className="text-[12px] text-muted">You received</T><Money minor={sum('in')} className="text-[16px]" /></View>
      </Panel>
      <SectionHeader title="Between you" />
      <Panel className="py-1">
        {items.slice(0, 6).map((t) => <TransactionRow key={t.id} tx={t} />)}
        {!items.length && <Row title="No payments yet" />}
        {groups.map((g) => <Row key={g.id} leading={<IconTile icon={Users} />} title={g.name} subtitle="Group" chevron onPress={() => router.push(`/groups/${g.id}`)} />)}
        <Row leading={<IconTile icon={Gift} />} title="Send a gift" chevron onPress={() => router.push(`/gift?beneficiaryId=${id}`)} />
      </Panel>
    </Screen>
  );
}
