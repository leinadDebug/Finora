import { router } from 'expo-router';
import { CalendarClock, TrendingUp, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Choices, Notes } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { toast } from '@/components/ui/Toast';
import { useAccount } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira } from '@/utils/money';

const REASONS = ['I use another app', 'Fees or limits', 'Privacy concerns', 'Something else'];

export default function CloseAccount() {
  const balance = useAccount().data?.balanceMinor ?? 0;
  const hub = useHub().data;
  const [reason, setReason] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const close = useOp('account.close', () => { setConfirm(false); toast('Request recorded. Nothing was deleted.'); router.back(); });
  return (
    <Screen back title="Close your account" subtitle="A demo request: it is recorded, and nothing is deleted." footer={
      <>
        <ErrorText error={close.error} />
        <Button label="Close account" variant="danger" disabled={!reason} onPress={() => setConfirm(true)} />
        <Button label="Keep my account" variant="text" onPress={() => router.back()} />
      </>
    }>
      <View><Notes items={[[Wallet, `Cash out your ${formatNaira(balance)} balance`], [CalendarClock, `Cancel ${hub?.schedules.length ?? 0} scheduled payments`], [TrendingUp, `Sell ${hub?.holdings.length ?? 0} investments`]]} /></View>
      <SectionHeader title="Why are you leaving?" />
      <Choices value={reason} onChange={setReason} options={REASONS.map((r) => ({ id: r, title: r }))} />
      <Confirm visible={confirm} title="Send closure request?" body={hub?.closureRequested ? 'You already sent one. This replaces it.' : 'This demo only records your reason.'} action="Send request" loading={close.isPending} error={close.error} onClose={() => setConfirm(false)} onConfirm={() => close.mutate({ reason })} />
    </Screen>
  );
}
