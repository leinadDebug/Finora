import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpRight, CalendarDays, Copy, CreditCard, Download, Ellipsis, Flag, List, ReceiptText, Search, SlidersHorizontal, Users } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RangeCalendar, rangeLabel, rangePresets, type Range } from '@/components/transactions/RangeCalendar';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { EmptyState, IconTile, Panel, Row, SkeletonList } from '@/components/ui/Blocks';
import { Button, Chip, IconButton } from '@/components/ui/Button';
import { Segments } from '@/components/ui/Kit';
import { Money } from '@/components/ui/Money';
import { OfflineBanner } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { CATEGORY } from '@/constants/categories';
import { useAnalytics, useCards, useHistory } from '@/hooks/queries';
import { useTheme } from '@/hooks/useTheme';
import type { Category, Direction, Transaction, TransactionFilters } from '@/types';
import { dayLabel, fullDate } from '@/utils/date';
import { formatNaira } from '@/utils/money';

const AMOUNTS = [['any', 'Any'], ['small', 'Under 5k'], ['mid', '5k – 50k'], ['big', 'Over 50k']] as const;
const BOUNDS = { any: {}, small: { max: 500_000 }, mid: { min: 500_000, max: 5_000_000 }, big: { min: 5_000_000 } };

export default function Activity() {
  const params = useLocalSearchParams<{ category?: Category }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const cards = useCards().data ?? [];
  const analytics = useAnalytics().data;
  const [direction, setDirection] = useState<Direction>();
  const [category, setCategory] = useState<Category | undefined>(params.category);
  const [cardId, setCardId] = useState<string>();
  const [sort, setSort] = useState<NonNullable<TransactionFilters['sort']>>('newest');
  const [amount, setAmount] = useState<keyof typeof BOUNDS>('any');
  const [range, setRange] = useState<Range>({});
  const [sheet, setSheet] = useState<'menu' | 'filter' | 'dates' | null>(null);
  const [held, setHeld] = useState<Transaction | null>(null);
  const history = useHistory({ direction, category, cardId, sort, ...BOUNDS[amount], ...range });
  const items = useMemo(() => history.data?.pages.flatMap((p) => p.items) ?? [], [history.data]);

  const sections = useMemo(() => {
    const groups: { title: string; data: Transaction[] }[] = [];
    for (const tx of items) {
      const title = sort === 'amount' ? 'By amount' : dayLabel(tx.createdAt);
      if (groups.at(-1)?.title !== title) groups.push({ title, data: [] });
      groups.at(-1)!.data.push(tx);
    }
    return groups;
  }, [items, sort]);

  const active = [category, cardId, range.from, amount !== 'any', sort !== 'newest'].filter(Boolean).length;
  const clear = () => { setDirection(undefined); setCategory(undefined); setCardId(undefined); setRange({}); setAmount('any'); setSort('newest'); };
  const statement = () => {
    setSheet(null);
    const lines = items.map((t) => `${fullDate(t.createdAt)}  ${t.title}  ${t.direction === 'in' ? '+' : '-'}${formatNaira(t.amountMinor)}  ${t.reference}`);
    void Share.share({ message: ['Finora statement (simulated)', ...lines].join('\n') }).catch(() => {});
  };
  const goHeld = (path: string) => { setHeld(null); router.push(path as never); };

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: insets.top + 6 }}>
      <OfflineBanner />
      <View className="h-12 flex-row items-center justify-end gap-2 px-[22px]">
        <IconButton icon={Search} label="Search" onPress={() => router.push('/search')} />
        <IconButton icon={SlidersHorizontal} label={`Filter and sort${active ? `, ${active} active` : ''}`} badge={active > 0} onPress={() => setSheet('filter')} />
        <IconButton icon={Ellipsis} label="Activity options" onPress={() => setSheet('menu')} />
      </View>
      <T accessibilityRole="header" className="px-[22px] pb-3 pt-2 text-[30px]">Activity</T>
      <View className="pb-3">
        <Segments options={[['all', 'All'], ['in', 'Money in'], ['out', 'Money out'], ['pending', 'Pending']]} value={direction ?? 'all'}
          onChange={(v) => (v === 'pending' ? router.push('/requests') : setDirection(v === 'all' ? undefined : (v as Direction)))} />
      </View>
      {(category || range.from || cardId) && (
        <View className="flex-row flex-wrap gap-2 px-[22px] pb-2">
          {category && <Chip label={`${CATEGORY[category].label}  ✕`} onPress={() => setCategory(undefined)} />}
          {cardId && <Chip label={`Card ${cards.find((c) => c.id === cardId)?.last4 ?? ''}  ✕`} onPress={() => setCardId(undefined)} />}
          {range.from && <Chip label={`${rangeLabel(range)}  ✕`} onPress={() => setRange({})} />}
        </View>
      )}

      {!history.data ? (history.error ? <EmptyState icon={ReceiptText} title="Couldn’t load activity" body={(history.error as Error).message} action="Try again" onAction={() => void history.refetch()} /> : <SkeletonList rows={6} />) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={analytics && !active && !direction ? (
            <Panel className="flex-row p-4">
              <View className="flex-1"><T className="text-[12px] text-muted">Money in this month</T><Money minor={analytics.incomeMinor} sensitive className="text-[16px] text-positive" /></View>
              <View className="flex-1 border-l border-line pl-4"><T className="text-[12px] text-muted">Money out</T><Money minor={analytics.spentMinor} sensitive className="text-[16px]" /></View>
            </Panel>
          ) : undefined}
          renderSectionHeader={({ section }) => <T className="px-[22px] pb-2 pt-4 text-[13px] text-muted">{section.title}</T>}
          renderItem={({ item, index, section }) => (
            <View className={`bg-panel ${index === 0 ? 'rounded-t-[20px] pt-1' : ''} ${index === section.data.length - 1 ? 'rounded-b-[20px] pb-1' : ''}`} style={{ marginHorizontal: 22 }}>
              <TransactionRow tx={item} timeOnly={sort !== 'amount'} onLongPress={() => setHeld(item)} />
            </View>
          )}
          refreshControl={<RefreshControl refreshing={history.isRefetching && !history.isFetchingNextPage} onRefresh={() => void history.refetch()} tintColor={colors.muted} />}
          onEndReached={() => history.hasNextPage && !history.isFetchingNextPage && void history.fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator style={{ padding: 16 }} /> : undefined}
          ListEmptyComponent={active || direction
            ? <EmptyState icon={ReceiptText} title="No matching transactions" body="Try a different filter." action="Clear filters" onAction={clear} />
            : <EmptyState icon={ReceiptText} title="No payments yet" body="When you send, receive or spend, it’ll show up here." action="Send money" onAction={() => router.push('/recipient?mode=send')} />}
        />
      )}

      <Sheet visible={sheet === 'menu'} title="Activity" onClose={() => setSheet(null)}>
        <View className="-mx-[14px]">
          <Row leading={<IconTile icon={List} />} title="All activity" onPress={() => { clear(); setSheet(null); }} />
          {cards.map((c) => <Row key={c.id} leading={<IconTile icon={CreditCard} />} title={`${c.label} card payments`} subtitle={`•••• ${c.last4}`} onPress={() => { setCardId(c.id); setSheet(null); }} />)}
          <Row leading={<IconTile icon={CalendarDays} />} title="Choose dates" onPress={() => setSheet('dates')} />
          <Row leading={<IconTile icon={Download} />} title="Export statement" subtitle="Share what’s listed, as text" onPress={statement} />
        </View>
      </Sheet>
      <Sheet visible={sheet === 'filter'} title="Filter and sort" onClose={() => setSheet(null)}>
        <T className="mb-2 text-[13px] text-muted">Sort by</T>
        <View className="-mx-[22px]"><Segments options={[['newest', 'Newest'], ['oldest', 'Oldest'], ['amount', 'Amount']]} value={sort} onChange={setSort} /></View>
        <T className="mb-2 mt-4 text-[13px] text-muted">Amount</T>
        <View className="-mx-[22px]"><Segments options={AMOUNTS} value={amount} onChange={setAmount} /></View>
        <T className="mb-2 mt-4 text-[13px] text-muted">Category</T>
        <View className="flex-row flex-wrap gap-2">{(Object.keys(CATEGORY) as Category[]).map((c) => <Chip key={c} label={CATEGORY[c].label} active={category === c} onPress={() => setCategory(category === c ? undefined : c)} />)}</View>
        <T className="mb-2 mt-4 text-[13px] text-muted">Date</T>
        <View className="flex-row flex-wrap gap-2">
          {rangePresets().map((p) => <Chip key={p.label} label={p.label} active={p.range.from === range.from && p.range.to === range.to} onPress={() => setRange(p.range)} />)}
          <Chip label="Custom" onPress={() => setSheet('dates')} />
        </View>
        <View className="gap-1 pt-4">
          <Button label={history.data ? `Show ${history.data.pages[0].total ?? items.length} results` : 'Show results'} onPress={() => setSheet(null)} />
          <Button label="Reset" variant="text" onPress={clear} />
        </View>
      </Sheet>
      <Sheet visible={sheet === 'dates'} title="Choose dates" onClose={() => setSheet(null)}>
        <RangeCalendar range={range} onChange={setRange} />
        <View className="pt-3"><Button label={range.from ? `Apply · ${rangeLabel(range)}` : 'Apply'} onPress={() => setSheet(null)} /></View>
      </Sheet>
      <Sheet visible={!!held} title={held?.title ?? ''} onClose={() => setHeld(null)}>
        {held && (
          <View className="-mx-[14px]">
            {held.direction === 'out' && <Row leading={<IconTile icon={Users} />} title="Split this bill" onPress={() => goHeld(`/split?total=${held.amountMinor / 100}&note=${encodeURIComponent(held.title)}`)} />}
            {held.direction === 'out' && held.beneficiaryId && <Row leading={<IconTile icon={ArrowUpRight} />} title="Pay again" onPress={() => goHeld(`/amount?mode=send&beneficiaryId=${held.beneficiaryId}`)} />}
            <Row leading={<IconTile icon={ReceiptText} />} title="View receipt" onPress={() => goHeld(`/transaction/${held.id}`)} />
            <Row leading={<IconTile icon={Copy} />} title="Copy amount" onPress={() => { void Clipboard.setStringAsync((held.amountMinor / 100).toFixed(2)).then(() => toast('Amount copied')); setHeld(null); }} />
            <Row leading={<IconTile icon={Flag} />} title="Report a problem" onPress={() => goHeld(`/report?id=${held.id}`)} />
          </View>
        )}
      </Sheet>
    </View>
  );
}
