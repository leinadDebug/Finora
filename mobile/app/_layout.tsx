import '../global.css';
import { FacultyGlyphic_400Regular } from '@expo-google-fonts/faculty-glyphic/400Regular';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PasscodePad } from '@/components/payments/PasscodePad';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { passcode } from '@/stores/passcode';
import { T } from '@/components/ui/Text';
import { cssVars } from '@/constants/cssVars';
import { ToastHost } from '@/components/ui/Toast';
import { CACHE_AGE, persister, queryClient } from '@/hooks/queryClient';
import { useTheme } from '@/hooks/useTheme';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';

void SplashScreen.preventAutoHideAsync();

/** Covers the app until it is unlocked, on launch and whenever it returns from the background. */
function LockGate() {
  const enabled = useSettings((s) => s.biometricLock);
  const hasCode = useSettings((s) => s.passcodeOn);
  const token = useSession((s) => s.token);
  const user = useSession((s) => s.user);
  const [locked, setLocked] = useState(true);
  const [typing, setTyping] = useState(false);
  const [wrong, setWrong] = useState('');
  const unlock = useCallback(async () => {
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Finora' });
    if (result.success) setLocked(false);
  }, []);
  const active = enabled && !!token && Platform.OS !== 'web';
  const check = async (code: string) => {
    if (code !== (await passcode.get())) return setWrong('Wrong passcode.');
    setWrong('');
    setTyping(false);
    setLocked(false);
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'background') { setLocked(true); setTyping(false); } });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (active && locked) void unlock();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!active || !locked || !user) return null;
  return (
    <View className="absolute inset-0 items-center justify-center gap-4 bg-canvas px-8">
      <Avatar seed={user.avatar} name={`${user.firstName} ${user.lastName}`} size={76} />
      <T className="text-[22px]">Welcome back, {user.firstName}</T>
      {typing ? <View className="self-stretch"><PasscodePad onDone={(c) => void check(c)} error={wrong} /></View> : (
        <>
          <View className="self-stretch"><Button label="Unlock" onPress={unlock} /></View>
          {hasCode && <Button label="Use passcode" variant="text" onPress={() => setTyping(true)} />}
        </>
      )}
      <Button label="Sign out" variant="text" onPress={() => void useSession.getState().signOut()} />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ FacultyGlyphic_400Regular });
  const { ready, token, restore } = useSession();
  const [hydrated, setHydrated] = useState(useSettings.persist.hasHydrated());
  const { colors, isDark } = useTheme();

  useEffect(() => { void restore(); }, [restore]);
  useEffect(() => {
    const unsubscribe = useSettings.persist.onFinishHydration(() => setHydrated(true));
    if (useSettings.persist.hasHydrated()) setHydrated(true);
    return unsubscribe;
  }, []);
  const loaded = (fontsLoaded || !!fontError) && ready && hydrated;
  useEffect(() => { if (loaded) void SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: CACHE_AGE, buster: 'v1' }} onSuccess={() => void queryClient.invalidateQueries()}>
        <View style={[{ flex: 1, backgroundColor: colors.canvas }, cssVars(colors)]}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
            <Stack.Protected guard={!!token}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!token}>
              <Stack.Screen name="login" />
              <Stack.Screen name="register" />
            </Stack.Protected>
          </Stack>
          <ToastHost />
          <LockGate />
        </View>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
