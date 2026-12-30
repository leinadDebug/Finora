import { router } from 'expo-router';
import { Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useBeneficiaries } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import type { Schedule } from '@/types';
import { dueLabel } from '@/utils/date';

const EVERY = { once: 'Once', weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly' };

export default function Scheduled() {
  const hub = useHub();
  const people = useBeneficiaries().data ?? [];
  const [selected, setSelected] = useState<Schedule | null>(null);
  const toggle = useOp('schedule.toggle', () => setSelected(null));
  const remove = useOp('schedule.remove', () => setSelected(null));
  const row = (s: Schedule) => {
    const person = people.find((p) => p.id === s.beneficiaryId);
    return <Row key={s.id} leading={person ? <Avatar seed={person.avatar} name={person.name} size={40} /> : <IconTile icon={Calendar} />} title={s.title}
      subtitle={`${EVERY[s.frequency]} · ${s.paused ? 'Paused' : dueLabel(s.next)}`} trailing={<Money minor={s.amountMinor} className="text-[14px]" />} onPress={() => setSelected(s)} />;
  };
  return (
    <Screen back title="Scheduled" subtitle="Upcoming and repeating payments." footer={<Button label="New scheduled payment" onPress={() => router.push('/schedule-new')} />}>
      <QueryState query={hub}>
        {(h) => (
          <>
            <SectionHeader title="Upcoming" />
            <Panel className="py-1">{h.schedules.filter((s) => !s.paused).map(row)}{!h.schedules.some((s) => !s.paused) && <Row title="Nothing scheduled" />}</Panel>
            {h.schedules.some((s) => s.paused) && (<><SectionHeader title="Paused" /><Panel className="py-1">{h.schedules.filter((s) => s.paused).map(row)}</Panel></>)}
          </>
        )}
      </QueryState>
      <Sheet visible={!!selected} title={selected?.title ?? ''} onClose={() => setSelected(null)}>
        <View className="gap-2">
          {selected?.beneficiaryId && <Button label="Pay now" onPress={() => { const s = selected; setSelected(null); router.push(`/amount?mode=send&beneficiaryId=${s.beneficiaryId}`); }} />}
          <Button label={selected?.paused ? 'Resume' : 'Pause'} variant="secondary" loading={toggle.isPending} onPress={() => toggle.mutate({ scheduleId: selected!.id })} />
          <Button label="Delete" variant="danger" loading={remove.isPending} onPress={() => remove.mutate({ scheduleId: selected!.id })} />
        </View>
      </Sheet>
    </Screen>
  );
}
