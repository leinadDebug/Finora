import { View } from 'react-native';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { T } from './Text';
import { ErrorText } from './Blocks';

export function Confirm({ visible, title, body, action, onConfirm, onClose, loading, error }: {
  visible: boolean; title: string; body: string; action: string; onConfirm: () => void; onClose: () => void; loading?: boolean; error?: unknown;
}) {
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <T className="pb-4 text-[14px] leading-5 text-muted">{body}</T>
      <ErrorText error={error} />
      <View className="gap-2">
        <Button label={action} variant="danger" onPress={onConfirm} loading={loading} />
        <Button label="Cancel" variant="text" onPress={onClose} />
      </View>
    </Sheet>
  );
}
