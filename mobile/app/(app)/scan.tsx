import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { Coffee } from 'lucide-react-native';
import qrcode from 'qrcode-generator';
import { useMemo, useState } from 'react';
import { Share, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { PaySheet, type PaySpec } from '@/components/payments/PaySheet';
import { Avatar } from '@/components/ui/Avatar';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Chip } from '@/components/ui/Button';
import { Segments } from '@/components/ui/Kit';
import { ScanLine } from '@/components/ui/Motion';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/Text';
import { toast } from '@/components/ui/Toast';
import { useHub } from '@/hooks/useHub';
import { useSession } from '@/stores/session';
import { formatNaira } from '@/utils/money';

function QR({ value, size }: { value: string; size: number }) {
  const { path, count } = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(value);
    code.make();
    const n = code.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { path: d, count: n };
  }, [value]);
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${count + 4} ${count + 4}`}>
      <Rect x={-2} y={-2} width={count + 4} height={count + 4} fill="#fff" />
      <Path d={path} fill="#121212" />
    </Svg>
  );
}

export default function Scan() {
  const params = useLocalSearchParams<{ tab?: 'scan' | 'code' }>();
  const [tab, setTab] = useState<'scan' | 'code'>(params.tab ?? 'scan');
  const user = useSession((s) => s.user)!;
  const bill = useHub().data?.bills.find((b) => !b.paidAt);
  const [spec, setSpec] = useState<PaySpec | null>(null);
  const link = `finora://pay/${user.username}`;
  return (
    <Screen back title={tab === 'scan' ? 'Scan to pay' : 'My code'}>
      <View className="pb-4"><Segments center options={[['scan', 'Scan'], ['code', 'My code']]} value={tab} onChange={setTab} /></View>
      {tab === 'scan' ? (
        <>
          <View className="mx-[22px] h-80 items-center justify-center overflow-hidden rounded-3xl" style={{ backgroundColor: '#121212' }}>
            <QR value="finora://demo/lagoon-coffee" size={170} />
            <ScanLine travel={240} />
          </View>
          <T className="px-10 py-3 text-center text-[12.5px] text-muted">The camera is not used in this prototype. Try the sample code below.</T>
          {bill && <Panel className="py-1"><Row leading={<IconTile icon={Coffee} />} title={`Pay ${bill.name}`} subtitle="Sample scanned bill" trailing={<T className="text-accent">Pay</T>}
            onPress={() => setSpec({ op: 'bill.pay', input: { billId: bill.id, amountMinor: bill.amountMinor }, title: `Pay ${formatNaira(bill.amountMinor)}`, body: bill.name, rows: [['Account', bill.account], ['From', 'Finora balance']], action: 'Pay', done: 'Paid' })} /></Panel>}
        </>
      ) : (
        <Panel className="items-center gap-2 p-5">
          <Avatar seed={user.avatar} name={`${user.firstName} ${user.lastName}`} size={56} />
          <T className="text-[20px]">{user.firstName} {user.lastName}</T>
          <T className="text-[13px] text-muted">@{user.username}</T>
          <View className="my-2 overflow-hidden rounded-2xl"><QR value={link} size={210} /></View>
          <View className="flex-row gap-2">
            <Chip label="Share" onPress={() => void Share.share({ message: `Pay @${user.username} on Finora (demo): ${link}` }).catch(() => {})} />
            <Chip label="Copy" onPress={() => void Clipboard.setStringAsync(link).then(() => toast('Link copied'))} />
          </View>
        </Panel>
      )}
      <PaySheet spec={spec} onClose={() => setSpec(null)} />
    </Screen>
  );
}
