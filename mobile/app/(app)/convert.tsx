import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Action, AmountCard, Dropdown, Segments, Table } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAccount } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatFx, formatNaira, toMinor } from '@/utils/money';

const NAMES = { USD: 'US dollar', GBP: 'British pound', EUR: 'Euro' };
const SYMBOL = { USD: '$', GBP: '£', EUR: '€' };

export default function Convert() {
  const hub = useHub().data;
  const balance = useAccount().data?.balanceMinor ?? 0;
  const [direction, setDirection] = useState<'buy' | 'sell'>('buy');
  const [currency, setCurrency] = useState<'USD' | 'GBP' | 'EUR'>('USD');
  const [amount, setAmount] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const minor = toMinor(amount);
  const rate = hub?.rates[currency] ?? 1;
  const held = hub?.wallets[currency] ?? 0;
  const buying = direction === 'buy';
  const result = buying ? formatFx(Math.floor((minor * 100) / rate), currency) : formatNaira(Math.floor((minor * rate) / 100));
  const from = buying ? formatNaira(minor) : formatFx(minor, currency);
  const enough = buying ? minor <= balance : minor <= held;
  return (
    <Screen back title="Convert" footer={<Action label={`Convert ${from}`} disabled={minor <= 0 || !enough}
      onPress={() => setSpec({ op: 'convert', input: { currency, amountMinor: minor, direction }, title: `Convert ${from}`, body: `You get ${result}`, rows: [['Rate', `1 ${currency} = ${formatNaira(rate)}`], ['Fee', 'Free']], action: 'Convert', done: 'Converted' })} />}>
      <Segments options={[['buy', 'From naira'], ['sell', 'Back to naira']]} value={direction} onChange={(d) => { setDirection(d); setAmount(''); }} />
      <View className="py-3"><AmountCard label="From" symbol={buying ? '₦' : SYMBOL[currency]} value={amount} onChange={setAmount} hint={`Balance ${buying ? formatNaira(balance) : formatFx(held, currency)}`} /></View>
      <Dropdown label={buying ? 'To' : 'Currency'} value={currency} onChange={setCurrency} options={(['USD', 'GBP', 'EUR'] as const).map((c) => ({ id: c, title: `${c} · ${NAMES[c]}`, subtitle: `You hold ${formatFx(hub?.wallets[c] ?? 0, c)}` }))} />
      <View className="h-3" />
      <Table rows={[['You get', result], ['Demo rate', `1 ${currency} = ${formatNaira(rate)}`], ['Fee', 'Free', 'good']]} />
      <PaySheet spec={spec} onClose={() => setSpec(null)} onDone={() => setAmount('')} />
    </Screen>
  );
}
