import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { T } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { dueLabel, isoDay, monthName } from '@/utils/date';

export type Range = { from?: string; to?: string };

export function rangePresets(): { label: string; range: Range }[] {
  const t = new Date();
  const day = (y: number, m: number, d: number) => isoDay(new Date(y, m, d));
  return [
    { label: 'Any time', range: {} },
    { label: 'Last 7 days', range: { from: day(t.getFullYear(), t.getMonth(), t.getDate() - 6), to: isoDay(t) } },
    { label: 'This month', range: { from: day(t.getFullYear(), t.getMonth(), 1), to: isoDay(t) } },
    { label: 'Last month', range: { from: day(t.getFullYear(), t.getMonth() - 1, 1), to: day(t.getFullYear(), t.getMonth(), 0) } },
  ];
}
export const rangeLabel = (r: Range) => (r.from ? `${dueLabel(r.from)}${r.to && r.to !== r.from ? ` – ${dueLabel(r.to)}` : ''}` : '');

/** Tap a start day, then an end day. */
export function RangeCalendar({ range, onChange }: { range: Range; onChange: (r: Range) => void }) {
  const { colors } = useTheme();
  const [view, setView] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const shift = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const blanks = (view.getDay() + 6) % 7;
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const pick = (iso: string) => {
    if (!range.from || range.to !== range.from || iso < range.from) onChange({ from: iso, to: iso });
    else onChange({ from: range.from, to: iso });
  };
  return (
    <View>
      <View className="flex-row items-center justify-between py-2">
        <Pressable accessibilityLabel="Previous month" onPress={() => shift(-1)} hitSlop={10}><ChevronLeft size={20} color={colors.ink} /></Pressable>
        <T className="text-[14px]">{monthName(isoDay(view).slice(0, 7))} {view.getFullYear()}</T>
        <Pressable accessibilityLabel="Next month" onPress={() => shift(1)} hitSlop={10}><ChevronRight size={20} color={colors.ink} /></Pressable>
      </View>
      <View className="flex-row flex-wrap">
        {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={{ width: '14.28%' }} />)}
        {Array.from({ length: count }, (_, i) => {
          const iso = isoDay(new Date(view.getFullYear(), view.getMonth(), i + 1));
          const edge = iso === range.from || iso === range.to;
          const inside = !!range.from && !!range.to && iso > range.from && iso < range.to;
          return (
            <Pressable key={iso} accessibilityLabel={iso} onPress={() => pick(iso)} style={{ width: '14.28%' }} className="h-9 items-center justify-center">
              <View className={`h-8 w-8 items-center justify-center rounded-full ${edge ? 'bg-accent' : inside ? 'bg-chip' : ''}`}>
                <T className={`text-[13px] ${edge ? 'text-white' : 'text-ink'}`}>{i + 1}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
