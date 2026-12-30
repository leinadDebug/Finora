import { router } from 'expo-router';
import { Clock, Zap } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { IconTile, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Action, AmountCard, Choices, Dropdown, Pad } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAccount } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatNaira, toMinor } from '@/utils/money';

export default function Cashout() {
  const banks = useHub().data?.banks.filter((b) => b.status === 'instant') ?? [];
  const balance = useAccount().data?.balanceMinor ?? 0;
  const [amount, setAmount] = useState('');
  const [speed, setSpeed] = useState<'instant' | 'standard'>('standard');
  const [bankId, setBankId] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const bank = banks.find((b) => b.id === bankId) ?? banks[0];
  const minor = toMinor(amount);
  const fee = speed === 'instant' ? Math.ceil(minor / 100) : 0;
  return (
    <Screen back title="Cash out" footer={<Action label={`Cash out ${formatNaira(minor)}`} disabled={!bank || minor <= 0 || minor + fee > balance}
      onPress={() => setSpec({ op: 'cashout', input: { bankId: bank!.id, amountMinor: minor, instant: speed === 'instant' }, title: `Cash out ${formatNaira(minor)}`, rows: [['To', `${bank!.name} •••• ${bank!.last4}`], ['Fee', formatNaira(fee)], ['Total', formatNaira(minor + fee)]], action: 'Cash out', done: 'On its way' })} />}>
      <AmountCard label="Amount" value={amount} onChange={setAmount} hint={`Finora balance · ${formatNaira(balance)}`} />
      <SectionHeader title="Speed" />
      <Choices value={speed} onChange={setSpeed} options={[{ id: 'instant', title: 'Instant', subtitle: 'In minutes · 1% fee', leading: <IconTile icon={Zap} /> }, { id: 'standard', title: 'Standard', subtitle: '1–3 business days · free', leading: <IconTile icon={Clock} /> }]} />
      <View className="h-4" />
      {bank ? <Dropdown label="To" value={bank.id} onChange={setBankId} options={banks.map((b) => ({ id: b.id, title: `${b.name} •••• ${b.last4}`, subtitle: b.type }))} />
        : <Pad><Button label="Link a bank" variant="secondary" onPress={() => router.push('/banks/link')} /></Pad>}
      <PaySheet spec={spec} onClose={() => setSpec(null)} onDone={() => router.back()} />
    </Screen>
  );
}
