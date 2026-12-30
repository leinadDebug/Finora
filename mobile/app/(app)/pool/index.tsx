import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText, Panel, SectionHeader } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Action, AmountCard, Bar, Segments, ToggleRow } from '@/components/ui/Kit';
import { Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { Press } from '@/components/ui/Motion';
import { useHub, useOp } from '@/hooks/useHub';
import { dueLabel, inDays } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

export default function Pools() {
  const hub = useHub();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [days, setDays] = useState('7');
  const [showNames, setShowNames] = useState(true);
  const [allowNotes, setAllowNotes] = useState(true);
  const create = useOp<{ id: string }>('pool.create', (p) => { setCreating(false); router.push(`/pool/${p.id}`); });
  return (
    <Screen back title="Money pools" subtitle="Collect from friends for one thing." footer={<Button label="Start a pool" onPress={() => { create.reset(); setName(''); setGoal(''); setCreating(true); }} />}>
      <QueryState query={hub}>
        {(h) => (
          <>
            <SectionHeader title="Open pools" />
            <View className="gap-3">
              {h.pools.map((p) => {
                const raised = p.contributions.reduce((n, c) => n + c.amountMinor, 0);
                return (
                  <Press key={p.id} accessibilityRole="button" accessibilityLabel={p.name} onPress={() => router.push(`/pool/${p.id}`)}>
                    <Panel className="gap-2 p-4">
                      <T className="text-[15px]">{p.name}</T>
                      <Bar value={(raised / p.goalMinor) * 100} />
                      <Naira className="text-[12px] text-muted">{`${formatNaira(raised, { decimals: false })} of ${formatNaira(p.goalMinor, { decimals: false })} · ends ${dueLabel(p.ends)}`}</Naira>
                    </Panel>
                  </Press>
                );
              })}
              {!h.pools.length && <Panel className="p-4"><T className="text-muted">No pools yet.</T></Panel>}
            </View>
          </>
        )}
      </QueryState>
      <Sheet visible={creating} title="Start a money pool" onClose={() => setCreating(false)}>
        <View className="gap-3">
          <Input value={name} onChangeText={setName} placeholder="Pool name" accessibilityLabel="Pool name" />
          <View className="-mx-[22px]"><AmountCard label="Goal" value={goal} onChange={setGoal} /></View>
          <View className="-mx-[22px]"><Segments options={[['7', '1 week'], ['14', '2 weeks'], ['30', '1 month']]} value={days} onChange={setDays} /></View>
          <View className="-mx-[22px]">
            <ToggleRow title="Show who paid" value={showNames} onChange={setShowNames} />
            <ToggleRow title="Allow notes" value={allowNotes} onChange={setAllowNotes} />
          </View>
          <ErrorText error={create.error} />
          <Action label="Create pool" loading={create.isPending} disabled={!name.trim() || toMinor(goal) <= 0} onPress={() => create.mutate({ name, goalMinor: toMinor(goal), ends: inDays(Number(days)), showNames, allowNotes })} />
        </View>
      </Sheet>
    </Screen>
  );
}
