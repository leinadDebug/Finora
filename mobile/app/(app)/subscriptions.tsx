import { TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Badge, Table } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { iconFor } from '@/constants/icons';
import { useHub, useOp } from '@/hooks/useHub';
import type { Subscription } from '@/types';
import { dueLabel } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function Subscriptions() {
  const hub = useHub();
  const [selected, setSelected] = useState<Subscription | null>(null);
  const toggle = useOp('subscription.toggle', () => setSelected(null));
  const active = hub.data?.subscriptions.filter((s) => !s.paused) ?? [];
  const row = (s: Subscription) => <Row key={s.id} leading={<IconTile icon={iconFor(s.icon)} />} title={s.name} subtitle={s.paused ? 'Paused by you' : `Renews ${dueLabel(s.renews)}`} trailing={<Money minor={s.amountMinor} className="text-[14px]" />} chevron onPress={() => setSelected(s)} />;
  return (
    <Screen back title="Subscriptions" subtitle={`NGN ${formatNaira(active.reduce((n, s) => n + s.amountMinor, 0), { decimals: false }).slice(1)} a month across ${active.length} services.`}>
      <QueryState query={hub}>
        {(h) => (
          <>
            {h.subscriptions.filter((s) => s.previousMinor && !s.paused).map((s) => (
              <Panel key={s.id} className="py-1"><Row leading={<IconTile icon={TrendingUp} />} title={`${s.name} raised its price`} subtitle={`${formatNaira(s.previousMinor!)} → ${formatNaira(s.amountMinor)}`} trailing={<Badge tone="warn" label={`+${formatNaira(s.amountMinor - s.previousMinor!, { decimals: false })}`} />} /></Panel>
            ))}
            <SectionHeader title="Active" />
            <Panel className="py-1">{active.map(row)}{!active.length && <Row title="No subscriptions" />}</Panel>
            {h.subscriptions.some((s) => s.paused) && (<><SectionHeader title="Paused" /><Panel className="py-1">{h.subscriptions.filter((s) => s.paused).map(row)}</Panel></>)}
          </>
        )}
      </QueryState>
      <Sheet visible={!!selected} title={selected?.name ?? ''} onClose={() => setSelected(null)}>
        {selected && <><Table rows={[['Amount', formatNaira(selected.amountMinor)], ['Billing', 'Monthly']]} />
          <Button label={selected.paused ? 'Resume tracking' : 'Pause tracking'} variant="secondary" loading={toggle.isPending} onPress={() => toggle.mutate({ subscriptionId: selected.id })} /></>}
      </Sheet>
    </Screen>
  );
}
