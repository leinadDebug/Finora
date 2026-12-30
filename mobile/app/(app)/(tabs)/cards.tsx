import { router } from 'expo-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreditCard, Ellipsis, Eye, Nfc, Plus, SlidersHorizontal, Snowflake } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { z } from 'zod';
import { api } from '@/api/services';
import { CardFace } from '@/components/cards/CardFace';
import { Ring } from '@/components/charts/Ring';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { EmptyState, ErrorText, Panel, SectionHeader } from '@/components/ui/Blocks';
import { Button, Chip, IconButton } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Field } from '@/components/ui/Field';
import { Naira } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { GUTTER } from '@/constants/theme';
import { useAction, useCards, useRecent } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import { usePending } from '@/stores/pending';
import type { Card } from '@/types';
import { shortDate } from '@/utils/date';
import { formatNaira, toMinor } from '@/utils/money';

type Panelled = 'menu' | 'purchase' | 'cancel' | null;

const money = z.string().refine((v) => toMinor(v) > 0 && toMinor(v) <= 1_000_000_000, 'Enter ₦0.01 to ₦10,000,000.');
const buySchema = z.object({ merchant: z.string().trim().min(1, 'Enter a merchant.').max(40), amount: money });

export default function Cards() {
  const cards = useCards();
  const offline = useOffline();
  const screen = useWindowDimensions().width;
  const width = Math.min(screen, 500) - GUTTER * 2;
  const [index, setIndex] = useState(0);
  const [panel, setPanel] = useState<Panelled>(null);
  const card = cards.data?.[Math.min(index, (cards.data?.length ?? 1) - 1)];
  const history = useRecent(20, card?.id ?? 'none');
  const close = () => setPanel(null);

  const update = useAction((body: Parameters<typeof api.updateCard>[1]) => api.updateCard(card!.id, body), close);
  const buy = useAction(async (v: { merchant: string; amount: string }) => {
    const body = { merchant: v.merchant.trim(), category: 'shopping' as const, amountMinor: toMinor(v.amount) };
    const print = JSON.stringify(['purchase', card!.id, body]);
    try {
      await api.purchase(card!.id, body, usePending.getState().keyFor(print));
      usePending.getState().settle(print);
    } catch (error) {
      if (!(error as { uncertain?: boolean }).uncertain) usePending.getState().settle(print);
      throw error;
    }
  }, close);

  const purchase = useForm({ resolver: zodResolver(buySchema), defaultValues: { merchant: 'Test store', amount: '2500' } });

  useEffect(() => { update.reset(); buy.reset(); }, [panel]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = new Date();
  return (
    <Screen tab title="Cards" right={card && <IconButton icon={Ellipsis} label="Card options" onPress={() => setPanel('menu')} />}>
      <QueryState query={cards}>
        {(list) => !card ? <EmptyState icon={CreditCard} title="No cards yet" body="Create a simulated virtual card." action="New card" onAction={() => router.push('/card/new')} /> : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width + 12} decelerationRate="fast" scrollEventThrottle={32}
              onScroll={(e) => setIndex(Math.max(0, Math.min(list.length - 1, Math.round(e.nativeEvent.contentOffset.x / (width + 12)))))}
              contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12, paddingBottom: 14 }}>
              {list.map((c) => <CardFace key={c.id} card={c} width={width} />)}
            </ScrollView>
            <View className="mb-4 flex-row justify-center gap-1.5">
              {list.length > 1 && list.map((c) => <View key={c.id} className={`h-1.5 w-1.5 rounded-full ${c.id === card.id ? 'bg-accent' : 'bg-chip'}`} />)}
            </View>
            <QuickActions actions={[
              { label: card.status === 'frozen' ? 'Unfreeze' : 'Freeze', icon: Snowflake, disabled: offline || update.isPending, onPress: () => update.mutate({ status: card.status === 'frozen' ? 'active' : 'frozen' }) },
              { label: 'Details', icon: Eye, onPress: () => router.push(`/card/${card.id}`) },
              { label: 'Controls', icon: SlidersHorizontal, onPress: () => router.push(`/card/controls?id=${card.id}`) },
              { label: 'New card', icon: Plus, disabled: offline, onPress: () => router.push('/card/new') },
            ]} />
            {!panel && <ErrorText error={update.error} />}
            <SectionHeader title="This month" action={`Resets ${shortDate(new Date(now.getFullYear(), now.getMonth() + 1, 1))}`} />
            <Panel className="flex-row items-center gap-3 p-4">
              <Ring value={Math.round((card.spentThisMonthMinor / card.monthlyLimitMinor) * 100)} />
              <T className="flex-1 text-[13px] text-muted">Spent</T>
              <Naira className="text-[13.5px]">{`${formatNaira(card.spentThisMonthMinor, { decimals: false })} of ${formatNaira(card.monthlyLimitMinor, { decimals: false })}`}</Naira>
            </Panel>
            <SectionHeader title="Card transactions" />
            <QueryState query={history}>
              {(page) => page.items.length ? <Panel className="py-1">{page.items.map((tx) => <TransactionRow key={tx.id} tx={tx} />)}</Panel>
                : <EmptyState icon={CreditCard} title="No card purchases yet" body="Run a test purchase from the ••• menu." />}
            </QueryState>
          </>
        )}
      </QueryState>

      <Sheet visible={panel === 'menu'} title={card ? `${card.label} •••• ${card.last4}` : 'Card'} onClose={close}>
        <View className="gap-2">
          <Button label="Tap to pay" variant="secondary" onPress={() => { close(); router.push(`/tap?id=${card!.id}`); }} />
          <Button label="Make a test purchase" variant="secondary" disabled={offline} onPress={() => setPanel('purchase')} />
          <Button label="Cancel card" variant="danger" disabled={offline} onPress={() => setPanel('cancel')} />
        </View>
      </Sheet>
      <Sheet visible={panel === 'purchase'} title="Test purchase" onClose={close}>
        <View className="mb-3 flex-row gap-2">{['1500', '2500', '10000'].map((v) => <Chip key={v} label={`NGN ${v}`} onPress={() => purchase.setValue('amount', v)} />)}</View>
        <Field control={purchase.control} name="merchant" label="Merchant" />
        <Field control={purchase.control} name="amount" label="Amount (₦)" keyboardType="decimal-pad" />
        <ErrorText error={buy.error} />
        <Button label="Simulate purchase" loading={buy.isPending} disabled={offline} onPress={purchase.handleSubmit((v) => buy.mutate(v))} />
      </Sheet>
      <Confirm visible={panel === 'cancel'} title="Cancel card?" body="This card stops working for good. Its history stays in Activity." action="Cancel this card"
        loading={update.isPending} error={update.error} onClose={close} onConfirm={() => update.mutate({ status: 'cancelled' })} />
    </Screen>
  );
}
