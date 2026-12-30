import { router } from 'expo-router';
import { Clock, Search as SearchIcon, X } from 'lucide-react-native';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';
import { PeopleStrip } from '@/components/payments/PeopleStrip';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row, SectionHeader, SkeletonList } from '@/components/ui/Blocks';
import { Chip, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Segments, Tiles } from '@/components/ui/Kit';
import { goBack, Screen } from '@/components/ui/Screen';
import { CATEGORY } from '@/constants/categories';
import { useBeneficiaries, useHistory } from '@/hooks/queries';
import { useSettings } from '@/stores/settings';
import type { Category } from '@/types';

export default function Search() {
  const recent = useSettings((s) => s.recentSearches);
  const set = useSettings((s) => s.set);
  const people = useBeneficiaries().data ?? [];
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | 'payments' | 'people'>('all');
  const term = useDeferredValue(q.trim());
  const history = useHistory({ q: term || undefined });
  const remember = () => { const t = q.trim(); if (t) set({ recentSearches: [t, ...recent.filter((r) => r !== t)].slice(0, 5) }); };
  const matches = people.filter((p) => `${p.name} ${p.username}`.toLowerCase().includes(term.toLowerCase()));
  const payments = history.data?.pages[0].items ?? [];
  const profile = (id: string) => { remember(); router.push(`/person/${id}`); };

  return (
    <Screen>
      <View className="flex-row items-center gap-2 px-[22px] pb-3">
        <View className="flex-1"><Input autoFocus icon={SearchIcon} value={q} onChangeText={setQ} onSubmitEditing={remember} returnKeyType="search" placeholder="Search payments and people" accessibilityLabel="Search payments and people" /></View>
        <Chip label="Cancel" onPress={goBack} />
      </View>
      {!term ? (
        <>
          {recent.length > 0 && (
            <>
              <SectionHeader title="Recent" action="Clear" onAction={() => set({ recentSearches: [] })} />
              <Panel className="py-1">{recent.map((r) => <Row key={r} leading={<IconTile icon={Clock} />} title={r} trailing={<IconButton icon={X} label={`Remove ${r}`} onPress={() => set({ recentSearches: recent.filter((x) => x !== r) })} />} onPress={() => setQ(r)} />)}</Panel>
            </>
          )}
          <SectionHeader title="People" />
          <PeopleStrip people={people} onSelect={(p) => profile(p.id)} />
          <SectionHeader title="Categories" />
          <Tiles items={(['food', 'shopping', 'transport', 'bills', 'subscriptions', 'transfer'] as Category[]).map((c) => ({ label: CATEGORY[c].label, icon: CATEGORY[c].icon, onPress: () => router.dismissTo(`/activity?category=${c}`) }))} />
        </>
      ) : (
        <>
          <Segments options={[['all', 'All'], ['payments', 'Payments'], ['people', 'People']]} value={tab} onChange={setTab} />
          {tab !== 'payments' && matches.length > 0 && (
            <><SectionHeader title="People" /><Panel className="py-1">{matches.map((p) => <Row key={p.id} leading={<Avatar seed={p.avatar} name={p.name} size={40} />} title={p.name} subtitle={`@${p.username}`} chevron onPress={() => profile(p.id)} />)}</Panel></>
          )}
          {tab !== 'people' && (
            <><SectionHeader title="Payments" />{!history.data ? <SkeletonList /> : <Panel className="py-1">{payments.map((t) => <TransactionRow key={t.id} tx={t} />)}{!payments.length && <Row title="No payments match" />}</Panel>}</>
          )}
          {tab === 'people' && !matches.length && <Panel className="py-1"><Row title="No people match" /></Panel>}
        </>
      )}
    </Screen>
  );
}
