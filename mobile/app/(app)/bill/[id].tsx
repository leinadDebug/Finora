import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Button } from '@/components/ui/Button';
import { Action, AmountCard, Hero, Segments, Table } from '@/components/ui/Kit';
import { BigMoney } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { iconFor } from '@/constants/icons';
import { useHub } from '@/hooks/useHub';
import { dueLabel } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

export default function BillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hub = useHub();
  const bill = hub.data?.bills.find((b) => b.id === id);
  const [mode, setMode] = useState<'full' | 'other'>('full');
  const [other, setOther] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const amountMinor = mode === 'full' ? bill?.amountMinor ?? 0 : toMinor(other);
  const pay = () => setSpec({
    op: 'bill.pay', input: { billId: id, amountMinor }, title: `Pay ${formatNaira(amountMinor)}`, body: bill!.name,
    rows: [['Account', bill!.account], ['From', 'Finora balance'], ['Fee', formatNaira(0)]], action: `Pay ${formatNaira(amountMinor)}`, done: 'Bill paid',
  });
  return (
    <Screen back footer={bill && !bill.paidAt && (
      <>
        <Action label={`Pay ${formatNaira(amountMinor)}`} disabled={amountMinor <= 0} onPress={pay} />
        <Button label="Schedule for later" variant="text" onPress={() => router.push(`/schedule-new?title=${encodeURIComponent(bill.name)}&amount=${bill.amountMinor / 100}`)} />
      </>
    )}>
      <QueryState query={hub}>
        {() => !bill ? <T className="px-6 text-muted">Bill not found.</T> : (
          <>
            <Hero icon={iconFor(bill.icon)} title={bill.name} />
            <View className="items-center pb-4"><BigMoney minor={bill.amountMinor} size={38} /><T className="text-[13px] text-muted">{bill.paidAt ? 'Paid' : `Due ${dueLabel(bill.due)}`}</T></View>
            {!bill.paidAt && <View className="pb-4"><Segments center options={[['full', 'Full amount'], ['other', 'Other']]} value={mode} onChange={setMode} /></View>}
            {mode === 'other' && <View className="pb-4"><AmountCard label="Amount to pay" value={other} onChange={setOther} /></View>}
            <Table rows={[['Account', bill.account], ['Pay from', 'Finora balance'], ['Autopay', bill.autopay ? 'On' : 'Off']]} />
          </>
        )}
      </QueryState>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
