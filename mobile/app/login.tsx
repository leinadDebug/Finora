import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { api } from '@/api/services';
import { ErrorText, Panel } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { clearCache } from '@/hooks/queryClient';
import { useAction } from '@/hooks/queries';
import { useSession } from '@/stores/session';

const schema = z.object({ email: z.email('Enter a valid email.'), password: z.string().min(1, 'Enter your password.') });
const DEMO = { email: 'demo@finora.app', password: 'FinoraDemo2026!' };

export default function Login() {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const login = useAction(async (values: typeof DEMO) => {
    const session = await api.login(values);
    await clearCache();
    await useSession.getState().signIn(session.token, session.user);
  });

  return (
    <Screen title="Finora" subtitle="Money that stays calm.">
      <View className="px-[22px]">
        <Field control={form.control} name="email" label="Email" keyboardType="email-address" autoCapitalize="none" textContentType="username" />
        <Field control={form.control} name="password" label="Password" secureTextEntry autoCapitalize="none" textContentType="password" onSubmitEditing={() => void form.handleSubmit((v) => login.mutate(v))()} />
        <ErrorText error={login.error} />
        <Button label="Sign in" loading={login.isPending} onPress={form.handleSubmit((v) => login.mutate(v))} />
        <Button label="Create an account" variant="text" onPress={() => router.push('/register')} />
      </View>
      <Panel className="mt-6 p-4">
        <T className="text-[15px]">Just looking around?</T>
        <T className="mb-3 mt-1 text-[12.5px] leading-5 text-muted">Open the demo account: {DEMO.email}. Every naira in it is simulated.</T>
        <Button label="Use demo account" variant="secondary" disabled={login.isPending} onPress={() => login.mutate(DEMO)} />
      </Panel>
    </Screen>
  );
}
