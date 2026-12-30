import { Coins } from 'lucide-react-native';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Hero, Table, ToggleRow } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { useHub, useOp } from '@/hooks/useHub';
import { formatNaira } from '@/utils/money';

export default function Roundups() {
  const hub = useHub();
  const flag = useOp('flag.set');
  return (
    <Screen back>
      <Hero icon={Coins} title="Round-ups" body="Every card purchase rounds up to the next ₦1,000, and the change goes to savings." />
      <QueryState query={hub}>
        {(h) => (
          <>
            <Panel className="py-1"><ToggleRow title="Round-ups" value={!!h.flags.roundups} onChange={(value) => flag.mutate({ key: 'roundups', value })} /></Panel>
            <SectionHeader title="Summary" />
            <Table rows={[['Saved by round-ups', formatNaira(h.roundups.reduce((n, r) => n + r.amountMinor, 0))], ['Goes to', (h.goals.find((g) => g.id === 'goal-emergency') ?? h.goals[0])?.name ?? 'Create a goal first']]} />
            <SectionHeader title="Recent" />
            <Panel className="py-1">
              {h.roundups.slice(0, 8).map((r) => <Row key={r.id} leading={<IconTile icon={Coins} />} title={r.title} trailing={<Money minor={r.amountMinor} sign className="text-[14px] text-positive" />} />)}
              {!h.roundups.length && <Row title="Nothing yet" subtitle="Make a test purchase from the Cards tab." />}
            </Panel>
          </>
        )}
      </QueryState>
    </Screen>
  );
}
