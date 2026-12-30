import { router } from 'expo-router';
import { Gift, Tag } from 'lucide-react-native';
import { useState } from 'react';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira } from '@/utils/money';

export default function Rewards() {
  const hub = useHub();
  const add = useOp('offer.add');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  return (
    <Screen back title="Rewards">
      <QueryState query={hub}>
        {(h) => (
          <>
            <Panel className="p-4">
              <T className="text-[12.5px] text-muted">Points</T>
              <T className="text-[32px]">{h.points.toLocaleString()}</T>
              <T className="mb-3 text-[12px] text-muted">Worth NGN {formatNaira(h.points * 1000).slice(1)} in test cashback</T>
              <Button label="Redeem" disabled={h.points < 100} onPress={() => setSpec({ op: 'points.redeem', input: {}, title: 'Redeem points', rows: [['Points', h.points.toLocaleString()], ['Cashback', formatNaira(h.points * 1000)]], action: 'Redeem', done: 'Cashback added' })} />
            </Panel>
            <SectionHeader title="Offers for you" />
            <Panel className="py-1">
              {h.offers.map((o) => <Row key={o.id} leading={<IconTile icon={Tag} />} title={o.title} subtitle={o.detail} trailing={o.added ? <Badge label="Added" tone="good" /> : <T className="text-[13px]">Add</T>} onPress={o.added ? undefined : () => add.mutate({ offerId: o.id })} />)}
              {!h.offers.length && <Row title="No offers right now" />}
            </Panel>
            <SectionHeader title="Invite friends" />
            <Panel className="py-1"><Row leading={<IconTile icon={Gift} />} title="Invite a friend" subtitle="See your code and invites" chevron onPress={() => router.push('/referral')} /></Panel>
          </>
        )}
      </QueryState>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
