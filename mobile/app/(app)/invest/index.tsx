import { router } from 'expo-router';
import { Repeat } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Spark, walk } from '@/components/charts/Spark';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Notes, Pad } from '@/components/ui/Kit';
import { BigMoney, Money, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useHub } from '@/hooks/useHub';
import { useSettings } from '@/stores/settings';
import type { HubView } from '@/types';
import { formatNaira } from '@/utils/money';
import { AlertTriangle, FlaskConical } from 'lucide-react-native';

export const valueOf = (h: HubView, symbol: string) => {
  const holding = h.holdings.find((x) => x.symbol === symbol);
  return holding ? Math.floor((holding.microShares * h.stocks[symbol].priceMinor) / 1_000_000) : 0;
};
export const percent = (bp: number) => `${bp >= 0 ? '+' : ''}${(bp / 100).toFixed(2)}%`;

export default function Invest() {
  const hub = useHub();
  const accepted = useSettings((s) => s.investAccepted);
  const setSettings = useSettings((s) => s.set);
  const [search, setSearch] = useState('');

  if (!accepted) return (
    <Screen back title="Before you invest" footer={<Button label="I understand" onPress={() => setSettings({ investAccepted: true })} />}>
      <Notes items={[[FlaskConical, 'Everything here is simulated. Prices are invented and no shares are bought.'], [AlertTriangle, 'Real investments can lose value. This is not financial advice.']]} />
    </Screen>
  );

  return (
    <Screen back title="Investing" subtitle="Simulated prices, test money.">
      <QueryState query={hub}>
        {(h) => {
          const value = h.holdings.reduce((n, x) => n + valueOf(h, x.symbol), 0);
          const cost = h.holdings.reduce((n, x) => n + x.costMinor, 0);
          const matches = Object.entries(h.stocks).filter(([s, x]) => `${s} ${x.name}`.toLowerCase().includes(search.toLowerCase()));
          return (
            <>
              <Pad>
                <T className="text-[13px] text-muted">Portfolio</T>
                <BigMoney minor={value} size={38} sensitive />
                <Naira className={`text-[13px] ${value >= cost ? 'text-positive' : 'text-negative'}`}>{`${value >= cost ? '+' : '−'}${formatNaira(Math.abs(value - cost))} all time`}</Naira>
                {value > 0 && <View className="pt-3"><Spark data={walk('portfolio', value, cost ? ((value - cost) / cost) * 10_000 + 150 : 150)} up={value >= cost} /></View>}
              </Pad>
              <SectionHeader title="Holdings" />
              <Panel className="py-1">
                {h.holdings.map((x) => <Row key={x.symbol} leading={<Avatar name={x.symbol} size={40} />} title={x.name} subtitle={`${(x.microShares / 1_000_000).toFixed(4)} shares`}
                  trailing={<View className="items-end"><Money minor={valueOf(h, x.symbol)} sensitive className="text-[14px]" /><T className={`text-[12px] ${h.stocks[x.symbol].change >= 0 ? 'text-positive' : 'text-negative'}`}>{percent(h.stocks[x.symbol].change)}</T></View>}
                  onPress={() => router.push(`/invest/${x.symbol}`)} />)}
                {!h.holdings.length && <Row title="You don’t own anything yet" subtitle="Pick something below." />}
              </Panel>
              <SectionHeader title="Automate" />
              <Panel className="py-1"><Row leading={<IconTile icon={Repeat} />} title="Auto-invest" subtitle={h.autoInvest ? `${formatNaira(h.autoInvest.amountMinor, { decimals: false })} into ${h.autoInvest.symbol} ${h.autoInvest.frequency}` : 'Off'} chevron onPress={() => router.push('/invest/auto')} /></Panel>
              <SectionHeader title="Discover" />
              <Pad className="pb-3"><Input value={search} onChangeText={setSearch} placeholder="Search companies and funds" accessibilityLabel="Search investments" /></Pad>
              <Panel className="py-1">
                {matches.map(([symbol, x]) => <Row key={symbol} leading={<Avatar name={symbol} size={40} />} title={x.name} subtitle={symbol}
                  trailing={<View className="items-end"><Money minor={x.priceMinor} className="text-[14px]" /><T className={`text-[12px] ${x.change >= 0 ? 'text-positive' : 'text-negative'}`}>{percent(x.change)}</T></View>} onPress={() => router.push(`/invest/${symbol}`)} />)}
                {!matches.length && <Row title="No matches" />}
              </Panel>
            </>
          );
        }}
      </QueryState>
    </Screen>
  );
}
