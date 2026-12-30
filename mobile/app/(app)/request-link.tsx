import * as Clipboard from 'expo-clipboard';
import { Link2 } from 'lucide-react-native';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { ErrorText, IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button, Chip } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Pad, Table } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { toast } from '@/components/ui/Toast';
import { useHub, useOp } from '@/hooks/useHub';
import type { PayLink } from '@/types';
import { formatNaira, toMinor } from '@/utils/money';

const url = (l: PayLink) => `finora.demo/${l.slug}`;

export default function RequestLink() {
  const hub = useHub();
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [selected, setSelected] = useState<PayLink | null>(null);
  const create = useOp<PayLink>('link.create', (l) => { setLabel(''); setAmount(''); setSelected(l); });
  const copy = (l: PayLink) => void Clipboard.setStringAsync(url(l)).then(() => toast('Link copied'));
  return (
    <Screen back title="Request link" subtitle="A demo link you can share. It can’t take real payments." footer={
      <><ErrorText error={create.error} /><Action label="Create link" loading={create.isPending} disabled={!label.trim() || toMinor(amount) <= 0} onPress={() => create.mutate({ label, amountMinor: toMinor(amount) })} /></>
    }>
      <AmountCard label="Amount" value={amount} onChange={setAmount} />
      <Pad className="pt-3"><Input value={label} onChangeText={setLabel} placeholder="What’s it for?" accessibilityLabel="Link label" /></Pad>
      <SectionHeader title="Your links" />
      <QueryState query={hub}>
        {(h) => <Panel className="py-1">{h.links.map((l) => <Row key={l.id} leading={<IconTile icon={Link2} />} title={l.label} subtitle={`${l.paid.length} paid`} trailing={<Money minor={l.amountMinor} className="text-[14px]" />} onPress={() => setSelected(l)} />)}{!h.links.length && <Row title="No links yet" />}</Panel>}
      </QueryState>
      <Sheet visible={!!selected} title={selected?.label ?? ''} onClose={() => setSelected(null)}>
        {selected && (
          <View className="gap-3">
            <View className="-mx-[22px]"><Table rows={[['Amount', formatNaira(selected.amountMinor)], ['Link', url(selected)], ...selected.paid.map((p) => [p.name, formatNaira(p.amountMinor), 'good'] as [string, string, 'good'])]} /></View>
            <View className="flex-row justify-center gap-2"><Chip label="Copy link" onPress={() => copy(selected)} /></View>
            <Button label="Share" onPress={() => void Share.share({ message: `${selected.label}: ${url(selected)} (Finora demo)` }).catch(() => {})} />
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
