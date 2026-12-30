import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { View } from 'react-native';
import { ApiError } from '@/api/client';
import { api } from '@/api/services';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorText, Panel } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { BigMoney, Naira } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAccount, useAction, useBeneficiaries } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import { usePending } from '@/stores/pending';
import { formatNaira } from '@/utils/money';

type Source = 'bank' | 'card' | 'ussd';
const SOURCE_LABEL = { bank: 'Bank transfer', card: 'Debit card', ussd: 'USSD' };

export default function Review() {
  const p = useLocalSearchParams<{ mode: 'send' | 'request' | 'add'; amountMinor: string; note?: string; source?: Source; beneficiaryId?: string }>();
  const amountMinor = Number(p.amountMinor) || 0;
  const note = p.note ?? '';
  const source = p.source ?? 'bank';
  const account = useAccount();
  const person = useBeneficiaries().data?.find((b) => b.id === p.beneficiaryId);
  const offline = useOffline();
  const inFlight = useRef(false); // Guards against a double tap landing before React re-renders.

  const submit = useAction(async () => {
    const fingerprint = JSON.stringify([p.mode, p.beneficiaryId ?? source, amountMinor, note]);
    const key = usePending.getState().keyFor(fingerprint);
    const body = { beneficiaryId: p.beneficiaryId!, amountMinor, note };
    try {
      const result =
        p.mode === 'add' ? await api.deposit({ amountMinor, source }, key)
        : p.mode === 'request' ? await api.createRequest(body, key)
        : await api.transfer(body, key);
      usePending.getState().settle(fingerprint);
      return result;
    } catch (error) {
      // Keep the key only while the outcome is unknown, so a retry cannot pay twice.
      if (error instanceof ApiError && !error.uncertain) usePending.getState().settle(fingerprint);
      throw error;
    }
  }, (result) => {
    router.dismissAll();
    router.push(p.mode === 'request' ? '/requests?fresh=1' : `/transaction/${result.id}?fresh=1`);
  });

  const confirm = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    submit.mutate(undefined, { onSettled: () => { inFlight.current = false; } });
  };

  const balance = account.data?.balanceMinor ?? 0;
  const rows = [
    p.mode === 'add' ? ['From', SOURCE_LABEL[source]] : [p.mode === 'send' ? 'To' : 'From', person?.name ?? '—'],
    ...(p.mode !== 'add' && person ? [['Bank', `${person.bankName} •••• ${person.accountLast4}`]] : []),
    ...(note ? [['Note', note]] : []),
    ['Fee', formatNaira(0)],
    ...(p.mode !== 'request' ? [['Balance after', formatNaira(p.mode === 'add' ? balance + amountMinor : balance - amountMinor)]] : []),
  ];
  const label = p.mode === 'send' ? 'Send' : p.mode === 'add' ? 'Add' : 'Request';
  const unknown = submit.error instanceof ApiError && submit.error.uncertain;

  return (
    <Screen back title="Confirm" footer={
      <>
        <ErrorText error={submit.error} />
        {unknown && <T className="pb-2 text-center text-[12px] text-muted">It may have gone through. Trying again is safe: it won’t be applied twice.</T>}
        <Button label={`${label} ${formatNaira(amountMinor).replace('₦', 'NGN ')}`} loading={submit.isPending} disabled={submit.isSuccess || amountMinor <= 0 || (p.mode !== 'add' && !person) || (offline && !unknown)} onPress={confirm} />
      </>
    }>
      <View className="items-center px-[22px] pb-5">
        {person && <Avatar seed={person.avatar} name={person.name} size={68} />}
        <View className="mt-3"><BigMoney minor={amountMinor} /></View>
      </View>
      <Panel className="px-4 py-1">
        {rows.map(([k, v], i) => (
          <View key={k} className={`flex-row justify-between gap-4 py-3.5 ${i < rows.length - 1 ? 'border-b border-line' : ''}`}>
            <T className="text-[13px] text-muted">{k}</T>
            <Naira className="flex-1 text-right text-[14px]">{v}</Naira>
          </View>
        ))}
      </Panel>
      <T className="mt-4 px-10 text-center text-[12px] text-muted">Simulation only. No real money moves.</T>
    </Screen>
  );
}
