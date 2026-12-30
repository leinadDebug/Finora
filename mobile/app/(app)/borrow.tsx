import { Check, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Action, Notes, Segments, Table } from '@/components/ui/Kit';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { useHub } from '@/hooks/useHub';
import { dueLabel, inDays } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function Borrow() {
  const hub = useHub();
  const [amount, setAmount] = useState('50000');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const minor = Number(amount) * 100;
  const fee = Math.round(minor / 20);
  const open = hub.data?.plans.filter((p) => p.paid < p.dueMinor.length) ?? [];
  const hasLoan = open.some((p) => p.kind === 'loan');
  return (
    <Screen back title="Borrow" subtitle="A simulated short loan of up to NGN 200,000, repaid within 4 weeks."
      footer={!hasLoan && <Action label={`Borrow ${formatNaira(minor)}`} onPress={() => setSpec({ op: 'loan.borrow', input: { amountMinor: minor }, title: `Borrow ${formatNaira(minor)}`, rows: [['Flat fee (5%)', formatNaira(fee)], ['You pay back', formatNaira(minor + fee)], ['Due', dueLabel(inDays(28))]], action: 'Borrow', done: 'Money is in your balance' })} />}>
      <QueryState query={hub}>
        {() => (
          <>
            {!hasLoan && (
              <>
                <Panel className="p-4"><Naira className="text-[12.5px] text-muted">You’re borrowing</Naira><BigMoney minor={minor} size={36} /></Panel>
                <View className="py-3"><Segments options={[['10000', '10k'], ['20000', '20k'], ['50000', '50k'], ['100000', '100k'], ['200000', '200k']]} value={amount} onChange={setAmount} /></View>
                <Table rows={[['Flat fee (5%)', formatNaira(fee)], ['You pay back', formatNaira(minor + fee)], ['Due', dueLabel(inDays(28))]]} />
                <Notes items={[[Check, 'Test money only. No credit check happens.'], [Clock, 'Pay back early with no extra fee.']]} />
              </>
            )}
            {open.length > 0 && (
              <>
                <SectionHeader title="To repay" />
                <Panel className="py-1">
                  {open.map((p) => <Row key={p.id} title={p.title} subtitle={`${p.paid} of ${p.dueMinor.length} paid · tap to pay the next`} trailing={<Naira className="text-[14px]">{formatNaira(p.dueMinor[p.paid])}</Naira>}
                    onPress={() => setSpec({ op: 'plan.pay', input: { planId: p.id }, title: `Pay ${formatNaira(p.dueMinor[p.paid])}`, rows: [['Plan', p.title], ['Payment', `${p.paid + 1} of ${p.dueMinor.length}`]], action: 'Repay', done: 'Repayment made' })} />)}
                </Panel>
              </>
            )}
          </>
        )}
      </QueryState>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
