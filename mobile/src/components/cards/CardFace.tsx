import { Nfc, Snowflake } from 'lucide-react-native';
import { View } from 'react-native';
import { T } from '@/components/ui/Text';
import type { Card } from '@/types';

export const CARD_COLORS = { white: '#FFFFFF', black: '#121212', orange: '#FC4C01', grey: '#DCDCDA' } as const;

export function CardFace({ card, width, number }: { card: Pick<Card, 'label' | 'holder' | 'last4' | 'status' | 'color'>; width: number; number?: string }) {
  const frozen = card.status === 'frozen';
  const color = card.color ?? 'black';
  const light = !frozen && (color === 'white' || color === 'grey');
  const ink = light ? '#121212' : '#FFFFFF';
  return (
    <View accessibilityLabel={`${card.label} virtual card ending ${card.last4}, ${card.status}`} className="justify-between overflow-hidden rounded-[22px] p-5"
      style={{ width, height: width / 1.6, backgroundColor: frozen ? '#8D939C' : CARD_COLORS[color], borderWidth: color === 'white' ? 1 : 0, borderColor: '#E4E4E2', shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
      <View className="flex-row items-center justify-between">
        <T style={{ fontSize: 22, color: ink }}>Finora</T>
        {frozen ? <Snowflake size={20} color={ink} /> : <Nfc size={20} color={ink} />}
      </View>
      <View className="flex-row items-end justify-between">
        <View>
          <T style={{ fontSize: 12, color: ink }}>{card.holder}</T>
          <T style={{ fontSize: 16, color: ink, marginTop: 4 }}>{number ?? `••••  ${card.last4}`}</T>
        </View>
        <T style={{ fontSize: 12, color: ink }}>{frozen ? 'Frozen' : 'Virtual debit'}</T>
      </View>
    </View>
  );
}
