import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, Choices, Hero, Pad } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { CATEGORY } from '@/constants/categories';
import { useTransaction } from '@/hooks/queries';
import { useOp } from '@/hooks/useHub';
import { when } from '@/utils/date';

const REASONS = ['I didn’t make this payment', 'I was charged twice', 'I didn’t get what I paid for', 'Something else'];

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tx = useTransaction(id).data;
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const send = useOp('report.create');
  if (send.isSuccess) return (
    <Screen footer={<Button label="Done" onPress={() => router.back()} />}>
      <View className="pt-24"><Hero icon={Check} tone="good" title="Report saved" body="This is a demo: it is stored with your account and nobody will follow up." /></View>
    </Screen>
  );
  return (
    <Screen back title="Report a problem" subtitle="Tell us what went wrong." footer={
      <><ErrorText error={send.error} /><Action label="Submit" loading={send.isPending} disabled={!reason} onPress={() => send.mutate({ transactionId: id, reason, details })} /></>
    }>
      {tx && <Panel className="py-1"><Row leading={<IconTile icon={CATEGORY[tx.category].icon} />} title={tx.title} subtitle={when(tx.createdAt)} trailing={<Money minor={tx.amountMinor} className="text-[14px]" />} /></Panel>}
      <SectionHeader title="What happened?" />
      <Choices value={reason} onChange={setReason} options={REASONS.map((r) => ({ id: r, title: r }))} />
      <Pad className="pt-3"><Input value={details} onChangeText={setDetails} maxLength={500} placeholder="Add details (optional)" accessibilityLabel="Details" /></Pad>
    </Screen>
  );
}
