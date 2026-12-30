import { Zap } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Panel, SectionHeader } from '@/components/ui/Blocks';
import { ToggleRow } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useSettings, type Appearance } from '@/stores/settings';

const OPTIONS: [Appearance, string, [string, string]][] = [['light', 'Light', ['#FFFFFF', '#FFFFFF']], ['dark', 'Dark', ['#1C1C1C', '#1C1C1C']], ['system', 'System', ['#FFFFFF', '#1C1C1C']]];

export default function AppearanceSettings() {
  const { appearance, reduceMotion, set } = useSettings();
  return (
    <Screen back title="Appearance">
      <Panel className="flex-row justify-around p-4">
        {OPTIONS.map(([value, label, [left, right]]) => (
          <Pressable key={value} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: appearance === value }} onPress={() => set({ appearance: value })} className="items-center gap-2">
            <View className={`h-28 w-20 flex-row overflow-hidden rounded-2xl border-2 ${appearance === value ? 'border-accent' : 'border-line'}`}>
              {[left, right].map((bg, i) => (
                <View key={i} className="flex-1 gap-2 pt-3" style={{ backgroundColor: bg, paddingHorizontal: 5 }}>
                  {[0, 1, 2].map((n) => <View key={n} style={{ height: n ? 18 : 6, borderRadius: 6, backgroundColor: bg === '#FFFFFF' ? '#E8E8E6' : '#3A3A3A' }} />)}
                </View>
              ))}
            </View>
            <T className="text-[12.5px]">{label}</T>
          </Pressable>
        ))}
      </Panel>
      <SectionHeader title="Motion" />
      <Panel className="py-1"><ToggleRow icon={Zap} title="Reduce motion" subtitle="Fewer animations. Your device setting is respected too." value={reduceMotion} onChange={(v) => set({ reduceMotion: v })} /></Panel>
      <T className="px-[22px] pt-4 text-[12.5px] text-muted">Text size follows your device’s accessibility setting.</T>
    </Screen>
  );
}
