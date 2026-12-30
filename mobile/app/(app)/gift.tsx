import { router, useLocalSearchParams } from 'expo-router';
import { Gift } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Hero, Pad, QuickAmounts, Segments } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAccount, useBeneficiaries } from '@/hooks/queries';
import { formatNaira, toMinor } from '@/utils/money';

export default function GiftScreen() {
  const params = useLocalSearchParams<{ beneficiaryId?: string }>();
  const people = useBeneficiaries().data ?? [];
  const balance = useAccount().data?.balanceMinor ?? 0;
  const [to, setTo] = useState(params.beneficiaryId ?? '');
  const [amount, setAmount] = useState('10000');
  const [message, setMessage] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const person = people.find((p) => p.id === to);
  const minor = toMinor(amount);
  return (
    <Screen back footer={<Action label={`Send ${formatNaira(minor)} gift`} disabled={!person || minor <= 0 || minor > balance}
      onPress={() => setSpec({ op: 'gift.send', input: { beneficiaryId: to, amountMinor: minor, message }, title: `Send ${formatNaira(minor)}`, body: `A gift for ${person!.name}`, rows: [['Message', message || 'None'], ['From', 'Finora balance']], action: 'Send gift', done: 'Gift sent' })} />}>
      <Hero icon={Gift} title="Send a gift" />
      <Segments options={people.map((p) => [p.id, p.name.split(' ')[0]] as const)} value={to} onChange={setTo} />
      <View className="py-3"><AmountCard label="Amount" value={amount} onChange={setAmount} /></View>
      <QuickAmounts values={[5000, 10000, 20000, 50000]} current={amount} onPick={setAmount} />
      <Pad className="pt-3"><Input value={message} onChangeText={setMessage} maxLength={80} placeholder="Happy birthday!" accessibilityLabel="Message" /></Pad>
      <PaySheet spec={spec} onClose={() => setSpec(null)} onDone={() => router.back()} />
    </Screen>
  );
}
