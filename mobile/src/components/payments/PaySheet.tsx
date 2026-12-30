import { Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { PasscodePad } from '@/components/payments/PasscodePad';
import { ErrorText } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Hero, Table, type TableRow } from '@/components/ui/Kit';
import { Sheet } from '@/components/ui/Sheet';
import { useOp } from '@/hooks/useHub';
import { useOffline } from '@/stores/network';
import { passcode } from '@/stores/passcode';
import { useSettings } from '@/stores/settings';

export interface PaySpec {
  op: string; input: object; title: string; body?: string; rows: TableRow[]; action: string; done: string; doneBody?: string;
}

/** Confirm, authorise (passcode when enabled), submit once, show the result. */
export function PaySheet({ spec, onClose, onDone }: { spec: PaySpec | null; onClose: () => void; onDone?: () => void }) {
  const run = useOp(spec?.op ?? 'none');
  const offline = useOffline();
  const locked = useSettings((s) => s.passcodeOn);
  const [asking, setAsking] = useState(false);
  const [wrong, setWrong] = useState('');
  const busy = useRef(false);
  const last = useRef(spec);
  if (spec) last.current = spec;
  const shown = last.current;

  useEffect(() => { if (spec) { run.reset(); setAsking(false); setWrong(''); } }, [!!spec, spec?.op, JSON.stringify(spec?.input)]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    if (busy.current || !spec) return;
    busy.current = true;
    run.mutate(spec.input, { onSettled: () => { busy.current = false; } });
  };
  const check = async (code: string) => {
    if (code !== (await passcode.get())) return setWrong('Wrong passcode.');
    setAsking(false);
    submit();
  };
  const close = () => { const ok = run.isSuccess; onClose(); if (ok) onDone?.(); };

  return (
    <Sheet visible={!!spec} onClose={close} title={run.isSuccess ? '' : asking ? 'Enter passcode' : 'Confirm'}>
      {shown && (run.isSuccess ? (
        <View className="-mx-[22px]">
          <Hero icon={Check} tone="good" title={shown.done} body={shown.doneBody} />
          <Table rows={shown.rows} />
          <View className="px-[22px] pt-4"><Button label="Done" onPress={close} /></View>
        </View>
      ) : asking ? <PasscodePad onDone={(c) => void check(c)} error={wrong} /> : (
        <View className="-mx-[22px]">
          <Hero title={shown.title} body={shown.body}><View /></Hero>
          <Table rows={shown.rows} />
          <View className="px-[22px] pt-4">
            <ErrorText error={run.error} />
            <Button label={shown.action.replace('₦', 'NGN ')} loading={run.isPending} disabled={offline} onPress={() => (locked ? setAsking(true) : submit())} />
            <Button label="Cancel" variant="text" onPress={close} />
          </View>
        </View>
      ))}
    </Sheet>
  );
}
