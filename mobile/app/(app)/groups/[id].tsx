import { useLocalSearchParams } from 'expo-router';
import { Receipt } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorText, IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { AmountCard, Radio, Segments } from '@/components/ui/Kit';
import { Money, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { useBeneficiaries } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira, toMinor } from '@/utils/money';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hub = useHub();
  const people = useBeneficiaries().data ?? [];
  const group = hub.data?.groups.find((g) => g.id === id);
  const nameOf = (m: string) => (m === 'me' ? 'You' : people.find((p) => p.id === m)?.name.split(' ')[0] ?? 'Someone');
  const members = ['me', ...(group?.memberIds ?? [])];
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('me');
  const [split, setSplit] = useState<string[]>([]);
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const add = useOp('expense.add', () => setAdding(false));
  const remind = useOp('group.remind', () => toast('Reminder sent'));

  return (
    <Screen back title={group?.name} footer={group && <Button label="Add an expense" onPress={() => { add.reset(); setTitle(''); setAmount(''); setPaidBy('me'); setSplit(members); setAdding(true); }} />}>
      <QueryState query={hub}>
        {() => !group ? <T className="px-6 text-muted">Group not found.</T> : (
          <>
            <SectionHeader title="Balances" action="Remind all" onAction={() => remind.mutate({ groupId: id })} />
            <Panel className="py-1">
              {group.memberIds.map((m) => {
                const person = people.find((p) => p.id === m);
                const owed = group.balances[m] ?? 0;
                return <Row key={m} leading={<Avatar seed={person?.avatar} name={person?.name ?? '?'} size={38} />} title={person?.name ?? 'Member'}
                  subtitle={owed === 0 ? 'Settled up' : owed > 0 ? 'Owes you' : 'You owe'}
                  trailing={owed === 0 ? undefined : <View className="items-end"><Money minor={Math.abs(owed)} className={`text-[14px] ${owed > 0 ? 'text-positive' : 'text-ink'}`} /><T className="text-[12px] text-accent">Settle</T></View>}
                  onPress={owed === 0 ? undefined : () => setSpec({ op: 'group.settle', input: { groupId: id, memberId: m }, title: `${owed > 0 ? 'Record payment of' : 'Pay'} ${formatNaira(Math.abs(owed))}`, body: owed > 0 ? `Simulates ${nameOf(m)} paying you.` : `To ${nameOf(m)}`, rows: [['Group', group.name], ['Amount', formatNaira(Math.abs(owed))]], action: owed > 0 ? 'Mark as paid' : 'Pay', done: 'Settled' })} />;
              })}
            </Panel>
            <SectionHeader title="Expenses" />
            <Panel className="py-1">
              {[...group.expenses].reverse().map((e) => <Row key={e.id} leading={<IconTile icon={Receipt} />} title={e.title} subtitle={`${nameOf(e.paidBy)} paid · split ${Object.keys(e.split).length} ways`} trailing={<Money minor={e.amountMinor} className="text-[14px]" />} />)}
              {!group.expenses.length && <Row title="No expenses yet" />}
            </Panel>
          </>
        )}
      </QueryState>
      <Sheet visible={adding} title="Add an expense" onClose={() => setAdding(false)}>
        <View className="gap-3">
          <Input value={title} onChangeText={setTitle} placeholder="What was it?" accessibilityLabel="Expense name" />
          <View className="-mx-[22px]"><AmountCard label="Amount" value={amount} onChange={setAmount} /></View>
          <T className="text-[12.5px] text-muted">Paid by</T>
          <View className="-mx-[22px]"><Segments options={members.map((m) => [m, nameOf(m)] as const)} value={paidBy} onChange={setPaidBy} /></View>
          <T className="text-[12.5px] text-muted">Split between</T>
          <View className="-mx-[22px]">
            {members.map((m) => <Row key={m} title={nameOf(m)} trailing={<View className="flex-row items-center gap-3">{split.includes(m) && <Naira className="text-[12.5px] text-muted">{formatNaira(Math.floor(toMinor(amount) / split.length))}</Naira>}<Radio on={split.includes(m)} /></View>} onPress={() => setSplit(split.includes(m) ? split.filter((x) => x !== m) : [...split, m])} />)}
          </View>
          <ErrorText error={add.error} />
          <Button label="Save expense" loading={add.isPending} disabled={!title.trim() || toMinor(amount) <= 0 || !split.length} onPress={() => add.mutate({ groupId: id, title, amountMinor: toMinor(amount), paidBy, split })} />
        </View>
      </Sheet>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
