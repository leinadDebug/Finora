import { router } from 'expo-router';
import { ChartNoAxesColumn } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '@/api/services';
import { SpendChart } from '@/components/charts/SpendChart';
import { EmptyState, ErrorText, Panel, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { BigMoney, Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { CATEGORY } from '@/constants/categories';
import { useAction, useAnalytics } from '@/hooks/queries';
import { useTheme } from '@/hooks/useTheme';
import { useOffline } from '@/stores/network';
import { monthName, shortMonth } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

const percent = (v: number | null) => (v === null ? 'New' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`);
const tone = (v: number | null) => (!v ? 'text-muted' : v > 0 ? 'text-negative' : 'text-positive');

export default function Insights() {
  const query = useAnalytics();
  const offline = useOffline();
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [budget, setBudget] = useState('');
  const save = useAction(api.setBudget, () => setEditing(false));
  const shades = [colors.ink, colors.accent, colors.muted, colors.faint, colors.chip];

  return (
    <Screen back title="Insights" subtitle={query.data ? `${monthName(query.data.month)}, so far.` : undefined}>
      <QueryState query={query} rows={5}>
        {(a) => {
          // Four largest categories, the rest folded into one.
          const top = a.categories.slice(0, 4).map((c) => ({ ...c, label: CATEGORY[c.category].label as string, change: c.changePercent as number | null | undefined }));
          const rest = a.categories.slice(4);
          if (rest.length) top.push({ category: 'other', label: 'Everything else', amountMinor: rest.reduce((n, c) => n + c.amountMinor, 0), sharePercent: rest.reduce((n, c) => n + c.sharePercent, 0), changePercent: null, change: undefined });
          const used = a.budgetMinor ? Math.round((a.spentMinor / a.budgetMinor) * 100) : 0;
          return (
            <>
              <Panel className="p-4">
                <T className="text-[12.5px] text-muted">Spent this month</T>
                <BigMoney minor={a.spentMinor} size={34} />
                <View className="mb-3 mt-2 flex-row justify-between">
                  <T className="text-[12px] text-muted">Cumulative spend</T>
                  <View className="flex-row gap-3">
                    <T className="text-[12px] text-accent">— {shortMonth(a.month)}</T>
                    <T className="text-[12px] text-faint">— {shortMonth(a.previousMonth)}</T>
                  </View>
                </View>
                <SpendChart data={a} />
                <View className="mt-3 flex-row justify-between border-t border-line pt-3">
                  <View><T className="text-[11.5px] text-muted">Daily average</T><Naira className="text-[14px]">{formatNaira(a.dailyAverageMinor, { decimals: false })}</Naira></View>
                  <View><T className="text-[11.5px] text-muted">vs {shortMonth(a.previousMonth)} {a.elapsedDays}</T><T className={`text-[14px] ${tone(a.changePercent)}`}>{percent(a.changePercent)}</T></View>
                  <View><T className="text-[11.5px] text-muted">On pace for</T><Naira className="text-[14px]">{formatNaira(a.projectedMinor, { decimals: false })}</Naira></View>
                </View>
              </Panel>

              <SectionHeader title="Monthly budget" action="Edit" onAction={() => { save.reset(); setBudget(String(a.budgetMinor / 100)); setEditing(true); }} />
              <Panel className="p-4">
                <View className="h-2 overflow-hidden rounded-full bg-chip"><View className={`h-2 rounded-full ${used > 100 ? 'bg-negative' : 'bg-ink'}`} style={{ width: `${Math.min(used, 100)}%` }} /></View>
                <Naira className="mt-2 text-[13px] text-muted">{`${used}% of ${formatNaira(a.budgetMinor, { decimals: false })} · ${a.spentMinor > a.budgetMinor ? `${formatNaira(a.spentMinor - a.budgetMinor, { decimals: false })} over` : `${formatNaira(a.budgetMinor - a.spentMinor, { decimals: false })} left`}`}</Naira>
              </Panel>

              <SectionHeader title="Top categories" action="Budgets" onAction={() => router.push('/budgets')} />
              {top.length === 0 ? <EmptyState icon={ChartNoAxesColumn} title="No spending yet this month" /> : (
                <Panel className="p-4">
                  <View className="mb-2 h-2.5 flex-row gap-0.5 overflow-hidden rounded-full">
                    {top.map((c, i) => <View key={c.label} style={{ flex: c.amountMinor, backgroundColor: shades[i] }} />)}
                  </View>
                  {top.map((c, i) => (
                    <Pressable key={c.label} className="flex-row items-center gap-2.5 border-b border-line py-3">
                      <View className="h-3.5 w-1 rounded-full" style={{ backgroundColor: shades[i] }} />
                      <T className="flex-1 text-[14px]" numberOfLines={1}>{c.label}</T>
                      <T className="w-9 text-right text-[12px] text-muted">{c.sharePercent}%</T>
                      <T className={`w-11 text-right text-[12px] ${tone(c.change ?? null)}`}>{c.change === undefined ? '' : percent(c.change)}</T>
                      <Naira className="min-w-[88px] text-right text-[13.5px]">{formatNaira(c.amountMinor, { decimals: false })}</Naira>
                    </Pressable>
                  ))}
                </Panel>
              )}
            </>
          );
        }}
      </QueryState>
      <Sheet visible={editing} title="Monthly budget" onClose={() => setEditing(false)}>
        <Input value={budget} onChangeText={setBudget} keyboardType="decimal-pad" accessibilityLabel="Budget in naira" placeholder="Amount in naira" />
        <ErrorText error={save.error} />
        <View className="mt-3"><Button label="Save budget" loading={save.isPending} disabled={offline || toMinor(budget) <= 0} onPress={() => save.mutate(toMinor(budget))} /></View>
      </Sheet>
    </Screen>
  );
}
