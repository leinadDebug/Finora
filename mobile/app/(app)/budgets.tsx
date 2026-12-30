import { useState } from 'react';
import { View } from 'react-native';
import { Ring } from '@/components/charts/Ring';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { AmountCard, Segments } from '@/components/ui/Kit';
import { Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { CATEGORY } from '@/constants/categories';
import { useAnalytics } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import type { Category } from '@/types';
import { monthName } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

const KEYS = ['food', 'shopping', 'transport', 'subscriptions', 'bills', 'other'] as const;

export default function Budgets() {
  const hub = useHub();
  const analytics = useAnalytics();
  const [category, setCategory] = useState<Category | null>(null);
  const [amount, setAmount] = useState('');
  const save = useOp('budget.category', () => setCategory(null));
  const a = analytics.data;
  const left = a ? a.budgetMinor - a.spentMinor : 0;
  const days = a ? a.daysInMonth - a.elapsedDays : 0;
  const edit = (c: Category) => { save.reset(); setAmount(hub.data?.budgets[c] ? String(hub.data.budgets[c] / 100) : ''); setCategory(c); };

  return (
    <Screen back title="Budgets" subtitle={a ? `${monthName(a.month)} · ${days} days left` : undefined}>
      {a && (
        <Panel className="flex-row items-center gap-4 p-4">
          <Ring size={56} value={Math.round((a.spentMinor / a.budgetMinor) * 100)} />
          <View className="flex-1">
            <Naira className="text-[18px]">{`${formatNaira(a.spentMinor, { decimals: false })} of ${formatNaira(a.budgetMinor, { decimals: false })}`}</Naira>
            <Naira className="text-[12px] text-muted">{left < 0 ? `${formatNaira(-left, { decimals: false })} over budget` : `About ${formatNaira(days ? Math.floor(left / days) : left, { decimals: false })} a day left to spend`}</Naira>
          </View>
        </Panel>
      )}
      <SectionHeader title="Categories" />
      <QueryState query={hub}>
        {(h) => (
          <Panel className="py-1">
            {KEYS.map((c) => {
              const spent = a?.categories.find((x) => x.category === c)?.amountMinor ?? 0;
              const limit = h.budgets[c] ?? 0;
              return <Row key={c} leading={<Ring size={40} value={limit ? Math.round((spent / limit) * 100) : 0} />} title={CATEGORY[c].label}
                trailing={limit && spent > limit ? <Naira className="text-[12.5px] text-negative">{`${formatNaira(spent - limit, { decimals: false })} over`}</Naira> : <Naira className="text-[12.5px] text-muted">{limit ? `${formatNaira(spent, { decimals: false })} of ${formatNaira(limit, { decimals: false })}` : 'Set a limit'}</Naira>}
                onPress={() => edit(c)} />;
            })}
          </Panel>
        )}
      </QueryState>
      <Sheet visible={!!category} title={category ? `${CATEGORY[category].label} budget` : ''} onClose={() => setCategory(null)}>
        <View className="-mx-[22px] pb-3"><AmountCard label="Monthly limit" value={amount} onChange={setAmount} /></View>
        <View className="-mx-[22px] pb-3"><Segments options={[['20000', '20k'], ['50000', '50k'], ['100000', '100k']]} value={amount} onChange={setAmount} /></View>
        <T className="pb-2 text-[12px] text-muted">Applies to this category only.</T>
        <ErrorText error={save.error} />
        <Button label="Save" loading={save.isPending} disabled={toMinor(amount) <= 0} onPress={() => save.mutate({ category, limitMinor: toMinor(amount) })} />
      </Sheet>
    </Screen>
  );
}
