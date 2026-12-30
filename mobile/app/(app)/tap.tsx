import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Animated, Platform, useWindowDimensions, View } from 'react-native';
import { api } from '@/api/services';
import { CardFace } from '@/components/cards/CardFace';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Action, Hero } from '@/components/ui/Kit';
import { useStill } from '@/components/ui/Motion';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAction, useCards } from '@/hooks/queries';
import { useHub } from '@/hooks/useHub';
import { usePending } from '@/stores/pending';
import { formatNaira } from '@/utils/money';

function Ripple({ delay, size }: { delay: number; size: number }) {
  const still = useStill();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(value, { toValue: 1, duration: 1800, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(value, { toValue: 0, duration: 0, useNativeDriver: Platform.OS !== 'web' })]));
    loop.start();
    return () => loop.stop();
  }, [value, delay, still]);
  return <Animated.View style={{ position: 'absolute', width: size, height: size, opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.2] }) }] }}><View className="flex-1 rounded-full border border-faint" /></Animated.View>;
}

/** Simulated contactless payment: no NFC radio is used. */
export default function TapToPay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = useCards().data?.find((c) => c.id === id);
  const off = useHub().data?.flags.contactless === false;
  const width = Math.min(useWindowDimensions().width, 500) * 0.5;
  const pay = useAction(async () => {
    const body = { merchant: 'Lagoon Coffee', category: 'food' as const, amountMinor: 250_000 };
    const print = JSON.stringify(['tap', id, body]);
    try {
      const tx = await api.purchase(id, body, usePending.getState().keyFor(print));
      usePending.getState().settle(print);
      return tx;
    } catch (error) {
      if (!(error as { uncertain?: boolean }).uncertain) usePending.getState().settle(print);
      throw error;
    }
  });
  if (pay.isSuccess) return (
    <Screen footer={<Button label="Done" onPress={() => router.back()} />}>
      <View className="pt-24"><Hero icon={Check} tone="good" title="Paid" body={`${formatNaira(pay.data.amountMinor)} at Lagoon Coffee (simulated)`} /></View>
    </Screen>
  );
  const blocked = off ? 'Contactless is turned off for your cards.' : card?.status === 'frozen' ? 'This card is frozen.' : null;
  return (
    <Screen back scroll={false} footer={<><ErrorText error={pay.error} /><Action label="Simulate reader · NGN 2,500" loading={pay.isPending} disabled={!card || !!blocked} onPress={() => pay.mutate(undefined)} /></>}>
      <View className="flex-1 items-center justify-center">
        <View className="h-[280px] items-center justify-center self-stretch">
          <Ripple delay={0} size={270} /><Ripple delay={600} size={270} /><Ripple delay={1200} size={270} />
          {card && <CardFace card={card} width={width} />}
        </View>
        <T className="mt-6 text-[22px]">Hold near the reader</T>
        <T className="mt-1 px-10 text-center text-[13px] text-muted">{blocked ?? 'This is a simulation. No NFC payment is made.'}</T>
      </View>
    </Screen>
  );
}
