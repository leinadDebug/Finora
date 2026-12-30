import { Easing, type WithSpringConfig } from 'react-native-reanimated';

/**
 * The default transitions of the Motion library (motion.dev), ported to Reanimated,
 * which runs them on the native UI thread.
 */
export const spring: WithSpringConfig = { stiffness: 500, damping: 25, mass: 1 };
export const scaleSpring: WithSpringConfig = { stiffness: 550, damping: 30, mass: 1 };
/** Softer, non-overshooting spring for sheets and large surfaces. */
export const sheetSpring: WithSpringConfig = { stiffness: 420, damping: 42, mass: 1 };
export const tween = { duration: 300, easing: Easing.bezier(0.25, 0.1, 0.35, 1) };
export const STAGGER = 45;
