import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Spark, walk } from '@/components/charts/Spark';
import { Keypad } from '@/components/payments/Keypad';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Action, Pad, Segments, Table } from '@/components/ui/Kit';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { useAccount } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatNaira, pressKey, toMinor } from '@/utils/money';
import { percent, valueOf } from './index';

const RANGES = [['1D', 1], ['1W', 2.2], ['1M', 4], ['1Y', 14]] as const;

export default function Stock() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const hub = useHub();
  const balance = useAccount().data?.balanceMinor ?? 0;
  const [range, setRange] = useState<(typeof RANGES)[number][0]>('1D');
  const [side, setSide] = useState<'buy' | 'sell' | null>(null);
  const [value, setValue] = useState('');
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const stock = hub.data?.stocks[symbol];
  const owned = hub.data && stock ? valueOf(hub.data, symbol) : 0;
  const holding = hub.data?.holdings.find((h) => h.symbol === symbol);
  const minor = toMinor(value);
  const limit = side === 'sell' ? owned : balance;
  const change = (stock?.change ?? 0) * RANGES.find(([r]) => r === range)![1];
  const review = () => {
    const buying = side === 'buy';
    setSide(null);
    setSpec({ op: buying ? 'invest.buy' : 'invest.sell', input: { symbol, amountMinor: minor }, title: `${buying ? 'Buy' : 'Sell'} ${formatNaira(minor)}`, body: stock!.name, rows: [['Price per share', formatNaira(stock!.priceMinor)], ['About', `${(minor / stock!.priceMinor).toFixed(6)} shares`], ['Fee', 'Free']], action: `Confirm ${buying ? 'buy' : 'sale'}`, done: 'Order filled', doneBody: 'Simulated order.' });
  };
  return (
    <Screen back footer={stock && (
      <View className="flex-row gap-3">
        <View className="flex-1"><Button label="Buy" onPress={() => { setValue(''); setSide('buy'); }} /></View>
        {owned > 0 && <View className="flex-1"><Button label="Sell" variant="secondary" onPress={() => { setValue(''); setSide('sell'); }} /></View>}
      </View>
    )}>
      <QueryState query={hub}>
        {() => !stock ? <T className="px-6 text-muted">Not available.</T> : (
          <>
            <Pad>
              <T className="text-[15px] text-muted">{stock.name} · {symbol}</T>
              <BigMoney minor={stock.priceMinor} size={38} />
              <T className={change >= 0 ? 'text-[13px] text-positive' : 'text-[13px] text-negative'}>{percent(Math.round(change))} · simulated</T>
              <View className="pt-4"><Spark data={walk(symbol + range, stock.priceMinor, change)} height={180} up={change >= 0} /></View>
            </Pad>
            <View className="pt-3"><Segments center options={RANGES.map(([r]) => [r, r] as const)} value={range} onChange={setRange} /></View>
            {holding && <><SectionHeader title="Your position" /><Table rows={[['Value', formatNaira(owned)], ['Shares', (holding.microShares / 1_000_000).toFixed(6)], ['Cost', formatNaira(holding.costMinor)]]} /></>}
            <SectionHeader title="About" />
            <Table rows={[['Market', 'Demo market'], ['Minimum order', formatNaira(100)]]} />
          </>
        )}
      </QueryState>
      <Sheet visible={!!side} title={side === 'sell' ? `Sell ${symbol}` : `Buy ${symbol}`} onClose={() => setSide(null)}>
        <View className="items-center py-2">
          <Naira className="text-[40px]">{`₦${value || '0'}`}</Naira>
          <Naira className={`text-[12.5px] ${minor > limit ? 'text-negative' : 'text-muted'}`}>{`${formatNaira(limit)} ${side === 'sell' ? 'available to sell' : 'available'}`}</Naira>
        </View>
        <Keypad onKey={(k) => setValue((v) => pressKey(v, k))} />
        {side === 'sell' && <Button label="Sell all" variant="text" onPress={() => setValue((owned / 100).toFixed(2))} />}
        <Action label="Review order" disabled={minor <= 0 || minor > limit} onPress={review} />
      </Sheet>
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
