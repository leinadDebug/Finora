import * as Clipboard from 'expo-clipboard';
import { Copy, Zap } from 'lucide-react-native';
import { Share } from 'react-native';
import { Panel, Row } from '@/components/ui/Blocks';
import { Button, IconButton } from '@/components/ui/Button';
import { ToggleRow } from '@/components/ui/Kit';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { toast } from '@/components/ui/Toast';
import { useAccount } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';

export default function DirectDeposit() {
  const account = useAccount();
  const flags = useHub().data?.flags ?? {};
  const flag = useOp('flag.set');
  const a = account.data;
  return (
    <Screen back title="Direct deposit" subtitle="Test details that show how this would work. They can’t receive real money."
      footer={a && <Button label="Share details" onPress={() => void Share.share({ message: `Finora test account\n${a.name}\n${a.number}` }).catch(() => {})} />}>
      <QueryState query={account}>
        {(x) => (
          <>
            <Panel className="py-1">
              <Row title={x.number} subtitle="Account number" trailing={<IconButton icon={Copy} label="Copy account number" onPress={() => void Clipboard.setStringAsync(x.number).then(() => toast('Account number copied'))} />} />
              <Row title={x.name} subtitle="Account name" />
              <Row title="Finora (demo)" subtitle="Bank" />
              <Row title="Nigerian naira" subtitle="Currency" />
            </Panel>
            <Panel className="mt-3 py-1"><ToggleRow icon={Zap} title="Get paid early" subtitle="Saved preference in this demo" value={!!flags.paycheck} onChange={(v) => flag.mutate({ key: 'paycheck', value: v })} /></Panel>
          </>
        )}
      </QueryState>
    </Screen>
  );
}
