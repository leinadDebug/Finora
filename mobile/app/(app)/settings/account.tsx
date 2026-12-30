import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/api/services';
import { Panel, Row } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { Confirm } from '@/components/ui/Confirm';
import { Money } from '@/components/ui/Money';
import { QueryState } from '@/components/ui/QueryState';
import { Screen } from '@/components/ui/Screen';
import { useAccount, useAction } from '@/hooks/queries';
import { useSession } from '@/stores/session';

export default function AccountSettings() {
  const account = useAccount();
  const email = useSession((s) => s.user?.email);
  const [confirm, setConfirm] = useState(false);
  const reset = useAction(() => api.resetDemo(), () => setConfirm(false));
  return (
    <Screen back title="Account settings">
      <QueryState query={account}>
        {(a) => (
          <Panel className="py-1">
            <Row title="Account name" subtitle={a.name} />
            <Row title="Account number (test)" subtitle={a.number} />
            <Row title="Currency" subtitle="Nigerian naira (NGN)" />
            <Row title="Available balance" trailing={<Money minor={a.balanceMinor} sensitive className="text-[14px]" />} />
            <Row title="Monthly budget" trailing={<Money minor={a.monthlyBudgetMinor} className="text-[14px]" />} chevron onPress={() => router.push('/insights')} />
            <Row title="Beneficiaries" chevron onPress={() => router.push('/beneficiaries')} />
          </Panel>
        )}
      </QueryState>
      {email === 'demo@finora.app' && <View className="mt-6 px-[22px]"><Button label="Reset demo data" variant="secondary" onPress={() => setConfirm(true)} /></View>}
      <Confirm visible={confirm} title="Reset demo data?" body="Balances, history, cards and beneficiaries go back to their starting state." action="Reset"
        loading={reset.isPending} error={reset.error} onClose={() => setConfirm(false)} onConfirm={() => reset.mutate()} />
    </Screen>
  );
}
