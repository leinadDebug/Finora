import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { Avatar } from '@/components/ui/Avatar';
import { api } from '@/api/services';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAction } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import { useSession } from '@/stores/session';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Required.').max(40),
  lastName: z.string().trim().min(1, 'Required.').max(40),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/, '3–20 letters, numbers, dots or underscores.'),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,18}$/, 'Enter a valid phone number.'),
});

export default function Personal() {
  const user = useSession((s) => s.user)!;
  const offline = useOffline();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { firstName: user.firstName, lastName: user.lastName, username: user.username, phone: user.phone } });
  const save = useAction(api.updateProfile, (next) => { useSession.getState().setUser(next); form.reset(next); });
  return (
    <Screen back title="Personal information" subtitle={user.email}>
      <View className="px-[22px]">
        <View className="mb-4 flex-row items-center gap-3"><Avatar seed={user.avatar} name={`${user.firstName} ${user.lastName}`} size={56} /><T className="text-[13px] text-muted">Illustrated demo portrait</T></View>
        <Field control={form.control} name="firstName" label="First name" />
        <Field control={form.control} name="lastName" label="Last name" />
        <Field control={form.control} name="username" label="Username" autoCapitalize="none" />
        <Field control={form.control} name="phone" label="Phone" keyboardType="phone-pad" />
        <ErrorText error={save.error} />
        {save.isSuccess && <T className="pb-2 text-center text-[13px] text-positive">Saved</T>}
        <Button label="Save changes" loading={save.isPending} disabled={offline} onPress={form.handleSubmit((v) => save.mutate(v))} />
      </View>
    </Screen>
  );
}
