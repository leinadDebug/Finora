import { zodResolver } from '@hookform/resolvers/zod';
import * as LocalAuthentication from 'expo-local-authentication';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Ring } from '@/components/charts/Ring';
import { PasscodePad } from '@/components/payments/PasscodePad';
import { ToggleRow } from '@/components/ui/Kit';
import { Sheet } from '@/components/ui/Sheet';
import { toast } from '@/components/ui/Toast';
import { useHub, useOp } from '@/hooks/useHub';
import { passcode } from '@/stores/passcode';
import { Platform, View } from 'react-native';
import { z } from 'zod';
import { api } from '@/api/services';
import { ErrorText, Panel, Row, SectionHeader } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { useAction } from '@/hooks/queries';
import { useOffline } from '@/stores/network';
import { useSettings } from '@/stores/settings';

const LOCK = Platform.OS === 'ios' ? 'Face ID lock' : 'Biometric lock';
const schema = z.object({ currentPassword: z.string().min(1, 'Required.'), newPassword: z.string().min(8, 'Use at least 8 characters.').max(100) });

export default function Security() {
  const { biometricLock, hideBalances, passcodeOn, set } = useSettings();
  const flags = useHub().data?.flags ?? {};
  const flag = useOp('flag.set');
  const [step, setStep] = useState<'new' | 'repeat' | 'off' | null>(null);
  const [first, setFirst] = useState('');
  const [codeError, setCodeError] = useState('');
  const openPad = (next: 'new' | 'off') => { setCodeError(''); setFirst(''); setStep(next); };
  const onCode = async (code: string) => {
    setCodeError('');
    if (step === 'new') { setFirst(code); return setStep('repeat'); }
    if (step === 'repeat') {
      if (code !== first) { setStep('new'); return setCodeError('Those didn’t match. Try again.'); }
      await passcode.set(code); set({ passcodeOn: true }); setStep(null); return toast('Passcode on');
    }
    if (code !== (await passcode.get())) return setCodeError('Wrong passcode.');
    await passcode.clear(); set({ passcodeOn: false }); setStep(null); toast('Passcode off');
  };
  const score = 40 + (passcodeOn ? 20 : 0) + (biometricLock ? 20 : 0) + (flags.loginAlerts ? 10 : 0) + (flags.twoStep ? 10 : 0);
  const offline = useOffline();
  const [lockError, setLockError] = useState('');
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '' } });
  const change = useAction(api.changePassword, () => form.reset());
  const revoke = useAction(() => api.logoutOthers());

  const toggleLock = async (on: boolean) => {
    setLockError('');
    if (on) {
      const available = Platform.OS !== 'web' && (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      if (!available) return setLockError('No face or fingerprint unlock is set up on this device.');
      if (!(await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on app lock' })).success) return;
    }
    set({ biometricLock: on });
  };

  return (
    <Screen back title="Security">
      <Panel className="flex-row items-center gap-4 p-4">
        <Ring size={56} value={score} />
        <View className="flex-1"><T className="text-[16px]">Security score {score} / 100</T><T className="text-[12.5px] text-muted">{!passcodeOn ? 'Turn on a passcode to raise it.' : !biometricLock ? 'Turn on the biometric lock to raise it.' : 'Looking good.'}</T></View>
      </Panel>
      <SectionHeader title="Sign-in" />
      <Panel className="py-1">
        <ToggleRow title={LOCK} subtitle="Ask on launch and when you return" value={biometricLock} onChange={(v) => void toggleLock(v)} />
        <ToggleRow title="Passcode for payments" subtitle="Asked on savings, bills and other payments" value={passcodeOn} onChange={(v) => openPad(v ? 'new' : 'off')} />
        <ToggleRow title="Login alerts" subtitle="Saved preference" value={!!flags.loginAlerts} onChange={(v) => flag.mutate({ key: 'loginAlerts', value: v })} />
        <ToggleRow title="Two-step verification" subtitle="Saved preference; no codes are sent" value={!!flags.twoStep} onChange={(v) => flag.mutate({ key: 'twoStep', value: v })} />
        <ToggleRow title="Hide balances" subtitle="Mask your balance on screen" value={hideBalances} onChange={(v) => set({ hideBalances: v })} />
      </Panel>
      <SectionHeader title="Devices" />
      <Panel className="py-1">
        <Row title="This device" subtitle="Signed in now" />
        <Row title="Sign out other devices" subtitle={revoke.data ? `${revoke.data.revoked} other session(s) ended` : 'End every other session'} chevron onPress={offline ? undefined : () => revoke.mutate()} />
      </Panel>
      <Sheet visible={!!step} title={step === 'repeat' ? 'Repeat passcode' : step === 'off' ? 'Enter passcode' : 'Choose a passcode'} onClose={() => setStep(null)}>
        <PasscodePad key={step ?? 'none'} onDone={(c) => void onCode(c)} error={codeError} />
      </Sheet>
      {lockError ? <ErrorText error={lockError} /> : null}
      <SectionHeader title="Change password" />
      <View className="px-[22px]">
        <Field control={form.control} name="currentPassword" label="Current password" secureTextEntry autoCapitalize="none" />
        <Field control={form.control} name="newPassword" label="New password" secureTextEntry autoCapitalize="none" />
        <ErrorText error={change.error} />
        {change.isSuccess && <T className="pb-2 text-center text-[13px] text-positive">Password changed. Other devices were signed out.</T>}
        <Button label="Update password" loading={change.isPending} disabled={offline} onPress={form.handleSubmit((v) => change.mutate(v))} />
      </View>
    </Screen>
  );
}
