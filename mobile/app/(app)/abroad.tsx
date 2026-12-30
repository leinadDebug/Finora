import { Clock } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Notes, Pad, Segments, Table } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAccount } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatFx, formatNaira, toMinor } from '@/utils/money';

export default function Abroad() {
  const rates = useHub().data?.rates;
  const balance = useAccount().data?.balanceMinor ?? 0;
  const [name, setName] = useState('');
  const [iban, setIban] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'GBP' | 'EUR'>('EUR');
  const [amount, setAmount] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const minor = toMinor(amount);
  const fee = 750_000;
  const gets = rates ? Math.floor((minor * 100) / rates[currency]) : 0;
  const rate = rates ? `1 ${currency} = ${formatNaira(rates[currency])}` : '—';
  return (
    <Screen back title="Send abroad" subtitle="Demo rates. Nothing leaves your device’s test account." footer={
      <Action label="Continue" disabled={!name.trim() || iban.trim().length < 8 || minor <= 0 || minor + fee > balance}
        onPress={() => setSpec({ op: 'abroad.send', input: { name, iban, currency, amountMinor: minor }, title: `Send ${formatNaira(minor)}`, body: `${name} gets ${formatFx(gets, currency)}`, rows: [['Rate', rate], ['Fee', formatNaira(fee)], ['Total', formatNaira(minor + fee)]], action: 'Send', done: 'Sent' })} />
    }>
      <Pad className="gap-2 pb-3">
        <Input value={name} onChangeText={setName} placeholder="Recipient name" accessibilityLabel="Recipient name" />
        <Input value={iban} onChangeText={setIban} placeholder="IBAN or account number" accessibilityLabel="IBAN" autoCapitalize="characters" />
      </Pad>
      <AmountCard label="You send" value={amount} onChange={setAmount} hint={`${formatNaira(balance)} available`} />
      <View className="py-3"><Segments options={[['EUR', 'EUR'], ['USD', 'USD'], ['GBP', 'GBP']]} value={currency} onChange={setCurrency} /></View>
      <Table rows={[['They get', formatFx(gets, currency)], ['Rate', rate], ['Fee', formatNaira(fee)]]} />
      <Notes items={[[Clock, 'Simulated transfers settle instantly.']]} />
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
