import { router } from 'expo-router';
import { Plus, Star, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '@/api/services';
import { BeneficiaryForm } from '@/components/payments/BeneficiaryForm';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, ErrorText, Panel, Row } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useAction, useBeneficiaries } from '@/hooks/queries';
import { useTheme } from '@/hooks/useTheme';
import { useOffline } from '@/stores/network';
import type { Beneficiary } from '@/types';

export default function Beneficiaries() {
  const query = useBeneficiaries();
  const offline = useOffline();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<Beneficiary | null>(null);
  const [panel, setPanel] = useState<'actions' | 'form' | 'remove' | null>(null);
  const favorite = useAction((b: Beneficiary) => api.updateBeneficiary(b.id, { favorite: !b.favorite }));
  const remove = useAction((id: string) => api.removeBeneficiary(id), () => setPanel(null));
  const add = () => { setSelected(null); setPanel('form'); };
  const pay = (mode: string) => { setPanel(null); router.push(`/amount?mode=${mode}&beneficiaryId=${selected!.id}`); };

  return (
    <Screen back title="Beneficiaries" right={<IconButton icon={Plus} label="Add beneficiary" onPress={add} />}>
      <ErrorText error={favorite.error} />
      <QueryState query={query}>
        {(list) => list.length ? (
          <Panel className="py-1">
            {list.map((b) => (
              <Row key={b.id} leading={<Avatar seed={b.avatar} name={b.name} size={40} />} title={b.name} subtitle={`${b.bankName} •••• ${b.accountLast4}`}
                onPress={() => { setSelected(b); setPanel('actions'); }}
                trailing={
                  <Pressable accessibilityRole="button" accessibilityLabel={b.favorite ? `Unfavourite ${b.name}` : `Favourite ${b.name}`} hitSlop={10} disabled={offline} onPress={() => favorite.mutate(b)}>
                    <Star size={18} color={b.favorite ? colors.accent : colors.faint} fill={b.favorite ? colors.accent : 'none'} />
                  </Pressable>
                } />
            ))}
          </Panel>
        ) : <EmptyState icon={Users} title="No beneficiaries" body="Save people you pay often." action="Add beneficiary" onAction={add} />}
      </QueryState>
      <Sheet visible={panel === 'actions'} title={selected?.name ?? ''} onClose={() => setPanel(null)}>
        <View className="gap-2">
          <Button label="Send money" onPress={() => pay('send')} />
          <Button label="Request money" variant="secondary" onPress={() => pay('request')} />
          <Button label="Edit" variant="secondary" disabled={offline} onPress={() => setPanel('form')} />
          <Button label="Remove" variant="text" disabled={offline} onPress={() => { remove.reset(); setPanel('remove'); }} />
        </View>
      </Sheet>
      <BeneficiaryForm visible={panel === 'form'} existing={selected} onClose={() => setPanel(null)} />
      <Confirm visible={panel === 'remove'} title="Remove beneficiary?" body={`${selected?.name} will be removed. Past payments stay in your history.`} action="Remove"
        loading={remove.isPending} error={remove.error} onClose={() => setPanel(null)} onConfirm={() => remove.mutate(selected!.id)} />
    </Screen>
  );
}
