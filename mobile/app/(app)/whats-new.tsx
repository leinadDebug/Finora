import { router } from 'expo-router';
import { ReceiptText, Sparkles, Target, TrendingUp } from 'lucide-react-native';
import { IconTile, Panel, Row } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';

export default function WhatsNew() {
  return (
    <Screen back title="What’s new in Finora" subtitle="Version 1.1" footer={<Button label="Got it" onPress={() => router.back()} />}>
      <Panel className="py-1">
        <Row leading={<IconTile icon={ReceiptText} />} title="Split by receipt" subtitle="Everyone pays for what they ordered." chevron onPress={() => router.push('/groups/receipt')} />
        <Row leading={<IconTile icon={Target} />} title="Pools" subtitle="Collect money for a shared goal." chevron onPress={() => router.push('/pool')} />
        <Row leading={<IconTile icon={TrendingUp} />} title="Investing" subtitle="A simulated market to try things in." chevron onPress={() => router.push('/invest')} />
        <Row leading={<IconTile icon={Sparkles} />} title="Ask" subtitle="Quick answers about your money." chevron onPress={() => router.push('/ask')} />
      </Panel>
    </Screen>
  );
}
