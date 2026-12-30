import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/api/services';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { useAction } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import type { Beneficiary } from '@/types';

const base = {
  name: z.string().trim().min(2, 'Enter their name.').max(60),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/, '3–20 letters, numbers, dots or underscores.'),
  bankName: z.string().trim().min(2, 'Enter the bank.').max(40),
};
const create = z.object({ ...base, accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits.') });
const edit = z.object({ ...base, accountNumber: z.string() });
type Values = z.infer<typeof create>;

export function BeneficiaryForm({ visible, onClose, existing }: { visible: boolean; onClose: () => void; existing?: Beneficiary | null }) {
  const offline = useOffline();
  const form = useForm<Values>({ resolver: zodResolver(existing ? edit : create), defaultValues: { name: '', username: '', bankName: '', accountNumber: '' } });
  const save = useAction(
    ({ accountNumber, ...values }: Values) => (existing ? api.updateBeneficiary(existing.id, values) : api.addBeneficiary({ ...values, accountNumber })),
    onClose,
  );
  useEffect(() => {
    if (!visible) return;
    save.reset();
    form.reset({ name: existing?.name ?? '', username: existing?.username ?? '', bankName: existing?.bankName ?? '', accountNumber: '' });
  }, [visible, existing]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Sheet visible={visible} onClose={onClose} title={existing ? 'Edit beneficiary' : 'New beneficiary'}>
      <Field control={form.control} name="name" label="Full name" />
      <Field control={form.control} name="username" label="Username" autoCapitalize="none" />
      <Field control={form.control} name="bankName" label="Bank" />
      {!existing && <Field control={form.control} name="accountNumber" label="Account number (test)" keyboardType="number-pad" maxLength={10} />}
      <ErrorText error={save.error} />
      <Button label="Save" loading={save.isPending} disabled={offline} onPress={form.handleSubmit((v) => save.mutate(v))} />
    </Sheet>
  );
}
