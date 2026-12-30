import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Action, Pad, Segments, Table, type TableRow } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useTransaction } from '@/hooks/queries';
import { dueLabel, inDays } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function PayLater() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useTransaction(id);
  const [count, setCount] = useState<4 | 6 | 12>(4);
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const total = query.data?.amountMinor ?? 0;
  const each = Math.ceil(total / count);
  const gap = count === 4 ? 14 : 30;
  const rows: TableRow[] = Array.from({ length: Math.min(count, 6) }, (_, i) => [i === 0 ? 'Today' : dueLabel(inDays(gap * i)), formatNaira(Math.floor(total / count) + (i < total % count ? 1 : 0))]);
  return (
    <Screen back title="Pay over time" footer={<Action label="Confirm plan" disabled={!total} onPress={() => setSpec({ op: 'plan.create', input: { transactionId: id, payments: count }, title: `${count} payments`, body: query.data!.title, rows: [['Purchase', formatNaira(total)], ['Back to you now', formatNaira(total - Math.floor(total / count) - (total % count > 0 ? 1 : 0))]], action: 'Start plan', done: 'Plan started' })} />}>
      <QueryState query={query}>
        {(tx) => (
          <>
            <Pad className="pb-3"><T className="text-[24px]">{count} payments of about NGN {formatNaira(each).slice(1)}</T><T className="text-[13px] text-muted">{tx.title} · no interest in this simulation.</T></Pad>
            <View className="pb-3"><Segments options={[[4, '4 payments'], [6, '6 months'], [12, '12 months']]} value={count} onChange={setCount} /></View>
            <Table rows={rows} />
          </>
        )}
      </QueryState>
      <PaySheet spec={spec} onClose={() => setSpec(null)} onDone={() => router.back()} />
    </Screen>
  );
}
