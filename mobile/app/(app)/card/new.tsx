import { router } from 'expo-router';
import { Zap } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { api } from '@/api/services';
import { CARD_COLORS, CardFace } from '@/components/cards/CardFace';
import { ErrorText, IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Action, Pad, Radio } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAction } from '@/hooks/queries';
import { useSession } from '@/stores/session';
import type { Card } from '@/types';

export default function NewCard() {
  const user = useSession((s) => s.user)!;
  const width = Math.min(useWindowDimensions().width, 500) - 44;
  const [color, setColor] = useState<NonNullable<Card['color']>>('black');
  const [label, setLabel] = useState('Everyday');
  const create = useAction(() => api.createCard(label.trim(), color), () => router.dismissTo('/cards'));
  return (
    <Screen back title="Choose your card" subtitle="Virtual cards are free and ready instantly." footer={
      <><ErrorText error={create.error} /><Action label="Create card" loading={create.isPending} disabled={!label.trim()} onPress={() => create.mutate(undefined)} /></>
    }>
      <View className="items-center"><CardFace card={{ label, color, holder: `${user.firstName} ${user.lastName}`, last4: '••••', status: 'active' }} width={width} /></View>
      <View className="flex-row justify-center gap-4 py-4">
        {(Object.keys(CARD_COLORS) as (keyof typeof CARD_COLORS)[]).map((c) => (
          <Pressable key={c} accessibilityRole="button" accessibilityLabel={`${c} card`} accessibilityState={{ selected: color === c }} onPress={() => setColor(c)} className={`h-10 w-10 items-center justify-center rounded-full ${color === c ? 'border-2 border-ink' : ''}`}>
            <View className="h-7 w-7 rounded-full border border-line" style={{ backgroundColor: CARD_COLORS[c] }} />
          </Pressable>
        ))}
      </View>
      <Pad className="pb-3"><Input value={label} onChangeText={setLabel} maxLength={24} placeholder="Card name" accessibilityLabel="Card name" /></Pad>
      <Panel className="py-1"><Row leading={<IconTile icon={Zap} />} title="Virtual card" subtitle="Ready now · free" trailing={<Radio on />} /></Panel>
    </Screen>
  );
}
