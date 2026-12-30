import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Avatar } from '@/components/ui/Avatar';
import { Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Bar, Pad, QuickAmounts } from '@/components/ui/Kit';
import { BigMoney, Money, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { useHub } from '@/hooks/useHub';
import { dueLabel } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

export default function PoolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hub = useHub();
  const pool = hub.data?.pools.find((p) => p.id === id);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('5000');
  const [note, setNote] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const raised = pool?.contributions.reduce((n, c) => n + c.amountMinor, 0) ?? 0;
  const chip = () => {
    setOpen(false);
    setSpec({ op: 'pool.chip', input: { poolId: id, amountMinor: toMinor(amount), note }, title: `Chip in ${formatNaira(toMinor(amount))}`, body: pool!.name, rows: [['From', 'Finora balance'], ['Note', note || 'None']], action: 'Chip in', done: 'You chipped in' });
  };
  return (
    <Screen back title={pool?.name} footer={pool && (
      <>
        <Action label="Chip in" onPress={() => setOpen(true)} />
        <Button label="Share" variant="text" onPress={() => void Share.share({ message: `Chip in to “${pool.name}” on Finora (demo).` }).catch(() => {})} />
      </>
    )}>
      <QueryState query={hub}>
        {() => !pool ? <T className="px-6 text-muted">Pool not found.</T> : (
          <>
            <Pad className="gap-2">
              <BigMoney minor={raised} size={38} />
              <Naira className="text-[13px] text-muted">{`of ${formatNaira(pool.goalMinor, { decimals: false })} · ends ${dueLabel(pool.ends)}`}</Naira>
              <Bar value={(raised / pool.goalMinor) * 100} />
            </Pad>
            <SectionHeader title="Contributions" />
            <Panel className="py-1">
              {pool.contributions.map((c, n) => <Row key={n} leading={<Avatar seed={pool.showNames ? c.avatar : ''} name={pool.showNames ? c.name : '?'} size={38} />} title={pool.showNames ? c.name : 'Someone'} subtitle={pool.allowNotes ? c.note || undefined : undefined} trailing={<Money minor={c.amountMinor} className="text-[14px]" />} />)}
              {!pool.contributions.length && <Row title="Nothing yet" subtitle="Be the first to chip in." />}
            </Panel>
          </>
        )}
      </QueryState>
      <Sheet visible={open} title="Chip in" onClose={() => setOpen(false)}>
        <View className="gap-3">
          <View className="-mx-[22px]"><AmountCard label="Amount" value={amount} onChange={setAmount} /></View>
          <View className="-mx-[22px]"><QuickAmounts values={[2000, 5000, 10000]} current={amount} onPick={setAmount} /></View>
          {pool?.allowNotes && <Input value={note} onChangeText={setNote} maxLength={80} placeholder="Add a note" accessibilityLabel="Note" />}
          <Button label="Review" disabled={toMinor(amount) <= 0} onPress={chip} />
        </View>
      </Sheet>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
