import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, Lock } from 'lucide-react-native';
import { useWindowDimensions, View } from 'react-native';
import { CardFace } from '@/components/cards/CardFace';
import { Panel, Row } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { useCards } from '@/hooks/queries';
import { formatNaira } from '@/utils/money';

export default function CardDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cards = useCards();
  const card = cards.data?.find((c) => c.id === id);
  const width = Math.min(useWindowDimensions().width, 500) - 44;
  const copy = (label: string, value: string) => <IconButton icon={Copy} label={`Copy ${label}`} onPress={() => void Clipboard.setStringAsync(value).then(() => toast(`${label} copied`))} />;
  return (
    <Screen back title="Card details" footer={card && <Button label="Card controls" onPress={() => router.push(`/card/controls?id=${card.id}`)} />}>
      <QueryState query={cards}>
        {() => !card ? <T className="px-6 text-muted">Card not found.</T> : (
          <>
            <View className="items-center pb-4"><CardFace card={card} width={width} /></View>
            <Panel className="py-1">
              <Row title={card.holder} subtitle="Cardholder" trailing={copy('Name', card.holder)} />
              <Row title={`•••• •••• •••• ${card.last4}`} subtitle="Card number (last four only)" trailing={copy('Last four', card.last4)} />
              <Row title={card.expiry} subtitle="Expires" />
              <Row title={card.status === 'active' ? 'Active' : 'Frozen'} subtitle="Status" />
              <Row title={formatNaira(card.perTransactionLimitMinor)} subtitle="Per purchase limit" />
              <Row title={formatNaira(card.monthlyLimitMinor)} subtitle="Monthly limit" />
            </Panel>
            <View className="flex-row items-center justify-center gap-2 px-8 pt-4"><Lock size={13} color="#888" /><T className="text-center text-[12px] text-muted">Simulated card. No real card number or CVV exists.</T></View>
          </>
        )}
      </QueryState>
    </Screen>
  );
}
