import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button, Chip } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Badge, Hero, Pad } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { useHub, useOp } from '@/hooks/useHub';
import { useSession } from '@/stores/session';

export default function Referral() {
  const hub = useHub();
  const code = `${useSession((s) => s.user!.username).toUpperCase()}25`;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const invite = useOp('invite.send', () => { setOpen(false); toast('Invite recorded'); });
  return (
    <Screen back>
      <Hero title="Invite a friend" body="Share your code. This prototype records invites but pays no real reward."><View /></Hero>
      <Panel className="flex-row items-center justify-between p-4">
        <View><T className="text-[12px] text-muted">Your code</T><T className="text-[22px]">{code}</T></View>
        <Chip label="Copy" onPress={() => void Clipboard.setStringAsync(code).then(() => toast('Code copied'))} />
      </Panel>
      <Pad className="pt-3">
        <Button label="Share invite" onPress={() => void Share.share({ message: `Try Finora with my code ${code}` }).catch(() => {})} />
        <Button label="Record an invite" variant="text" onPress={() => { setName(''); setOpen(true); }} />
      </Pad>
      <SectionHeader title="Your invites" />
      <QueryState query={hub}>
        {(h) => <Panel className="py-1">{h.invites.map((i, n) => <Row key={n} leading={<Avatar seed={i.avatar} name={i.name} size={38} />} title={i.name} trailing={<Badge label={i.status === 'joined' ? 'Joined' : 'Pending'} tone={i.status === 'joined' ? 'good' : 'warn'} />} />)}{!h.invites.length && <Row title="No invites yet" />}</Panel>}
      </QueryState>
      <Sheet visible={open} title="Record an invite" onClose={() => setOpen(false)}>
        <Input value={name} onChangeText={setName} placeholder="Friend’s name" accessibilityLabel="Friend name" />
        <View className="pt-3"><Button label="Save" loading={invite.isPending} disabled={!name.trim()} onPress={() => invite.mutate({ name })} /></View>
      </Sheet>
    </Screen>
  );
}
