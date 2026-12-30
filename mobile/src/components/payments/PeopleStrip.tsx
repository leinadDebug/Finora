import { Pressable, ScrollView } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { T } from '@/components/ui/Text';
import { GUTTER } from '@/constants/theme';
import type { Beneficiary } from '@/types';
import { haptic } from '@/utils/haptics';

/** Most recently paid first, then favourites. */
export const recentPeople = (list: Beneficiary[]) =>
  [...list].sort((a, b) => (b.lastPaidAt ?? '').localeCompare(a.lastPaidAt ?? '') || Number(b.favorite) - Number(a.favorite)).slice(0, 8);

export function PeopleStrip({ people, onSelect }: { people: Beneficiary[]; onSelect: (b: Beneficiary) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 16 }}>
      {people.map((b) => (
        <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.name} onPress={() => { haptic.tap(); onSelect(b); }} className="w-[54px] items-center active:opacity-60">
          <Avatar seed={b.avatar} name={b.name} size={52} />
          <T className="mt-2 text-[12.5px]" numberOfLines={1}>{b.name.split(' ')[0]}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}
