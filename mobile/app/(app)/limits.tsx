import { router } from 'expo-router';
import { View } from 'react-native';
import { Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Bar } from '@/components/ui/Kit';
import { Naira } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useCards } from '@/hooks/queries';
import { formatNaira } from '@/utils/money';

export default function Limits() {
  const cards = useCards().data ?? [];
  return (
    <Screen back title="Limits" subtitle="What this prototype enforces.">
      <SectionHeader title="Cards, this month" />
      <View className="gap-3">
        {cards.map((c) => (
          <Panel key={c.id} className="gap-2 p-4">
            <T>{c.label} •••• {c.last4}</T>
            <Bar value={(c.spentThisMonthMinor / c.monthlyLimitMinor) * 100} />
            <Naira className="text-[12px] text-muted">{`${formatNaira(c.spentThisMonthMinor, { decimals: false })} of ${formatNaira(c.monthlyLimitMinor, { decimals: false })}`}</Naira>
          </Panel>
        ))}
        {!cards.length && <Panel className="p-4"><T className="text-muted">No cards yet.</T></Panel>}
      </View>
      <SectionHeader title="Other limits" />
      <Panel className="py-1">
        <Row title={formatNaira(1_000_000_000, { decimals: false })} subtitle="Largest single transaction" />
        <Row title={formatNaira(20_000_000, { decimals: false })} subtitle="Short loan maximum" />
        <Row title="Change card limits" subtitle="In Cards, then Controls" chevron onPress={() => router.navigate('/cards')} />
      </Panel>
    </Screen>
  );
}
