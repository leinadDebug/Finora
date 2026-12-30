import { router } from 'expo-router';
import { Landmark, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useHub, useOp } from '@/hooks/useHub';
import type { Bank } from '@/types';

export default function Banks() {
  const hub = useHub();
  const [selected, setSelected] = useState<Bank | null>(null);
  const close = () => setSelected(null);
  const primary = useOp('bank.primary', close);
  const remove = useOp('bank.remove', close);
  const reconnect = useOp('bank.reconnect', close);
  return (
    <Screen back title="Linked banks" subtitle="Test accounts for adding money and cashing out." footer={<Button icon={Plus} label="Link a bank" onPress={() => router.push('/banks/link')} />}>
      <QueryState query={hub}>
        {(h) => (
          <Panel className="py-1">
            {h.banks.map((b) => <Row key={b.id} leading={<IconTile icon={Landmark} />} title={`${b.name} ${b.type}`} subtitle={`•••• ${b.last4}${b.primary ? ' · Primary' : ''}`}
              trailing={<Badge label={{ instant: 'Instant', verifying: 'Verify', reconnect: 'Reconnect' }[b.status]} tone={b.status === 'instant' ? 'good' : 'warn'} />} onPress={() => setSelected(b)} />)}
            {!h.banks.length && <Row title="No banks linked" />}
          </Panel>
        )}
      </QueryState>
      <Sheet visible={!!selected} title={selected ? `${selected.name} •••• ${selected.last4}` : ''} onClose={close}>
        {selected && (
          <View className="gap-2">
            {selected.status === 'verifying' && <Button label="Verify deposits" onPress={() => { const b = selected; close(); router.push(`/banks/link?verify=${b.id}`); }} />}
            {selected.status === 'reconnect' && <Button label="Reconnect" loading={reconnect.isPending} onPress={() => reconnect.mutate({ bankId: selected.id })} />}
            {!selected.primary && <Button label="Make primary" variant="secondary" loading={primary.isPending} onPress={() => primary.mutate({ bankId: selected.id })} />}
            <Button label="Unlink bank" variant="danger" loading={remove.isPending} onPress={() => remove.mutate({ bankId: selected.id })} />
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
