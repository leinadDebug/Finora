import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ApiError } from '@/api/client';
import { api } from '@/api/services';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Hero, Pad, Radio } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { useAction, useBeneficiaries } from '@/hooks/queries';
import { usePending } from '@/stores/pending';
import { formatNaira, toMinor } from '@/utils/money';

/** Ask several people for money at once: an even split, or fixed shares from a receipt. */
export default function Split() {
  const params = useLocalSearchParams<{ total?: string; note?: string; shares?: string }>();
  const fixed: Record<string, number> | null = params.shares ? JSON.parse(params.shares) : null;
  const people = useBeneficiaries().data ?? [];
  const [amount, setAmount] = useState(params.total ?? '');
  const [note, setNote] = useState(params.note ?? '');
  const [picked, setPicked] = useState<string[]>(fixed ? Object.keys(fixed) : []);
  const share = (id: string) => (fixed ? fixed[id] ?? 0 : Math.floor(toMinor(amount) / (picked.length + 1)));
  const owing = picked.filter((id) => share(id) > 0);

  const send = useAction(async () => {
    for (const beneficiaryId of owing) {
      const body = { beneficiaryId, amountMinor: share(beneficiaryId), note: note.trim() };
      const print = JSON.stringify(['split', body]);
      try {
        await api.createRequest(body, usePending.getState().keyFor(print));
      } catch (error) {
        if (!(error as ApiError).uncertain) usePending.getState().settle(print);
        throw error;
      }
    }
    // Keys are released only once every request is through, so a retry cannot double-ask anyone.
    owing.forEach((beneficiaryId) => usePending.getState().settle(JSON.stringify(['split', { beneficiaryId, amountMinor: share(beneficiaryId), note: note.trim() }])));
    return owing.length;
  });

  if (send.isSuccess) return (
    <Screen footer={<><Button label="View requests" onPress={() => router.replace('/requests')} /><Button label="Done" variant="text" onPress={() => router.replace('/')} /></>}>
      <View className="pt-24"><Hero icon={Check} tone="good" title="Requests sent" body={`You asked ${send.data} ${send.data === 1 ? 'person' : 'people'}.`} /></View>
    </Screen>
  );

  return (
    <Screen back title={fixed ? 'Request shares' : 'Split a payment'} footer={
      <><ErrorText error={send.error} /><Action label={`Request ${formatNaira(owing.reduce((n, id) => n + share(id), 0))}`} loading={send.isPending} disabled={!owing.length} onPress={() => send.mutate(undefined)} /></>
    }>
      {!fixed && <AmountCard label="Total bill" value={amount} onChange={setAmount} hint="Split evenly between you and the people you pick" />}
      <Pad className="pt-3"><Input value={note} onChangeText={setNote} placeholder="What’s it for?" maxLength={80} accessibilityLabel="Note" /></Pad>
      <SectionHeader title="Who’s in?" />
      <Panel className="py-1">
        {people.filter((p) => !fixed || fixed[p.id] !== undefined).map((p) => <Row key={p.id} leading={<Avatar seed={p.avatar} name={p.name} size={38} />} title={p.name} subtitle={`@${p.username}`}
          trailing={<View className="flex-row items-center gap-3">{picked.includes(p.id) && <Money minor={share(p.id)} className="text-[13px] text-muted" />}<Radio on={picked.includes(p.id)} /></View>}
          onPress={fixed ? undefined : () => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])} />)}
      </Panel>
    </Screen>
  );
}
