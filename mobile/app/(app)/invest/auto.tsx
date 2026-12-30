import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Action, AmountCard, Dropdown, Segments, Table } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { toast } from '@/components/ui/Toast';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira, toMinor } from '@/utils/money';

export default function AutoInvest() {
  const hub = useHub().data;
  const current = hub?.autoInvest;
  const [symbol, setSymbol] = useState(current?.symbol ?? 'VOO');
  const [amount, setAmount] = useState(current ? String(current.amountMinor / 100) : '10000');
  const [frequency, setFrequency] = useState(current?.frequency ?? 'monthly');
  const save = useOp('invest.auto', () => { toast('Auto-invest updated'); router.back(); });
  const minor = toMinor(amount);
  return (
    <Screen back title="Auto-invest" subtitle="Saves your plan. This demo does not run orders in the background." footer={
      <>
        <ErrorText error={save.error} />
        <Action label="Save plan" loading={save.isPending} disabled={minor <= 0} onPress={() => save.mutate({ plan: { symbol, amountMinor: minor, frequency } })} />
        {current && <Button label="Turn off" variant="text" onPress={() => save.mutate({ plan: null })} />}
      </>
    }>
      <Dropdown label="Invest in" value={symbol} onChange={setSymbol} options={Object.entries(hub?.stocks ?? {}).map(([id, s]) => ({ id, title: s.name, subtitle: id }))} />
      <View className="py-3"><AmountCard label="Each time" value={amount} onChange={setAmount} /></View>
      <Segments options={[['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly']]} value={frequency} onChange={setFrequency} />
      <SectionHeader title="In a year" />
      <Table rows={[['You would put in', formatNaira(minor * (frequency === 'weekly' ? 52 : frequency === 'biweekly' ? 26 : 12))]]} />
    </Screen>
  );
}
