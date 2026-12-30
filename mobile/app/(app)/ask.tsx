import { router } from 'expo-router';
import { ArrowUp, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Segments } from '@/components/ui/Kit';
import { Appear } from '@/components/ui/Motion';
import { Naira } from '@/components/ui/Money';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { CATEGORY } from '@/constants/categories';
import { useAccount, useAnalytics, useCards } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { formatNaira } from '@/utils/money';
import type { Category } from '@/types';

/** A rule-based helper over your own figures. It is not an AI model and nothing leaves the app. */
export default function Ask() {
  const account = useAccount().data;
  const analytics = useAnalytics().data;
  const hub = useHub().data;
  const cards = useCards().data ?? [];
  const [text, setText] = useState('');
  const [log, setLog] = useState<{ q: string; a: string; go?: string }[]>([]);
  const n = (v: number) => formatNaira(v, { decimals: false });

  const answer = (question: string): { a: string; go?: string } => {
    const q = question.toLowerCase();
    if (!account || !analytics || !hub) return { a: 'I’m still loading your figures. Try again in a moment.' };
    const category = (Object.keys(CATEGORY) as Category[]).find((c) => q.includes(c) || q.includes(CATEGORY[c].label.toLowerCase().split(' ')[0]));
    if (category) {
      const spent = analytics.categories.find((c) => c.category === category)?.amountMinor ?? 0;
      const limit = hub.budgets[category];
      return { a: `You’ve spent ${n(spent)} on ${CATEGORY[category].label.toLowerCase()} this month${limit ? `, out of a ${n(limit)} budget` : ''}.`, go: '/budgets' };
    }
    if (/balance|have|left/.test(q)) return { a: `Your balance is ${formatNaira(account.balanceMinor)}.`, go: '/wallet' };
    if (/bill|due/.test(q)) {
      const due = hub.bills.filter((b) => !b.paidAt);
      return { a: due.length ? `${due.length} bills due, ${n(due.reduce((s, b) => s + b.amountMinor, 0))} in total. Next is ${due[0].name}.` : 'No bills are due.', go: '/bills' };
    }
    if (/sav|goal/.test(q)) return { a: `You’ve saved ${n(hub.goals.reduce((s, g) => s + g.savedMinor, 0))} across ${hub.goals.length} goals.`, go: '/savings' };
    if (/card|freeze/.test(q)) return { a: `You have ${cards.length} card${cards.length === 1 ? '' : 's'}. You can freeze them in Card controls.`, go: '/cards' };
    if (/spen|most|where/.test(q)) {
      const top = analytics.categories.slice(0, 3).map((c) => `${CATEGORY[c.category].label} ${n(c.amountMinor)}`).join(', ');
      return { a: `${n(analytics.spentMinor)} spent this month. Biggest: ${top || 'nothing yet'}.`, go: '/insights' };
    }
    return { a: 'I can answer about your balance, spending by category, bills, savings and cards.' };
  };
  const ask = (q: string) => { if (!q.trim()) return; setLog((l) => [...l, { q: q.trim(), ...answer(q) }]); setText(''); };

  return (
    <Screen back title="Ask" subtitle="Quick answers from your own figures. Simple rules, not AI." footer={
      <View className="gap-2">
        <View className="-mx-[22px]"><Segments options={['Food this month', 'Where did it go?', 'Bills due', 'My balance'].map((s) => [s, s] as const)} value="" onChange={ask} /></View>
        <View className="flex-row items-center gap-2">
          <View className="flex-1"><Input value={text} onChangeText={setText} onSubmitEditing={() => ask(text)} returnKeyType="send" placeholder="Ask about your money" accessibilityLabel="Question" /></View>
          <IconButton icon={ArrowUp} label="Ask" onPress={() => ask(text)} />
        </View>
      </View>
    }>
      <View className="gap-4 px-[22px]">
        {log.map((m, i) => (
          <Appear key={i}>
            <View className="mb-3 max-w-[85%] self-end rounded-2xl bg-panel px-4 py-3"><T className="text-[14px]">{m.q}</T></View>
            <View className="flex-row gap-3">
              <Sparkles size={16} color="#FC4C01" />
              <View className="flex-1"><Naira className="text-[14.5px] leading-6">{m.a}</Naira>{m.go && <T accessibilityRole="link" onPress={() => router.push(m.go as never)} className="mt-1 text-[13px] text-accent">Open</T>}</View>
            </View>
          </Appear>
        ))}
      </View>
    </Screen>
  );
}
