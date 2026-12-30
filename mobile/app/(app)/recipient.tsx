import { router, useLocalSearchParams } from 'expo-router';
import { Search, Users } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { BeneficiaryForm } from '@/components/payments/BeneficiaryForm';
import { PeopleStrip, recentPeople } from '@/components/payments/PeopleStrip';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { useBeneficiaries } from '@/hooks/queries';
import type { Beneficiary } from '@/types';

export default function Recipient() {
  const mode = useLocalSearchParams<{ mode?: string }>().mode === 'request' ? 'request' : 'send';
  const people = useBeneficiaries();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const pick = (b: Beneficiary) => router.push(`/amount?mode=${mode}&beneficiaryId=${b.id}`);
  const term = q.trim().toLowerCase().replace(/^@/, '');
  return (
    <Screen back title={mode === 'send' ? 'Send money' : 'Request money'}>
      <View className="px-[22px]"><Input icon={Search} value={q} onChangeText={setQ} placeholder="Name, username or bank" accessibilityLabel="Search contacts" autoCapitalize="none" /></View>
      <QueryState query={people}>
        {(list) => {
          const found = list.filter((b) => `${b.name} ${b.username} ${b.bankName}`.toLowerCase().includes(term));
          return (
            <>
              {!term && list.length > 0 && (<><SectionHeader title="Recent" /><PeopleStrip people={recentPeople(list)} onSelect={pick} /></>)}
              <SectionHeader title="Contacts" action="Add new" onAction={() => setAdding(true)} />
              {found.length ? (
                <Panel className="py-1">{found.map((b) => <Row key={b.id} leading={<Avatar seed={b.avatar} name={b.name} size={40} />} title={b.name} subtitle={`@${b.username} · ${b.bankName}`} chevron onPress={() => pick(b)} />)}</Panel>
              ) : <EmptyState icon={Users} title={term ? 'No match' : 'No contacts yet'} action="Add beneficiary" onAction={() => setAdding(true)} />}
            </>
          );
        }}
      </QueryState>
      <BeneficiaryForm visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}
