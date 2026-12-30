import { ArrowDownLeft, CreditCard, Gift, HandCoins, Send, ShieldCheck, Sparkles } from 'lucide-react-native';
import { api } from '@/api/services';
import { ErrorText, Panel, SectionHeader } from '@/components/ui/Blocks';
import { ToggleRow } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useAction } from '@/hooks/queries';
import { useHub, useOp } from '@/hooks/useHub';
import { useOffline } from '@/stores/network';
import { useSession } from '@/stores/session';

export default function NotificationSettings() {
  const user = useSession((s) => s.user)!;
  const offline = useOffline();
  const flags = useHub().data?.flags ?? {};
  const flag = useOp('flag.set');
  const save = useAction(api.updatePreferences, (next) => useSession.getState().setUser(next));
  const pref = (key: keyof typeof user.preferences) => ({ value: user.preferences[key], disabled: offline || save.isPending, onChange: (v: boolean) => save.mutate({ [key]: v }) });
  const hubFlag = (key: string) => ({ value: !!flags[key], disabled: offline, onChange: (v: boolean) => flag.mutate({ key, value: v }) });
  return (
    <Screen back title="Notifications" subtitle="Choose what Finora tells you about in your in-app inbox.">
      <SectionHeader title="Money" />
      <Panel className="py-1">
        <ToggleRow icon={Send} title="Transfers and deposits" {...pref('notifyTransfers')} />
        <ToggleRow icon={ArrowDownLeft} title="Money received" subtitle="Saved preference" {...hubFlag('moneyIn')} />
        <ToggleRow icon={HandCoins} title="Requests and reminders" {...pref('notifyRequests')} />
        <ToggleRow icon={CreditCard} title="Card activity" {...pref('notifyCards')} />
      </Panel>
      <SectionHeader title="Security" />
      <Panel className="py-1"><ToggleRow icon={ShieldCheck} title="Sign-ins and changes" subtitle="Always on" value disabled onChange={() => {}} /></Panel>
      <SectionHeader title="Updates" />
      <Panel className="py-1">
        <ToggleRow icon={Gift} title="Offers and rewards" subtitle="Saved preference" {...hubFlag('offers')} />
        <ToggleRow icon={Sparkles} title="Product news" subtitle="Saved preference" {...hubFlag('news')} />
      </Panel>
      <ErrorText error={save.error} />
    </Screen>
  );
}
