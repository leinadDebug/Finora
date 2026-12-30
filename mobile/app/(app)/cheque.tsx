import { router } from 'expo-router';
import { Camera, CheckCircle2, Info, PenLine } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Action, AmountCard, Notes, Pad } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { formatNaira, toMinor } from '@/utils/money';

export default function Cheque() {
  const { colors } = useTheme();
  const [sides, setSides] = useState({ Front: false, Back: false });
  const [amount, setAmount] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const minor = toMinor(amount);
  return (
    <Screen back title="Deposit a cheque" subtitle="Simulated capture: no photo is taken or stored." footer={
      <Action label={`Deposit ${formatNaira(minor)}`} disabled={!sides.Front || !sides.Back || minor <= 0}
        onPress={() => setSpec({ op: 'check.deposit', input: { amountMinor: minor }, title: `Deposit ${formatNaira(minor)}`, rows: [['Method', 'Cheque (simulated)'], ['Arrives', 'Instantly in this demo']], action: 'Deposit', done: 'Cheque deposited' })} />
    }>
      <Pad className="flex-row gap-3 pb-4">
        {(['Front', 'Back'] as const).map((side) => (
          <Pressable key={side} accessibilityRole="button" accessibilityLabel={`Capture ${side.toLowerCase()}`} onPress={() => setSides({ ...sides, [side]: true })} className={`h-28 flex-1 items-center justify-center gap-2 rounded-2xl ${sides[side] ? 'bg-panel' : 'border border-dashed border-faint'}`}>
            {sides[side] ? <CheckCircle2 size={24} color={colors.positive} /> : <Camera size={22} color={colors.muted} />}
            <T className="text-[13px]">{sides[side] ? `${side} added` : `Add ${side.toLowerCase()}`}</T>
          </Pressable>
        ))}
      </Pad>
      <AmountCard label="Amount" value={amount} onChange={setAmount} />
      <View><Notes items={[[PenLine, 'Sign the back and write “For Finora deposit only”.'], [Info, 'Keep the paper cheque for 14 days.']]} /></View>
      <PaySheet spec={spec} onClose={() => setSpec(null)} onDone={() => router.back()} />
    </Screen>
  );
}
