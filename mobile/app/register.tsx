import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { api } from '@/api/services';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { clearCache } from '@/hooks/queryClient';
import { useAction } from '@/hooks/queries';
import { useSession } from '@/stores/session';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Required.').max(40),
  lastName: z.string().trim().min(1, 'Required.').max(40),
  email: z.email('Enter a valid email.'),
  password: z.string().min(8, 'Use at least 8 characters.').max(100),
});

export default function Register() {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { firstName: '', lastName: '', email: '', password: '' } });
  const register = useAction(async (values: z.infer<typeof schema>) => {
    const session = await api.register(values);
    await clearCache();
    await useSession.getState().signIn(session.token, session.user);
  });
  return (
    <Screen back title="Create account" subtitle="You start with ₦250,000 in test funds.">
      <View className="px-[22px]">
        <Field control={form.control} name="firstName" label="First name" />
        <Field control={form.control} name="lastName" label="Last name" />
        <Field control={form.control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" />
        <Field control={form.control} name="password" label="Password" secureTextEntry autoCapitalize="none" />
        <ErrorText error={register.error} />
        <Button label="Create account" loading={register.isPending} onPress={form.handleSubmit((v) => register.mutate(v))} />
      </View>
    </Screen>
  );
}
