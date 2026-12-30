import { router } from 'expo-router';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Row } from '@/components/ui/Blocks';
import { Money } from '@/components/ui/Money';
import { CATEGORY } from '@/constants/categories';
import type { Transaction } from '@/types';
import { time, when } from '@/utils/date';

export function TransactionRow({ tx, timeOnly, onLongPress }: { tx: Transaction; timeOnly?: boolean; onLongPress?: () => void }) {
  const label = tx.beneficiaryId ? (tx.direction === 'in' ? 'Received' : 'Sent') : CATEGORY[tx.category].label;
  return (
    <Row
      onLongPress={onLongPress}
      onPress={() => router.push(`/transaction/${tx.id}`)}
      leading={tx.beneficiaryId ? <Avatar seed={tx.avatar} name={tx.title} size={40} /> : <IconTile icon={CATEGORY[tx.category].icon} />}
      title={tx.title}
      subtitle={`${label} · ${timeOnly ? time(new Date(tx.createdAt)) : when(tx.createdAt)}`}
      trailing={<Money minor={tx.direction === 'in' ? tx.amountMinor : -tx.amountMinor} sign className={`text-[14.5px] ${tx.direction === 'in' ? 'text-positive' : 'text-ink'}`} />}
    />
  );
}
