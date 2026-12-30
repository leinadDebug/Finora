import { router, useLocalSearchParams } from 'expo-router';
import { Check, Eye, Landmark, Lock, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, Choices, Hero, Notes, Pad, Segments } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useOp } from '@/hooks/useHub';
import type { Bank } from '@/types';

const BANKS = ['GTBank', 'Access Bank', 'Zenith Bank', 'First Bank', 'UBA', 'Kuda'];
type Step = 'pick' | 'consent' | 'number' | 'verify' | 'done';

/** Simulated bank linking. It never asks for a bank password, PIN or one-time code. */
export default function LinkBank() {
  const { verify } = useLocalSearchParams<{ verify?: string }>();
  const [step, setStep] = useState<Step>(verify ? 'verify' : 'pick');
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState<'instant' | 'manual'>('instant');
  const [type, setType] = useState<'Current' | 'Savings'>('Current');
  const [number, setNumber] = useState('');
  const [bankId, setBankId] = useState(verify ?? '');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const link = useOp<Bank>('bank.link', (bank) => { setBankId(bank.id); setStep(bank.status === 'instant' ? 'done' : 'verify'); });
  const check = useOp<{ verified: boolean; attempts?: number }>('bank.verify', (r) => { if (r.verified) setStep('done'); });
  const digits = (set: (v: string) => void, max: number) => (v: string) => new RegExp(`^\\d{0,${max}}$`).test(v) && set(v);

  if (step === 'done') return (
    <Screen footer={<Button label="Done" onPress={() => router.back()} />}>
      <View className="pt-24"><Hero icon={Check} tone="good" title="Bank linked" body="You can now add money and cash out (simulated)." /></View>
    </Screen>
  );

  if (step === 'consent') return (
    <Screen back footer={<><Action label="Continue" onPress={() => setStep('number')} /><Button label="Not now" variant="text" onPress={() => router.back()} /></>}>
      <Hero icon={Landmark} title={`Connect ${name}`} body="This is a simulation. Don’t enter real banking details." />
      <Notes items={[[Eye, 'Finora would see your balance and account type.'], [ShieldCheck, 'No bank password, PIN or code is ever requested.'], [Lock, 'You can unlink at any time.']]} />
    </Screen>
  );

  if (step === 'number') return (
    <Screen back title="Account details" subtitle={name} footer={<><ErrorText error={link.error} /><Action label="Link account" loading={link.isPending} disabled={number.length !== 10} onPress={() => link.mutate({ name, type, accountNumber: number, instant: method === 'instant' })} /></>}>
      <Segments options={[['Current', 'Current'], ['Savings', 'Savings']]} value={type} onChange={setType} />
      <Pad className="py-3"><Input value={number} onChangeText={digits(setNumber, 10)} keyboardType="number-pad" placeholder="10-digit test account number" accessibilityLabel="Account number" /></Pad>
      <Choices value={method} onChange={setMethod} options={[{ id: 'instant', title: 'Instant', subtitle: 'Simulated open-banking consent' }, { id: 'manual', title: 'Manual', subtitle: 'Confirm two small test deposits' }]} />
    </Screen>
  );

  if (step === 'verify') return (
    <Screen back title="Verify deposits" subtitle="Enter the two small amounts sent to the account, in kobo." footer={
      <><ErrorText error={check.error} /><Action label="Verify" loading={check.isPending} disabled={!first || !second} onPress={() => check.mutate({ bankId, first: Number(first), second: Number(second) })} /></>
    }>
      <Pad className="gap-3">
        <Input value={first} onChangeText={digits(setFirst, 2)} keyboardType="number-pad" placeholder="First amount (kobo)" accessibilityLabel="First deposit" />
        <Input value={second} onChangeText={digits(setSecond, 2)} keyboardType="number-pad" placeholder="Second amount (kobo)" accessibilityLabel="Second deposit" />
        {check.data && !check.data.verified && <T className="text-[13px] text-negative">Those don’t match. {check.data.attempts} tries left.</T>}
        <T className="text-[12.5px] text-muted">Demo hint: the deposits are 32 kobo and 45 kobo.</T>
      </Pad>
    </Screen>
  );

  return (
    <Screen back title="Link a bank" subtitle="Pick a bank to simulate.">
      <Pad className="pb-3"><Input value={search} onChangeText={setSearch} placeholder="Search banks" accessibilityLabel="Search banks" /></Pad>
      <Panel className="py-1">
        {BANKS.filter((b) => b.toLowerCase().includes(search.toLowerCase())).map((b) => <Row key={b} leading={<IconTile icon={Landmark} />} title={b} chevron onPress={() => { setName(b); setStep('consent'); }} />)}
      </Panel>
    </Screen>
  );
}
