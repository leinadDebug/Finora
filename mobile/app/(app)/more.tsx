import { router } from 'expo-router';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarClock, ChartNoAxesColumn, CircleDollarSign, Download, Gift, Globe, HandCoins, Link2, PiggyBank, Plus, QrCode, Receipt, ReceiptText, Repeat, Search, Sparkles, Star, Target, TrendingUp, Users, Wallet, Coins, ScrollText, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Pad, Tiles } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';

const GROUPS: [string, [string, LucideIcon, string][]][] = [
  ['Money', [['Send', ArrowUpRight, '/recipient?mode=send'], ['Request', ArrowDownLeft, '/recipient?mode=request'], ['Add money', Plus, '/add-money'], ['Scan to pay', QrCode, '/scan'], ['Send abroad', Globe, '/abroad'], ['Convert', ArrowLeftRight, '/convert'], ['Cash out', Download, '/cashout'], ['Cheque', ScrollText, '/cheque'], ['Pay bills', Receipt, '/bills'], ['Scheduled', CalendarClock, '/scheduled'], ['Pay link', Link2, '/request-link'], ['Wallet', Wallet, '/wallet']]],
  ['Together', [['Split a bill', HandCoins, '/split'], ['Groups', Users, '/groups'], ['Pools', Target, '/pool'], ['Send a gift', Gift, '/gift']]],
  ['Grow', [['Save', PiggyBank, '/savings'], ['Round-ups', Coins, '/roundups'], ['Invest', TrendingUp, '/invest'], ['Borrow', CircleDollarSign, '/borrow']]],
  ['Manage', [['Insights', ChartNoAxesColumn, '/insights'], ['Budgets', ReceiptText, '/budgets'], ['Subscriptions', Repeat, '/subscriptions'], ['Rewards', Star, '/rewards']]],
];

export default function More() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const results = GROUPS.flatMap(([group, items]) => items.map((i) => [group, ...i] as const)).filter(([, label]) => label.toLowerCase().includes(term));
  return (
    <Screen back title="More">
      <Pad><Input icon={Search} value={q} onChangeText={setQ} placeholder="Search Finora features" accessibilityLabel="Search features" /></Pad>
      {term ? (
        <>
          <SectionHeader title={`${results.length} result${results.length === 1 ? '' : 's'}`} />
          <Panel className="py-1">{results.map(([group, label, icon, path]) => <Row key={path} leading={<IconTile icon={icon} />} title={label} subtitle={group} chevron onPress={() => router.push(path as never)} />)}</Panel>
        </>
      ) : GROUPS.map(([group, items]) => (
        <View key={group}>
          <SectionHeader title={group} />
          <Tiles items={items.map(([label, icon, path]) => ({ label, icon, onPress: () => router.push(path as never) }))} />
        </View>
      ))}
      <SectionHeader title="Can’t find it?" />
      <Panel className="py-1"><Row leading={<IconTile icon={Sparkles} />} title="Ask about your money" chevron onPress={() => router.push('/ask')} /></Panel>
    </Screen>
  );
}
