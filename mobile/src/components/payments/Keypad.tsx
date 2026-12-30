import { Delete } from 'lucide-react-native';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { T } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';
import { haptic } from '@/utils/haptics';

const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', 'del']];

export function Keypad({ onKey }: { onKey: (key: string) => void }) {
  const { colors } = useTheme();
  const compact = useWindowDimensions().height < 740; // iPhone SE and similar
  return (
    <View>
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row">
          {row.map((key) => (
            <Pressable key={key} accessibilityRole="button" accessibilityLabel={key === 'del' ? 'Delete' : key} onPress={() => { haptic.tap(); onKey(key); }} className="flex-1 items-center justify-center rounded-2xl active:bg-panel" style={{ height: compact ? 46 : 60 }}>
              {key === 'del' ? <Delete size={22} color={colors.ink} strokeWidth={1.5} /> : <T className="text-[24px]">{key}</T>}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
