import { router } from 'expo-router';
import { ArrowUpFromLine, Coins, Plus, Repeat } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Ring } from '@/components/charts/Ring';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button, Chip } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Segments, ToggleRow } from '@/components/ui/Kit';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira, toMinor } from '@/utils/money';

export default function Savings() {
  const hub = useHub();
  const [move, setMove] = useState<'add' | 'withdraw' | null>(null);
  const [creating, setCreating] = useState(false);
  const [goalId, setGoalId] = useState('');
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const flag = useOp('flag.set');
  const create = useOp('goal.create', () => setCreating(false));
  const open = (direction: 'add' | 'withdraw', id?: string) => { setAmount(''); setGoalId(id ?? hub.data?.goals[0]?.id ?? ''); setMove(direction); };
  const goal = hub.data?.goals.find((g) => g.id === goalId);
  const review = () => {
    const amountMinor = toMinor(amount);
    const adding = move === 'add';
    setMove(null);
    setSpec({
      op: 'goal.move', input: { goalId, amountMinor, direction: move }, title: `${adding ? 'Save' : 'Withdraw'} ${formatNaira(amountMinor)}`,
      rows: [['Goal', goal!.name], [adding ? 'From' : 'To', 'Finora balance']], action: adding ? 'Save money' : 'Withdraw', done: adding ? 'Saved' : 'Withdrawn',
    });
  };

  return (
    <Screen back title="Savings">
      <QueryState query={hub}>
        {(h) => (
          <>
            <View className="px-[22px] pb-2">
              <T className="text-[13px] text-muted">Total saved</T>
              <BigMoney minor={h.goals.reduce((n, g) => n + g.savedMinor, 0)} size={38} sensitive />
              <View className="mt-2 flex-row gap-2">
                <Chip icon={Plus} label="Add" onPress={() => open('add')} />
                <Chip icon={ArrowUpFromLine} label="Withdraw" onPress={() => open('withdraw')} />
                <Chip icon={Repeat} label="Round-ups" onPress={() => router.push('/roundups')} />
              </View>
            </View>
            <SectionHeader title="Goals" action="New goal" onAction={() => { create.reset(); setName(''); setAmount(''); setCreating(true); }} />
            <Panel className="py-1">
              {h.goals.map((g) => <Row key={g.id} leading={<Ring size={42} value={Math.round((g.savedMinor / g.targetMinor) * 100)} />} title={g.name} subtitle={`${formatNaira(g.savedMinor, { decimals: false })} of ${formatNaira(g.targetMinor, { decimals: false })}`} chevron onPress={() => open('add', g.id)} />)}
              {!h.goals.length && <Row title="No goals yet" subtitle="Create one to start saving." />}
            </Panel>
            <SectionHeader title="Automations" />
            <Panel className="py-1">
              <ToggleRow icon={Coins} title="Round-ups" subtitle="Spare change from card purchases" value={!!h.flags.roundups} onChange={(value) => flag.mutate({ key: 'roundups', value })} />
            </Panel>
          </>
        )}
      </QueryState>
      <Sheet visible={!!move} title={move === 'add' ? 'Add to savings' : 'Withdraw'} onClose={() => setMove(null)}>
        <View className="-mx-[22px] gap-3">
          <Segments options={(hub.data?.goals ?? []).map((g) => [g.id, g.name] as const)} value={goalId} onChange={setGoalId} />
          <AmountCard label="Amount" value={amount} onChange={setAmount} hint={goal ? `${formatNaira(goal.savedMinor)} saved` : undefined} />
          <View className="px-[22px]"><Action label="Review" disabled={!goal || toMinor(amount) <= 0} onPress={review} /></View>
        </View>
      </Sheet>
      <Sheet visible={creating} title="New goal" onClose={() => setCreating(false)}>
        <Input value={name} onChangeText={setName} placeholder="What are you saving for?" accessibilityLabel="Goal name" />
        <View className="-mx-[22px] py-3"><AmountCard label="Target" value={amount} onChange={setAmount} /></View>
        <ErrorText error={create.error} />
        <Button label="Create goal" loading={create.isPending} disabled={!name.trim() || toMinor(amount) <= 0} onPress={() => create.mutate({ name, targetMinor: toMinor(amount) })} />
      </Sheet>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
