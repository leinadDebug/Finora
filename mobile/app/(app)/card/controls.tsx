import { router, useLocalSearchParams } from 'expo-router';
import { Globe, Plane, Snowflake, Wifi } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api/services';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { AmountCard, Segments, ToggleRow } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { useAction, useCards } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import { useOffline } from '@/stores/network';
import { formatNaira, toMinor } from '@/utils/money';

export default function CardControls() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cards = useCards();
  const card = cards.data?.find((c) => c.id === id);
  const flags = useHub().data?.flags ?? {};
  const offline = useOffline();
  const flag = useOp('flag.set');
  const [editing, setEditing] = useState<'monthlyLimitMinor' | 'perTransactionLimitMinor' | null>(null);
  const [value, setValue] = useState('');
  const [lost, setLost] = useState(false);
  const update = useAction((body: Parameters<typeof api.updateCard>[1]) => api.updateCard(id, body), () => { setEditing(null); toast('Card updated'); });
  const cancel = useAction(() => api.updateCard(id, { status: 'cancelled' }), () => { setLost(false); toast('Card cancelled'); router.replace('/card/new'); });
  const limit = (key: NonNullable<typeof editing>, title: string) => card && <Row title={title} subtitle={formatNaira(card[key])} chevron onPress={() => { update.reset(); setValue(String(card[key] / 100)); setEditing(key); }} />;

  return (
    <Screen back title="Card controls" subtitle="Changes apply instantly.">
      <QueryState query={cards}>
        {() => !card ? <T className="px-6 text-muted">Card not found.</T> : (
          <>
            <Panel className="py-1">
              <ToggleRow icon={Snowflake} title="Freeze card" subtitle="Pause all payments" value={card.status === 'frozen'} disabled={offline || update.isPending} onChange={(on) => update.mutate({ status: on ? 'frozen' : 'active' })} />
              <ToggleRow icon={Globe} title="Online payments" subtitle="Test purchases are declined when off" value={!!flags.online} onChange={(v) => flag.mutate({ key: 'online', value: v })} />
              <ToggleRow icon={Wifi} title="Contactless" subtitle="Tap to pay" value={!!flags.contactless} onChange={(v) => flag.mutate({ key: 'contactless', value: v })} />
              <ToggleRow icon={Plane} title="Payments abroad" subtitle="Saved preference in this demo" value={!!flags.abroad} onChange={(v) => flag.mutate({ key: 'abroad', value: v })} />
            </Panel>
            <ErrorText error={!editing && update.error} />
            <SectionHeader title="Limits" />
            <Panel className="py-1">{limit('monthlyLimitMinor', 'Monthly limit')}{limit('perTransactionLimitMinor', 'Per purchase limit')}</Panel>
            <View className="px-[22px] pt-4"><Button label="Report lost or stolen" variant="text" onPress={() => setLost(true)} /></View>
          </>
        )}
      </QueryState>
      <Sheet visible={!!editing} title={editing === 'monthlyLimitMinor' ? 'Monthly limit' : 'Per purchase limit'} onClose={() => setEditing(null)}>
        <View className="-mx-[22px] gap-3 pb-3">
          <AmountCard label="Limit" value={value} onChange={setValue} />
          <Segments options={[['50000', '50k'], ['200000', '200k'], ['500000', '500k'], ['1000000', '1m']]} value={value} onChange={setValue} />
        </View>
        <ErrorText error={update.error} />
        <Button label="Save limit" loading={update.isPending} disabled={offline || toMinor(value) <= 0} onPress={() => update.mutate({ [editing!]: toMinor(value) })} />
      </Sheet>
      <Confirm visible={lost} title="Report card lost?" body="This card is cancelled for good. You can create a replacement right after." action="Cancel this card"
        loading={cancel.isPending} error={cancel.error} onClose={() => setLost(false)} onConfirm={() => cancel.mutate(undefined)} />
    </Screen>
  );
}
