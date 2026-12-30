import { router } from 'expo-router';
import { Check, Landmark, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api/services';
import { ErrorText, IconTile } from '@/components/ui/Blocks';
import { Action, AmountCard, Choices, Hero, Pad, QuickAmounts, Table } from '@/components/ui/Kit';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { useAction } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { ApiError } from '@/api/client';
import { usePending } from '@/stores/pending';
import { formatNaira, toMinor } from '@/utils/money';

export default function AddMoney() {
  const banks = useHub().data?.banks.filter((b) => b.status === 'instant') ?? [];
  const [amount, setAmount] = useState('50000');
  const [bankId, setBankId] = useState<string | null>(null);
  const bank = banks.find((b) => b.id === bankId) ?? banks[0];
  const minor = toMinor(amount);
  const add = useAction(async () => {
    const body = { amountMinor: minor, source: 'bank' as const };
    const print = JSON.stringify(['add', bank?.id, body]);
    try {
      const tx = await api.deposit(body, usePending.getState().keyFor(print));
      usePending.getState().settle(print);
      return tx;
    } catch (error) {
      if (!(error as ApiError).uncertain) usePending.getState().settle(print);
      throw error;
    }
  });

  return (
    <Screen back title="Add money" subtitle="Move test funds in from a linked bank." footer={
      <>
        <ErrorText error={add.error} />
        <Action label={`Add ${formatNaira(minor)}`} loading={add.isPending} disabled={minor <= 0 || minor > 1_000_000_000} onPress={() => add.mutate()} />
      </>
    }>
      <AmountCard label="Amount" value={amount} onChange={setAmount} />
      <View className="pt-3"><QuickAmounts values={[5000, 10000, 25000, 50000]} current={amount} onPick={setAmount} /></View>
      <Pad className="pb-2 pt-5"><T className="text-[15px]">From</T></Pad>
      {banks.length ? (
        <Choices value={bank?.id ?? null} onChange={setBankId} options={banks.map((b) => ({ id: b.id, title: `${b.name} ${b.type}`, subtitle: `•••• ${b.last4}`, leading: <IconTile icon={Landmark} /> }))} />
      ) : <Pad><Button label="Link a bank" variant="secondary" onPress={() => router.push('/banks/link')} /></Pad>}
      <View className="flex-row items-center justify-center gap-2 pt-4"><Lock size={13} color="#888" /><T className="text-[12px] text-muted">No fees · simulated, arrives instantly</T></View>
      <Sheet visible={add.isSuccess} title="" onClose={() => router.back()}>
        <View className="-mx-[22px]">
          <Hero icon={Check} tone="good" title="Money added" body={add.data ? `${formatNaira(add.data.amountMinor)} is in your balance.` : ''} />
          {add.data && <Table rows={[['From', bank?.name ?? 'Bank'], ['Reference', add.data.reference]]} />}
          <Pad className="pt-4"><Button label="Done" onPress={() => router.back()} /></Pad>
        </View>
      </Sheet>
    </Screen>
  );
}
