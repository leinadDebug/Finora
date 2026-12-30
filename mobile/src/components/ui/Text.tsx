import { Platform, Text, type TextProps } from 'react-native';
import { FONT } from '@/constants/theme';

/** App text: theme typeface and ink colour by default. */
export function T({ className = '', style, ...props }: TextProps & { className?: string }) {
  return <Text maxFontSizeMultiplier={1.3} {...props} className={`${/(^|\s)text-(ink|muted|faint|positive|negative|accent|inverse|white)/.test(className) ? '' : 'text-ink '}${className}`} style={[{ fontFamily: FONT }, style]} />;
}
/** Faculty Glyphic has no ₦ glyph, so the symbol uses the system font. */
export const SYSTEM_FONT = Platform.select({ web: 'system-ui, sans-serif', ios: 'System', default: 'sans-serif' });
