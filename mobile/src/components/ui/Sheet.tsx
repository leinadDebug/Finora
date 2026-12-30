import { X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cssVars } from '@/constants/cssVars';
import { useTheme } from '@/hooks/useTheme';
import { IconButton } from './Button';
import { T } from './Text';

const native = Platform.OS !== 'web';

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors } = useTheme();

  useEffect(() => {
    if (visible) {
      setMounted(true);
      // Same stiffness and damping as sheetSpring in constants/motion.
      Animated.spring(progress, { toValue: 1, useNativeDriver: native, stiffness: 420, damping: 42, mass: 1 }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: native }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible, progress]);

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#00000066', opacity: progress }}>
        <Pressable accessibilityLabel="Close sheet" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[cssVars(colors), { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }]}>
          <View accessibilityViewIsModal className="rounded-t-[32px] bg-canvas" style={{ maxHeight: height - insets.top - 20, paddingBottom: Math.max(insets.bottom, 18) }}>
            <View className="mt-2 h-1 w-9 self-center rounded-full bg-chip" />
            <View className="flex-row items-center justify-between px-[22px] py-3">
              <T accessibilityRole="header" className="flex-1 text-[20px]">{title}</T>
              <IconButton icon={X} label="Close" onPress={onClose} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 6 }}>
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
