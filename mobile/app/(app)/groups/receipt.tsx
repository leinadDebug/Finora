import { router } from 'expo-router';
import { Plus, ScanLine as ScanIcon, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Action, Segments, Table, ToggleRow } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { useBeneficiaries } from '@/hooks/queries';
import { formatNaira, toMinor } from '@/utils/money';

interface Item { name: string; minor: number; who: string }
const SAMPLE: Item[] = [{ name: 'Jollof platter', minor: 1_450_000, who: 'all' }, { name: 'Grilled fish', minor: 980_000, who: 'me' }, { name: 'Chapman x3', minor: 450_000, who: 'all' }];

export default function ReceiptSplit() {
  const people = useBeneficiaries().data ?? [];
  const [items, setItems] = useState<Item[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [service, setService] = useState(true);
  const subtotal = items.reduce((n, i) => n + i.minor, 0);
  const extra = service ? Math.round(subtotal / 10) : 0;
  const heads = friends.length + 1;
  // Each person's items plus their proportional share of the service charge.
  const shareOf = (who: string) => {
    const own = items.reduce((n, i) => n + (i.who === who ? i.minor : i.who === 'all' ? Math.floor(i.minor / heads) : 0), 0);
    return subtotal ? own + Math.floor((extra * own) / subtotal) : 0;
  };
  const owners = [['all', 'Everyone'], ['me', 'You'], ...friends.map((f) => [f, people.find((p) => p.id === f)?.name.split(' ')[0] ?? ''])] as [string, string][];
  return (
    <Screen back title="Split a receipt" subtitle="Scanning is simulated: load a sample or type the items." footer={
      <Action label="Request their shares" disabled={!friends.length || !items.length} onPress={() => router.push({ pathname: '/split', params: { shares: JSON.stringify(Object.fromEntries(friends.map((f) => [f, shareOf(f)]))), note: 'Receipt split' } })} />
    }>
      <Segments options={people.map((p) => [p.id, p.name.split(' ')[0]] as const).filter(([id]) => !friends.includes(id))} value="" onChange={(id) => setFriends([...friends, id])} />
      <SectionHeader title={`With you${friends.length ? ` and ${friends.length}` : ''}`} action={friends.length ? 'Clear' : undefined} onAction={() => { setFriends([]); setItems(items.map((i) => ({ ...i, who: friends.includes(i.who) ? 'all' : i.who }))); }} />
      <Panel className="py-1">
        {items.map((item, n) => (
          <View key={n} className="pb-2">
            <Row title={item.name} trailing={<View className="flex-row items-center gap-2"><Money minor={item.minor} className="text-[14px]" /><IconButton icon={Trash2} label={`Remove ${item.name}`} onPress={() => setItems(items.filter((_, i) => i !== n))} /></View>} />
            <View className="-mx-2"><Segments options={owners} value={item.who} onChange={(who) => setItems(items.map((x, i) => (i === n ? { ...x, who } : x)))} /></View>
          </View>
        ))}
        {!items.length && <Row title="No items yet" subtitle="Load the sample or add one below." />}
      </Panel>
      <View className="mt-3 flex-row justify-center gap-2 px-[22px]"><Button label="Load sample receipt" icon={ScanIcon} variant="secondary" onPress={() => setItems(SAMPLE)} /></View>
      <View className="mt-3 flex-row items-center gap-2 px-[22px]">
        <View className="flex-[2]"><Input value={name} onChangeText={setName} placeholder="Item" accessibilityLabel="Item name" /></View>
        <View className="flex-1"><Input value={price} onChangeText={(v) => /^\d*(\.\d{0,2})?$/.test(v) && setPrice(v)} placeholder="₦" keyboardType="decimal-pad" accessibilityLabel="Item price" /></View>
        <IconButton icon={Plus} label="Add item" onPress={() => { if (name.trim() && toMinor(price) > 0) { setItems([...items, { name: name.trim(), minor: toMinor(price), who: 'all' }]); setName(''); setPrice(''); } }} />
      </View>
      <View className="h-4" />
      <Panel className="py-1"><ToggleRow title="10% service charge" value={service} onChange={setService} /></Panel>
      <View className="h-3" />
      <Table rows={[['Total', formatNaira(subtotal + extra)], ['Your share', formatNaira(subtotal + extra - friends.reduce((n, f) => n + shareOf(f), 0))], ...friends.map((f) => [people.find((p) => p.id === f)?.name ?? '', formatNaira(shareOf(f))] as [string, string])]} />
    </Screen>
  );
}
