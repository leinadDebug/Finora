import { router, useLocalSearchParams } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, Panel } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Pad, Segments, Table, ToggleRow } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { toast } from '@/components/ui/Toast';
import { useBeneficiaries } from '@/hooks/queries';
import { useOp } from '@/hooks/useHub';
import { dueLabel, inDays } from '@/utils/date';
import { toMinor } from '@/utils/money';

export default function ScheduleNew() {
  const params = useLocalSearchParams<{ title?: string; amount?: string }>();
  const people = useBeneficiaries().data ?? [];
  const [title, setTitle] = useState(params.title ?? '');
  const [who, setWho] = useState('');
  const [amount, setAmount] = useState(params.amount ?? '');
  const [frequency, setFrequency] = useState<'once' | 'weekly' | 'biweekly' | 'monthly'>('monthly');
  const [start, setStart] = useState('7');
  const [remind, setRemind] = useState(true);
  const person = people.find((p) => p.id === who);
  const name = person?.name ?? title.trim();
  const create = useOp('schedule.create', () => { toast('Payment scheduled'); router.back(); });
  return (
    <Screen back title="Repeat payment" subtitle="Finora reminds you; you confirm each payment." footer={
      <>
        <ErrorText error={create.error} />
        <Action label="Schedule payment" loading={create.isPending} disabled={!name || toMinor(amount) <= 0}
          onPress={() => create.mutate({ title: name, beneficiaryId: person?.id ?? null, amountMinor: toMinor(amount), frequency, next: inDays(Number(start)), remind })} />
      </>
    }>
      <Segments options={[['', 'A biller'], ...people.map((p) => [p.id, p.name.split(' ')[0]] as const)]} value={who} onChange={setWho} />
      {!person && <Pad className="pt-3"><Input value={title} onChangeText={setTitle} placeholder="What is it for?" accessibilityLabel="Payment name" /></Pad>}
      <View className="py-3"><AmountCard label="Amount" value={amount} onChange={setAmount} /></View>
      <Segments options={[['once', 'Once'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly']]} value={frequency} onChange={setFrequency} />
      <View className="py-3"><Segments options={[['1', 'Tomorrow'], ['7', 'In a week'], ['30', 'In a month']]} value={start} onChange={setStart} /></View>
      <Table rows={[['Starts', dueLabel(inDays(Number(start)))], ['Pay from', 'Finora balance']]} />
      <View className="h-3" />
      <Panel className="py-1"><ToggleRow icon={Bell} title="Remind me the day before" value={remind} onChange={setRemind} /></Panel>
    </Screen>
  );
}
