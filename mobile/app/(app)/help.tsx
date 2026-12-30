import { router } from 'expo-router';
import { ArrowUpRight, CreditCard, MessageCircle, Search, ShieldCheck, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Pad, Tiles } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';

const FAQ: [string, string, string][] = [
  ['Payments', 'How long do transfers take?', 'Transfers in this prototype are simulated and complete instantly.'],
  ['Payments', 'What does sending abroad cost?', 'The demo charges a flat NGN 7,500 fee at a fixed, invented exchange rate.'],
  ['Cards', 'How do I freeze my card?', 'Open Cards, then Controls, and turn on Freeze card.'],
  ['Cards', 'Why was a test purchase declined?', 'The card may be frozen, over its limit, or online payments may be off.'],
  ['Account', 'Is this real money?', 'No. Every balance, card, bank and investment is simulated test data.'],
  ['Account', 'How do I reset the demo?', 'Settings, then Account and budget, then Reset demo data.'],
  ['Security', 'How do I protect payments?', 'Turn on a passcode and the biometric lock in Settings, then Security.'],
];

export default function Help() {
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('');
  const [open, setOpen] = useState<(typeof FAQ)[number] | null>(null);
  const list = FAQ.filter(([t, question, a]) => (!topic || t === topic) && `${question} ${a}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen back title="How can we help?">
      <Pad className="pb-3"><Input icon={Search} value={q} onChangeText={setQ} placeholder="Search help" accessibilityLabel="Search help" /></Pad>
      <Tiles columns={2} items={([['Payments', ArrowUpRight], ['Cards', CreditCard], ['Account', UserRound], ['Security', ShieldCheck]] as const).map(([label, icon]) => ({ label, icon, onPress: () => setTopic(topic === label ? '' : label), dot: topic === label }))} />
      <SectionHeader title={topic || 'Popular questions'} action={topic ? 'Show all' : undefined} onAction={() => setTopic('')} />
      <Panel className="py-1">{list.map((f) => <Row key={f[1]} title={f[1]} chevron onPress={() => setOpen(f)} />)}{!list.length && <Row title="No answers match" />}</Panel>
      <SectionHeader title="Still stuck?" />
      <Panel className="py-1"><Row leading={<IconTile icon={MessageCircle} />} title="Ask about your money" subtitle="Instant rule-based answers. There is no live support in this demo." chevron onPress={() => router.push('/ask')} /></Panel>
      <Sheet visible={!!open} title={open?.[1] ?? ''} onClose={() => setOpen(null)}><T className="pb-4 text-[14px] leading-6 text-muted">{open?.[2]}</T></Sheet>
    </Screen>
  );
}
