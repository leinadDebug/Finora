import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpRight, CalendarClock, Check, Copy, Flag, Share as ShareIcon, Users } from 'lucide-react-native';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Button, Chip } from '@/components/ui/Button';
import { Table, type TableRow } from '@/components/ui/Kit';
import { Pop } from '@/components/ui/Motion';
import { BigMoney } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { goBack, Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { CATEGORY } from '@/constants/categories';
import { useTransaction } from '@/hooks/queries';
import { fullDate } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function Receipt() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const query = useTransaction(id);
  const [sharing, setSharing] = useState(false);
  const tx = query.data;
  const rows: TableRow[] = tx ? [
    ['Status', 'Completed', 'good'],
    ['Type', tx.direction === 'in' ? 'Money in' : 'Money out'],
    ['Category', CATEGORY[tx.category].label],
    ['Date', fullDate(tx.createdAt)],
    ...(tx.counterparty ? [[tx.direction === 'in' ? 'From account' : 'To account', tx.counterparty] as TableRow] : []),
    ...(tx.cardLast4 ? [['Card', `•••• ${tx.cardLast4}`] as TableRow] : []),
    ...(tx.note ? [['Note', tx.note] as TableRow] : []),
    ['Balance after', formatNaira(tx.balanceAfterMinor)],
    ['Reference', tx.reference],
  ] : [];
  const text = () => ['Finora receipt (simulated)', tx!.title, formatNaira(tx!.amountMinor), ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
  const copy = (label: string, value: string) => void Clipboard.setStringAsync(value).then(() => toast(`${label} copied`));

  return (
    <Screen back title={fresh ? undefined : 'Receipt'} footer={tx && (
      <View className="gap-1">
        <Button label="Share receipt" icon={ShareIcon} variant="secondary" onPress={() => setSharing(true)} />
        <Button label="Done" variant="text" onPress={goBack} />
      </View>
    )}>
      <QueryState query={query} rows={5}>
        {(t) => (
          <>
            <View className="items-center px-[22px] pb-6 pt-2">
              {fresh ? <Pop><View className="h-20 w-20 items-center justify-center rounded-full bg-ink"><Check size={34} color="#1FAF5B" /></View></Pop>
                : t.beneficiaryId ? <Avatar seed={t.avatar} name={t.title} size={68} /> : <IconTile icon={CATEGORY[t.category].icon} round />}
              {fresh && <T className="mt-4 text-[24px]">{t.kind === 'deposit' ? 'Money added' : 'Money sent'}</T>}
              <T className="mt-2 text-[14px] text-muted">{t.title}</T>
              <BigMoney minor={t.amountMinor} size={38} />
            </View>
            <Table rows={rows} />
            <View className="flex-row justify-center pt-3"><Chip icon={Copy} label="Copy reference" onPress={() => copy('Reference', t.reference)} /></View>
            {t.direction === 'out' && (
              <>
                <View className="h-4" />
                <Panel className="py-1">
                  <Row leading={<IconTile icon={Users} />} title="Split this bill" subtitle="Request from friends" chevron onPress={() => router.push(`/split?total=${t.amountMinor / 100}&note=${encodeURIComponent(t.title)}`)} />
                  {t.beneficiaryId && <Row leading={<IconTile icon={ArrowUpRight} />} title="Pay again" chevron onPress={() => router.push(`/amount?mode=send&beneficiaryId=${t.beneficiaryId}`)} />}
                  {t.kind === 'card' && <Row leading={<IconTile icon={CalendarClock} />} title="Pay over time" subtitle="Split this purchase" chevron onPress={() => router.push(`/pay-later?id=${t.id}`)} />}
                  <Row leading={<IconTile icon={Flag} />} title="Report a problem" chevron onPress={() => router.push(`/report?id=${t.id}`)} />
                </Panel>
              </>
            )}
          </>
        )}
      </QueryState>
      <Sheet visible={sharing} title="Share receipt" onClose={() => setSharing(false)}>
        {tx && (
          <View className="gap-2">
            <View className="-mx-[22px]"><Table rows={[[tx.direction === 'in' ? 'From' : 'Paid to', tx.title], ['Amount', formatNaira(tx.amountMinor)], ['Date', fullDate(tx.createdAt)], ['Reference', tx.reference]]} /></View>
            <Button label="Share" onPress={() => void Share.share({ message: text() }).catch(() => {})} />
            <Button label="Copy as text" variant="secondary" onPress={() => { copy('Receipt', text()); setSharing(false); }} />
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
