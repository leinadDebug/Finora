import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { BellRing, Lock, ScanFace, Settings2 } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Hero, Notes } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useSettings } from '@/stores/settings';

/** Shown once after the first sign-in on this device. */
export default function Intro() {
  const [step, setStep] = useState<0 | 1>(0);
  const [error, setError] = useState('');
  const set = useSettings((s) => s.set);
  const finish = () => { set({ introDone: true }); router.replace('/'); };
  const enable = async () => {
    const ready = Platform.OS !== 'web' && (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    if (!ready) return setError('No face or fingerprint unlock is set up on this device.');
    if ((await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on app lock' })).success) { set({ biometricLock: true }); setError(''); setStep(1); }
  };
  return step === 0 ? (
    <Screen footer={<><ErrorText error={error} /><Button label={Platform.OS === 'ios' ? 'Turn on Face ID' : 'Turn on biometrics'} onPress={() => void enable()} /><Button label="Not now" variant="text" onPress={() => { setError(''); setStep(1); }} /></>}>
      <View className="pt-16"><Hero icon={ScanFace} title={Platform.OS === 'ios' ? 'Use Face ID' : 'Use biometrics'} body="Unlock Finora with a glance or a touch." /></View>
      <Notes items={[[Lock, 'Your biometric data never leaves this phone.'], [Settings2, 'Turn it off any time in Security.']]} />
    </Screen>
  ) : (
    <Screen footer={<Button label="Start using Finora" onPress={finish} />}>
      <View className="pt-16"><Hero icon={BellRing} title="Know when money moves" body="Payments, requests and card activity appear in your in-app inbox. This prototype does not send push notifications." /></View>
    </Screen>
  );
}
