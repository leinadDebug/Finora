import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scaleSpring, spring, STAGGER, tween } from '@/constants/motion';
import { useSettings } from '@/stores/settings';

export function useStill() {
  const system = useReducedMotion();
  return useSettings((s) => s.reduceMotion) || system;
}

/** Fade and rise on mount. `index` staggers siblings. */
export function Appear({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const still = useStill();
  const opacity = useSharedValue(still ? 1 : 0);
  const y = useSharedValue(still ? 0 : 12);
  useEffect(() => {
    const delay = Math.min(index, 8) * STAGGER;
    opacity.value = withDelay(delay, withTiming(1, tween));
    y.value = withDelay(delay, withSpring(0, spring));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: y.value }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Pressable that dips slightly while held. */
export function Press({ children, outer, ...props }: PressableProps & { children: ReactNode; className?: string; outer?: StyleProp<ViewStyle> }) {
  const still = useStill();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[outer, animated]}>
      <Pressable
        {...props}
        onPressIn={(e) => { if (!still) scale.value = withSpring(0.96, scaleSpring); props.onPressIn?.(e); }}
        onPressOut={(e) => { scale.value = withSpring(1, scaleSpring); props.onPressOut?.(e); }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Springs in from small; for success marks and hero icons. */
export function Pop({ children }: { children: ReactNode }) {
  const still = useStill();
  const scale = useSharedValue(still ? 1 : 0.5);
  useEffect(() => { scale.value = withSpring(1, spring); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={animated}>{children}</Animated.View>;
}

/** Looping line that sweeps a scanner frame. */
export function ScanLine({ travel }: { travel: number }) {
  const still = useStill();
  const y = useSharedValue(still ? travel / 2 : 0);
  useEffect(() => {
    if (!still) y.value = withRepeat(withSequence(withTiming(travel, { duration: 1400 }), withTiming(0, { duration: 1400 })), -1);
  }, [still, travel, y]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 14, right: 14, top: 0 }, animated]}><View className="h-0.5 bg-accent" /></Animated.View>;
}

/** Counts towards `target` whenever it changes. Works in whole kobo. */
export function useCountUp(target: number) {
  const still = useStill();
  const [value, setValue] = useState(target);
  const [from, setFrom] = useState(target);
  useEffect(() => {
    if (still || from === target) { setValue(target); setFrom(target); return; }
    const start = Date.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (Date.now() - start) / 600);
      setValue(Math.round(from + (target - from) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
      else setFrom(target);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, still]); // eslint-disable-line react-hooks/exhaustive-deps
  return value;
}
