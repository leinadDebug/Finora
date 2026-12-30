import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { AmountCard, Badge, Segments } from '@/components/ui/Kit';
import { Money, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { iconFor } from '@/constants/icons';
import { useHub, useOp } from '@/hooks/useHub';
import { dueLabel, inDays } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

export default function Bills() {
  const hub = useHub();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [days, setDays] = useState('7');
  const add = useOp('bill.add', () => setAdding(false));
  const due = hub.data?.bills.filter((b) => !b.paidAt) ?? [];
  return (
    <Screen back title="Bills" subtitle={hub.data ? `${formatNaira(due.reduce((n, b) => n + b.amountMinor, 0), { decimals: false }).replace('₦', 'NGN ')} due soon.` : undefined}
      footer={<Button label="Add a bill" onPress={() => { add.reset(); setName(''); setAccount(''); setAmount(''); setAdding(true); }} />}>
      <QueryState query={hub}>
        {(h) => (
          <>
            <SectionHeader title="Due soon" action="Scheduled" onAction={() => router.push('/scheduled')} />
            <Panel className="py-1">
              {due.map((b) => <Row key={b.id} leading={<IconTile icon={iconFor(b.icon)} />} title={b.name} subtitle={`Due ${dueLabel(b.due)}${b.autopay ? ' · Autopay' : ''}`} trailing={<Money minor={b.amountMinor} className="text-[14px]" />} onPress={() => router.push(`/bill/${b.id}`)} />)}
              {!due.length && <Row title="Nothing due" subtitle="You’re all caught up." />}
            </Panel>
            {h.bills.some((b) => b.paidAt) && (
              <>
                <SectionHeader title="Paid" />
                <Panel className="py-1">{h.bills.filter((b) => b.paidAt).map((b) => <Row key={b.id} leading={<IconTile icon={iconFor(b.icon)} />} title={b.name} subtitle={b.account} trailing={<Badge label="Paid" tone="good" />} />)}</Panel>
              </>
            )}
            <SectionHeader title="Recurring" />
            <Panel className="py-1"><Row title="Subscriptions" subtitle={`${h.subscriptions.length} services`} chevron onPress={() => router.push('/subscriptions')} /></Panel>
          </>
        )}
      </QueryState>
      <Sheet visible={adding} title="Add a bill" onClose={() => setAdding(false)}>
        <View className="gap-3">
          <Input value={name} onChangeText={setName} placeholder="Biller" accessibilityLabel="Biller" />
          <Input value={account} onChangeText={setAccount} placeholder="Meter, decoder or account number" accessibilityLabel="Bill account" />
          <View className="-mx-[22px]"><AmountCard label="Amount" value={amount} onChange={setAmount} /></View>
          <Naira className="text-[12.5px] text-muted">Due in</Naira>
          <View className="-mx-[22px]"><Segments options={[['3', '3 days'], ['7', '1 week'], ['30', '1 month']]} value={days} onChange={setDays} /></View>
          <ErrorText error={add.error} />
          <Button label="Save bill" loading={add.isPending} disabled={!name.trim() || !account.trim() || toMinor(amount) <= 0} onPress={() => add.mutate({ name, account, amountMinor: toMinor(amount), due: inDays(Number(days)) })} />
        </View>
      </Sheet>
    </Screen>
  );
}
