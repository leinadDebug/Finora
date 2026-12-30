import { router } from 'expo-router';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Action, Pad, Radio } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useBeneficiaries } from '@/hooks/queries';
import { useOp } from '@/hooks/useHub';

export default function NewGroup() {
  const people = useBeneficiaries().data ?? [];
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const create = useOp<{ id: string }>('group.create', (g) => router.replace(`/groups/${g.id}`));
  return (
    <Screen back title="New group" footer={<><ErrorText error={create.error} /><Action label="Create group" loading={create.isPending} disabled={!name.trim() || !picked.length} onPress={() => create.mutate({ name, memberIds: picked })} /></>}>
      <Pad><Input value={name} onChangeText={setName} placeholder="Group name" accessibilityLabel="Group name" /></Pad>
      <SectionHeader title="Add people" />
      <Panel className="py-1">
        {people.map((p) => <Row key={p.id} leading={<Avatar seed={p.avatar} name={p.name} size={38} />} title={p.name} subtitle={`@${p.username}`} trailing={<Radio on={picked.includes(p.id)} />}
          onPress={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id].slice(0, 10))} />)}
      </Panel>
    </Screen>
  );
}
