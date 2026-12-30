import { router, useLocalSearchParams } from 'expo-router';
import { Eye, IdCard, Lock, ScanFace, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { ErrorText } from '@/components/ui/Blocks';
import { Input } from '@/components/ui/Field';
import { Action, Notes, Pad } from '@/components/ui/Kit';
import { ScanLine } from '@/components/ui/Motion';
import { Screen } from '@/components/ui/Screen';
import { useOp } from '@/hooks/useHub';
import { useSession } from '@/stores/session';
import { useTheme } from '@/hooks/useTheme';

export default function VerifyStep() {
  const { step } = useLocalSearchParams<{ step: 'details' | 'id' | 'selfie' }>();
  const user = useSession((s) => s.user)!;
  const { colors } = useTheme();
  const [name, setName] = useState(`${user.firstName} ${user.lastName}`);
  const [birth, setBirth] = useState('');
  const save = useOp('kyc.step', () => router.back());
  const details = step === 'details';
  const selfie = step === 'selfie';
  const Icon = selfie ? ScanFace : IdCard;
  return (
    <Screen back title={details ? 'Your details' : selfie ? 'Selfie check' : 'Front of ID'} subtitle={details ? 'Made-up details are fine. Only your progress is saved.' : 'Simulated: the camera is not used.'} footer={
      <><ErrorText error={save.error} /><Action label={details ? 'Continue' : 'Simulate capture'} loading={save.isPending} disabled={details && (!name.trim() || !/^\d{2}\/\d{2}\/\d{4}$/.test(birth))} onPress={() => save.mutate({ step })} /></>
    }>
      {details ? (
        <Pad className="gap-3">
          <Input value={name} onChangeText={setName} placeholder="Full name" accessibilityLabel="Full name" />
          <Input value={birth} onChangeText={setBirth} placeholder="Date of birth (DD/MM/YYYY)" keyboardType="numbers-and-punctuation" accessibilityLabel="Date of birth" />
        </Pad>
      ) : (
        <>
          <Pad>
            <View className={`items-center justify-center self-center overflow-hidden border-2 border-dashed border-faint ${selfie ? 'h-64 w-64 rounded-full' : 'h-52 w-full rounded-3xl'}`}>
              <Icon size={64} color={colors.faint} strokeWidth={1} />
              <ScanLine travel={selfie ? 200 : 160} />
            </View>
          </Pad>
          <Notes items={selfie ? [[Eye, 'Look straight ahead and hold still.'], [Lock, 'Nothing is recorded in this demo.']] : [[Sun, 'Find bright, even light.'], [Eye, 'Keep all four corners visible.']]} />
        </>
      )}
    </Screen>
  );
}
