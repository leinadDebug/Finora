import type { LucideIcon } from 'lucide-react-native';
import { TextInput, View, type TextInputProps } from 'react-native';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { FONT } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { T } from './Text';

export function Input({ icon: Icon, ...props }: TextInputProps & { icon?: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <View className="h-[50px] flex-row items-center gap-2.5 rounded-2xl bg-panel px-4">
      {Icon && <Icon size={17} color={colors.muted} strokeWidth={1.6} />}
      <TextInput placeholderTextColor={colors.faint} autoCorrect={false} {...props} style={{ flex: 1, height: '100%', fontSize: 15, fontFamily: FONT, color: colors.ink, minWidth: 0, paddingVertical: 0 }} />
    </View>
  );
}

export function Field<V extends FieldValues>({ control, name, label, ...props }: { control: Control<V>; name: FieldPath<V>; label: string } & TextInputProps) {
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <View className="mb-3">
        <T className="mb-1.5 text-[13px] text-muted">{label}</T>
        <Input accessibilityLabel={label} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} {...props} />
        {fieldState.error && <T className="mt-1 text-[12px] text-negative">{fieldState.error.message}</T>}
      </View>
    )} />
  );
}
