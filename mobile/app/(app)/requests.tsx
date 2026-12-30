import { router, useLocalSearchParams } from 'expo-router';
import { HandCoins, Plus } from 'lucide-react-native';
import { View } from 'react-native';
import { api } from '@/api/services';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, ErrorText, Panel, Row } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAction, useRequests } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import { when } from '@/utils/date';

const STATUS = { pending: 'Pending', paid: 'Paid', cancelled: 'Cancelled' };

export default function Requests() {
  const { fresh } = useLocalSearchParams<{ fresh?: string }>();
  const query = useRequests();
  const offline = useOffline();
  const resolve = useAction(({ id, action }: { id: string; action: 'simulate-payment' | 'cancel' }) => api.resolveRequest(id, action));
  const start = () => router.push('/recipient?mode=request');
  return (
    <Screen back title="Requests" subtitle={fresh ? 'Request sent. It’s waiting to be paid.' : 'Money you’ve asked for.'} right={<IconButton icon={Plus} label="New request" onPress={start} />}>
      <ErrorText error={resolve.error} />
      <QueryState query={query}>
        {(list) => list.length ? (
          <View className="gap-3">
            {list.map((r) => (
              <Panel key={r.id} className="py-1">
                <Row leading={<Avatar seed={r.avatar} name={r.name} size={40} />} title={r.name} subtitle={`${r.note || 'No note'} · ${when(r.createdAt)}`}
                  trailing={<View className="items-end"><Money minor={r.amountMinor} className="text-[14px]" /><T className={`text-[12px] ${r.status === 'paid' ? 'text-positive' : 'text-muted'}`}>{STATUS[r.status]}</T></View>} />
                {r.status === 'pending' && (
                  <View className="flex-row gap-2 px-3 pb-2">
                    <View className="flex-1"><Button label="Simulate payment" variant="secondary" disabled={offline || resolve.isPending} onPress={() => resolve.mutate({ id: r.id, action: 'simulate-payment' })} /></View>
                    <Button label="Cancel" variant="text" disabled={offline || resolve.isPending} onPress={() => resolve.mutate({ id: r.id, action: 'cancel' })} />
                  </View>
                )}
              </Panel>
            ))}
          </View>
        ) : <EmptyState icon={HandCoins} title="No requests yet" action="Request money" onAction={start} />}
      </QueryState>
    </Screen>
  );
}
