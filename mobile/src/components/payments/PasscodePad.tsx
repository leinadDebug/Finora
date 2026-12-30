import { useState } from 'react';
import { View } from 'react-native';
import { T } from '@/components/ui/Text';
import { Keypad } from './Keypad';

/** Six-digit entry. Calls `onDone` with the digits and clears itself. */
export function PasscodePad({ onDone, error }: { onDone: (code: string) => void; error?: string }) {
  const [code, setCode] = useState('');
  const press = (key: string) => {
    if (key === '.') return;
    const next = key === 'del' ? code.slice(0, -1) : (code + key).slice(0, 6);
    setCode(next.length === 6 ? '' : next);
    if (next.length === 6) onDone(next);
  };
  return (
    <View>
      <View accessibilityLabel={`${code.length} of 6 digits entered`} className="flex-row justify-center gap-3 py-4">
        {Array.from({ length: 6 }, (_, i) => <View key={i} className={`h-2.5 w-2.5 rounded-full ${i < code.length ? 'bg-ink' : 'bg-chip'}`} />)}
      </View>
      {error ? <T accessibilityRole="alert" className="text-center text-[13px] text-negative">{error}</T> : null}
      <Keypad onKey={press} />
    </View>
  );
}
