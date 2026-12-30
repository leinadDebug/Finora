import { router } from 'expo-router';
import { Check, IdCard, ScanFace, UserRound } from 'lucide-react-native';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Hero, Table } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useTheme } from '@/hooks/useTheme';
import { useHub } from '@/hooks/useHub';

const STEPS = [['details', 'Personal details', 'Name and date of birth', UserRound], ['id', 'Photo ID', 'Simulated capture', IdCard], ['selfie', 'Selfie check', 'Simulated capture', ScanFace]] as const;

export default function Verify() {
  const done = useHub().data?.kyc ?? [];
  const { colors } = useTheme();
  const next = STEPS.find(([id]) => !done.includes(id));
  return (
    <Screen back title={next ? 'Verify your identity' : undefined} subtitle={next ? 'A simulation: nothing is photographed, uploaded or checked.' : undefined}
      footer={<Button label={next ? 'Continue' : 'Done'} onPress={() => (next ? router.push(`/verify/${next[0]}`) : router.back())} />}>
      {next ? (
        <Panel className="py-1">
          {STEPS.map(([id, title, subtitle, icon]) => <Row key={id} leading={<IconTile icon={icon} />} title={title} subtitle={subtitle} trailing={done.includes(id) ? <Check size={18} color={colors.positive} /> : undefined} chevron={!done.includes(id)} onPress={done.includes(id) ? undefined : () => router.push(`/verify/${id}`)} />)}
        </Panel>
      ) : (
        <>
          <Hero icon={Check} tone="good" title="Demo verification complete" body="No real identity was checked." />
          <Table rows={[['Status', 'Verified (simulated)', 'good']]} />
        </>
      )}
    </Screen>
  );
}
