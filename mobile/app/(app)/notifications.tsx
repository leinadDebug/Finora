import { router } from 'expo-router';
import { Bell, CheckCheck, CreditCard, HandCoins, Send, Settings2, ShieldAlert } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api/services';
import { EmptyState, IconTile, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { Hero, Table } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useAction, useNotifications } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import type { AppNotification } from '@/types';
import { dayLabel, when } from '@/utils/date';

const ICON = { transfer: Send, request: HandCoins, card: CreditCard } as Record<string, typeof Bell>;

export default function Notifications() {
  const query = useNotifications();
  const hub = useHub();
  const readOne = useAction(api.readNotification);
  const readAll = useAction(api.readAllNotifications);
  const [fraud, setFraud] = useState(false);
  const resolve = useOp('fraud.resolve', () => setFraud(false));
  const open = (n: AppNotification) => {
    if (!n.read) readOne.mutate(n.id);
    if (n.transactionId) router.push(`/transaction/${n.transactionId}`);
    else if (n.type === 'request') router.push('/requests');
    else if (n.type === 'card') router.push('/cards');
  };
  const row = (n: AppNotification) => <Row key={n.id} leading={<IconTile icon={ICON[n.type] ?? Bell} />} title={n.title} subtitle={`${n.body} · ${when(n.createdAt)}`}
    trailing={n.read ? undefined : <View accessibilityLabel="Unread" className="h-2 w-2 rounded-full bg-accent" />} onPress={() => open(n)} />;

  return (
    <Screen back title="Notifications" right={
      <View className="flex-row gap-2">
        <IconButton icon={CheckCheck} label="Mark all as read" onPress={() => readAll.mutate()} />
        <IconButton icon={Settings2} label="Notification settings" onPress={() => router.push('/settings/notifications')} />
      </View>
    }>
      {hub.data?.fraudAlert === 'open' && <Panel className="py-1"><Row leading={<IconTile icon={ShieldAlert} />} title="Was this you?" subtitle="Demo security alert: review a flagged payment" chevron onPress={() => setFraud(true)} /></Panel>}
      <QueryState query={query}>
        {(list) => {
          const today = list.filter((n) => dayLabel(n.createdAt) === 'Today');
          const earlier = list.filter((n) => dayLabel(n.createdAt) !== 'Today');
          if (!list.length) return <EmptyState icon={Bell} title="You’re all caught up" />;
          return (
            <>
              {today.length > 0 && <><SectionHeader title="Today" /><Panel className="py-1">{today.map(row)}</Panel></>}
              {earlier.length > 0 && <><SectionHeader title="Earlier" /><Panel className="py-1">{earlier.map(row)}</Panel></>}
            </>
          );
        }}
      </QueryState>
      <Sheet visible={fraud} title="" onClose={() => setFraud(false)}>
        <View className="-mx-[22px]">
          <Hero icon={ShieldAlert} title="Was this you?" body="A sample alert to show the flow. No money moved." />
          <Table rows={[['Merchant', 'ELEC-STORE 8812'], ['Where', 'Online'], ['Card', 'Your Finora card']]} />
          <View className="gap-2 px-[22px] pt-4">
            <Button label="Yes, it was me" loading={resolve.isPending} onPress={() => resolve.mutate({ itWasMe: true })} />
            <Button label="No, freeze my cards" variant="secondary" disabled={resolve.isPending} onPress={() => resolve.mutate({ itWasMe: false })} />
          </View>
        </View>
      </Sheet>
    </Screen>
  );
}
