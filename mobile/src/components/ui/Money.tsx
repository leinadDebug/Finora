import { Text } from 'react-native';
import { useSettings } from '@/stores/settings';
import { formatNaira, moneyParts } from '@/utils/money';
import { useCountUp } from './Motion';
import { SYSTEM_FONT, T } from './Text';

/** Renders text containing ₦ with the symbol in the system font. */
export function Naira({ children, className, ...rest }: { children: string } & Omit<React.ComponentProps<typeof T>, 'children'>) {
  return (
    <T className={className} {...rest}>
      {children.split(/(₦)/).map((part, i) => (part === '₦' ? <Text key={i} style={{ fontFamily: SYSTEM_FONT, fontWeight: '300' }}>₦</Text> : part))}
    </T>
  );
}

export function Money({ minor, sign, decimals, className, sensitive }: { minor: number; sign?: boolean; decimals?: boolean; className?: string; sensitive?: boolean }) {
  const hidden = useSettings((s) => s.hideBalances) && sensitive;
  return <Naira className={className}>{hidden ? '₦••••••' : formatNaira(minor, { sign, decimals })}</Naira>;
}

/** Large balance with a greyed fraction, as in the reference. */
export function BigMoney({ minor, size = 46, sensitive }: { minor: number; size?: number; sensitive?: boolean }) {
  const hidden = useSettings((s) => s.hideBalances) && sensitive;
  const { whole, fraction } = moneyParts(useCountUp(minor));
  return (
    <T numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: size, lineHeight: size * 1.2, letterSpacing: -1 }} accessibilityLabel={hidden ? 'Balance hidden' : formatNaira(minor)}>
      <Text style={{ fontFamily: SYSTEM_FONT, fontWeight: '300' }}>₦</Text>
      {hidden ? '••••••' : whole}
      {!hidden && <T className="text-faint" style={{ fontSize: size }}>.{fraction}</T>}
    </T>
  );
}
