import { Check, ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { FONT, GUTTER } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useOffline } from '@/stores/network';
import { haptic } from '@/utils/haptics';
import { formatNaira } from '@/utils/money';
import { IconTile, Panel, Row } from './Blocks';
import { Button, Chip } from './Button';
import { Pop, Press } from './Motion';
import { Naira } from './Money';
import { SYSTEM_FONT, T } from './Text';

export const Pad = ({ children, className = '' }: { children: ReactNode; className?: string }) => <View className={className} style={{ paddingHorizontal: GUTTER }}>{children}</View>;

export type TableRow = [string, string, ('good' | 'bad')?];
export function Table({ rows }: { rows: TableRow[] }) {
  return (
    <Panel className="px-4 py-1">
      {rows.map(([k, v, tone], i) => (
        <View key={k} className={`flex-row justify-between gap-4 py-3 ${i < rows.length - 1 ? 'border-b border-line' : ''}`}>
          <T className="text-[13px] text-muted">{k}</T>
          <Naira className={`flex-1 text-right text-[13.5px] ${tone === 'good' ? 'text-positive' : tone === 'bad' ? 'text-negative' : 'text-ink'}`}>{v}</Naira>
        </View>
      ))}
    </Panel>
  );
}

export function ToggleRow({ icon, title, subtitle, value, onChange, disabled }: { icon?: LucideIcon; title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return <Row leading={icon && <IconTile icon={icon} />} title={title} subtitle={subtitle}
    trailing={<Switch accessibilityLabel={title} disabled={disabled} value={value} onValueChange={(v) => { haptic.tap(); onChange(v); }} trackColor={{ true: colors.accent, false: colors.chip }} thumbColor="#fff" {...({ activeThumbColor: '#fff' } as object)} />} />;
}

export function Radio({ on }: { on: boolean }) {
  return <View className={`h-5 w-5 items-center justify-center rounded-full ${on ? 'bg-accent' : 'border border-faint'}`}>{on && <Check size={12} color="#fff" strokeWidth={3} />}</View>;
}

export function Choices<V extends string>({ options, value, onChange }: { options: { id: V; title: string; subtitle?: string; leading?: ReactNode }[]; value: V | null; onChange: (v: V) => void }) {
  return (
    <Panel className="py-1">
      {options.map((o) => <Row key={o.id} leading={o.leading} title={o.title} subtitle={o.subtitle} trailing={<Radio on={value === o.id} />} onPress={() => onChange(o.id)} />)}
    </Panel>
  );
}

export function Segments<V extends string | number>({ options, value, onChange, center }: { options: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void; center?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER, flexGrow: 1, justifyContent: center ? 'center' : 'flex-start' }}>
      {options.map(([id, label]) => <Chip key={String(id)} label={label} active={value === id} onPress={() => onChange(id)} />)}
    </ScrollView>
  );
}

/** Editable naira amount. `value` is the raw text; parse it with toMinor. */
export function AmountCard({ label, value, onChange, hint, symbol = '₦' }: { label: string; value: string; onChange: (v: string) => void; hint?: string; symbol?: string }) {
  const { colors } = useTheme();
  return (
    <Panel className="p-4">
      <T className="text-[12.5px] text-muted">{label}</T>
      <View className="flex-row items-center">
        <T style={{ fontSize: 34, fontFamily: symbol === '₦' ? SYSTEM_FONT : FONT, fontWeight: '300' }}>{symbol}</T>
        <TextInput accessibilityLabel={label} value={value} onChangeText={(v) => /^\d{0,9}(\.\d{0,2})?$/.test(v) && onChange(v)} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.faint}
          style={{ flex: 1, minWidth: 0, fontSize: 36, fontFamily: FONT, color: colors.ink, padding: 0 }} />
      </View>
      {hint ? <Naira className="text-[12px] text-muted">{hint}</Naira> : null}
    </Panel>
  );
}

export function QuickAmounts({ values, onPick, current }: { values: number[]; onPick: (v: string) => void; current: string }) {
  return <Segments options={values.map((v) => [String(v), formatNaira(v * 100, { decimals: false }).replace('₦', 'NGN ')] as const)} value={current} onChange={onPick} />;
}

export function Hero({ icon: Icon, title, body, children, tone }: { icon?: LucideIcon; title: string; body?: string; children?: ReactNode; tone?: 'good' }) {
  const { colors } = useTheme();
  return (
    <View className="items-center px-8 pb-6 pt-4">
      {children ?? (Icon && (
        <Pop>
          <View className="h-[92px] w-[92px] items-center justify-center rounded-full bg-chip">
            <View className={`h-[68px] w-[68px] items-center justify-center rounded-full ${tone === 'good' ? 'bg-ink' : 'bg-canvas'}`}><Icon size={26} color={tone === 'good' ? '#22C55E' : colors.ink} strokeWidth={1.5} /></View>
          </View>
        </Pop>
      ))}
      <T className="mt-5 text-center text-[23px]">{title}</T>
      {body ? <Naira className="mt-1.5 text-center text-[13.5px] leading-5 text-muted">{body}</Naira> : null}
    </View>
  );
}

export function Notes({ items }: { items: [LucideIcon, string][] }) {
  return <Pad className="gap-3 py-3">{items.map(([Icon, label]) => <View key={label} className="flex-row items-center gap-3"><IconTile icon={Icon} /><T className="flex-1 text-[13px] leading-5 text-muted">{label}</T></View>)}</Pad>;
}

export function Bar({ value, over }: { value: number; over?: boolean }) {
  return <View className="h-2 overflow-hidden rounded-full bg-chip"><View className={`h-2 rounded-full ${over ? 'bg-negative' : 'bg-accent'}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></View>;
}

export function Badge({ label, tone = 'plain' }: { label: string; tone?: 'good' | 'bad' | 'warn' | 'plain' }) {
  const colour = { good: 'text-positive', bad: 'text-negative', warn: 'text-accent', plain: 'text-muted' }[tone];
  return <View className="rounded-full bg-chip px-2.5 py-1"><T className={`text-[11.5px] ${colour}`}>{label}</T></View>;
}

export function Tiles({ items, columns = 3 }: { items: { label: string; icon: LucideIcon; onPress: () => void; dot?: boolean }[]; columns?: 2 | 3 | 4 }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap" style={{ paddingHorizontal: GUTTER - 4 }}>
      {items.map(({ label, icon: Icon, onPress, dot }) => (
        <Press key={label} outer={{ width: `${100 / columns}%`, padding: 4 }} accessibilityRole="button" accessibilityLabel={label} onPress={() => { haptic.tap(); onPress(); }} className="h-[86px] items-center justify-center rounded-[20px] bg-panel">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-chip"><Icon size={18} color={colors.ink} strokeWidth={1.5} />{dot && <View className="absolute right-0 top-0 h-2 w-2 rounded-full bg-accent" />}</View>
          <T className="mt-2 px-1 text-center text-[12px]" numberOfLines={1}>{label}</T>
        </Press>
      ))}
    </View>
  );
}

/** Inline drop-down list. */
export function Dropdown<V extends string>({ label, options, value, onChange }: { label: string; options: { id: V; title: string; subtitle?: string }[]; value: V; onChange: (v: V) => void }) {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  const current = options.find((o) => o.id === value);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <Pad>
      <T className="mb-1.5 text-[12.5px] text-muted">{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} className="h-[50px] flex-row items-center justify-between rounded-2xl bg-panel px-4">
        <T className="text-[14.5px]" numberOfLines={1}>{current?.title ?? 'Choose'}</T>
        <Icon size={17} color={colors.muted} />
      </Pressable>
      {open && (
        <View className="mt-1.5 rounded-2xl border border-line bg-panel py-1">
          {options.map((o) => <Row key={o.id} title={o.title} subtitle={o.subtitle} trailing={o.id === value ? <Check size={16} color={colors.accent} /> : undefined} onPress={() => { onChange(o.id); setOpen(false); }} />)}
        </View>
      )}
    </Pad>
  );
}

/** Primary footer action, disabled while offline. */
export function Action({ label, onPress, loading, disabled, online = true }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean; online?: boolean }) {
  const offline = useOffline();
  return <Button label={label.replace('₦', 'NGN ')} onPress={onPress} loading={loading} disabled={disabled || (online && offline)} />;
}
