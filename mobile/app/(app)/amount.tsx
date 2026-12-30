import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Keypad } from '@/components/payments/Keypad';
import { Avatar } from '@/components/ui/Avatar';
import { Panel, Row } from '@/components/ui/Blocks';
import { Button, Chip, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Naira } from '@/components/ui/Money';
import { goBack, OfflineBanner } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { SYSTEM_FONT, T } from '@/components/ui/Text';
import { useAccount, useBeneficiaries } from '@/hooks/queries';
import { formatNaira, pressKey, toMinor } from '@/utils/money';

const TITLES = { send: 'Send', request: 'Request', add: 'Add money' };
const SOURCES = [['bank', 'Bank'], ['card', 'Debit card'], ['ussd', 'USSD']] as const;

export default function Amount() {
  const params = useLocalSearchParams<{ mode: keyof typeof TITLES; beneficiaryId?: string }>();
  const mode = params.mode in TITLES ? params.mode : 'send';
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const person = useBeneficiaries().data?.find((b) => b.id === params.beneficiaryId);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [noting, setNoting] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [source, setSource] = useState<'bank' | 'card' | 'ussd'>('bank');

  const minor = toMinor(value);
  const short = mode === 'send' && !!account.data && minor > account.data.balanceMinor;
  const tooBig = minor > 1_000_000_000;
  const [whole, fraction] = value.split('.');
  const shown = (whole || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const ready = minor > 0 && !short && !tooBig && (mode === 'add' || !!person);

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 6, paddingBottom: Math.max(insets.bottom, 16) }}>
      <OfflineBanner />
      <View className="h-12 flex-row items-center justify-between px-[22px]">
        <IconButton icon={ChevronLeft} label="Back" onPress={goBack} />
        <T className="text-[18px]">{TITLES[mode]}</T>
        <View className="w-10" />
      </View>
      {person && (
        <Panel className="mt-2">
          <Row leading={<Avatar seed={person.avatar} name={person.name} size={38} />} title={person.name} subtitle={`@${person.username}`}
            trailing={<T className="text-[13px] text-accent">Change</T>} onPress={() => router.replace(`/recipient?mode=${mode}`)} />
        </Panel>
      )}
      {mode === 'add' && <View className="mt-2 flex-row justify-center gap-2">{SOURCES.map(([id, label]) => <Chip key={id} label={label} active={source === id} onPress={() => setSource(id)} />)}</View>}

      <View className="flex-1 items-center justify-center px-6">
        <T accessibilityLabel={formatNaira(minor)} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: 46, lineHeight: 58 }}>
          <Text style={{ fontFamily: SYSTEM_FONT, fontWeight: '300' }}>₦</Text>
          {shown}
          <T className={fraction === undefined ? 'text-faint' : 'text-ink'} style={{ fontSize: 46 }}>.{(fraction ?? '').padEnd(2, '0')}</T>
        </T>
        <Naira className={`text-[12px] ${short || tooBig ? 'text-negative' : 'text-muted'}`}>
          {tooBig ? 'Maximum is ₦10,000,000' : short ? `Not enough. ${formatNaira(account.data!.balanceMinor)} available` : mode === 'add' ? 'Simulated test funds' : account.data ? `${account.data.name} · ${formatNaira(account.data.balanceMinor)} available` : ' '}
        </Naira>
        {mode !== 'add' && <View className="mt-4"><Chip icon={Pencil} label={note || 'Add a note'} onPress={() => setNoting(true)} /></View>}
      </View>

      <View className="px-[22px]">
        <Keypad onKey={(k) => setValue((v) => pressKey(v, k))} />
        <View className="mt-2">
          <Button label={short ? 'See your options' : 'Review'} disabled={!ready && !short} onPress={short ? () => setStuck(true) : () => router.push({ pathname: '/review', params: { mode, amountMinor: String(minor), note: note.trim(), source, beneficiaryId: person?.id ?? '' } })} />
        </View>
      </View>
      <Sheet visible={stuck} title="Not enough balance" onClose={() => setStuck(false)}>
        <Naira className="pb-3 text-[13px] text-muted">{`You have ${formatNaira(account.data?.balanceMinor ?? 0)}. Top up to send ${formatNaira(minor)}.`}</Naira>
        <View className="gap-2">
          <Button label="Add money from a bank" onPress={() => { setStuck(false); router.push('/add-money'); }} />
          <Button label="Borrow (simulated)" variant="secondary" onPress={() => { setStuck(false); router.push('/borrow'); }} />
          <Button label="Cancel" variant="text" onPress={() => setStuck(false)} />
        </View>
      </Sheet>
      <Sheet visible={noting} title="Note" onClose={() => setNoting(false)}>
        <Input autoFocus value={note} onChangeText={setNote} maxLength={80} placeholder="What’s it for?" returnKeyType="done" onSubmitEditing={() => setNoting(false)} accessibilityLabel="Note" />
        <View className="mt-3"><Button label="Done" onPress={() => setNoting(false)} /></View>
      </Sheet>
    </View>
  );
}
