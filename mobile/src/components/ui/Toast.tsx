import { Check, X } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { Appear } from './Motion';
import { T } from './Text';

const useToasts = create<{ items: { id: number; text: string; bad?: boolean }[] }>(() => ({ items: [] }));
let next = 0;
export function toast(text: string, bad = false) {
  const id = ++next;
  useToasts.setState((s) => ({ items: [...s.items.slice(-2), { id, text, bad }] }));
  setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) })), 2600);
}

export function ToastHost() {
  const items = useToasts((s) => s.items);
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 90, alignItems: 'center', gap: 6 }}>
      {items.map((t) => (
        <Appear key={t.id}>
          <View accessibilityRole="alert" className="flex-row items-center gap-2 rounded-full bg-ink px-4 py-2.5">
            <View className={`h-5 w-5 items-center justify-center rounded-full ${t.bad ? 'bg-negative' : 'bg-positive'}`}>{t.bad ? <X size={12} color="#fff" /> : <Check size={12} color="#fff" />}</View>
            <T className="text-[13px] text-inverse">{t.text}</T>
          </View>
        </Appear>
      ))}
    </View>
  );
}
