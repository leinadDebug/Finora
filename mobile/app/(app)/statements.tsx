import { Download, FileText } from 'lucide-react-native';
import { useState } from 'react';
import { Share } from 'react-native';
import { api } from '@/api/services';
import { ErrorText, IconTile, Panel, Row, SkeletonList } from '@/components/ui/Blocks';
import { Segments } from '@/components/ui/Kit';
import { Screen } from '@/components/ui/Screen';
import { useTheme } from '@/hooks/useTheme';
import { fullDate, isoDay, monthName } from '@/utils/date';
import { formatNaira } from '@/utils/money';

export default function Statements() {
  const { colors } = useTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [busy, setBusy] = useState('');
  const [error, setError] = useState<unknown>(null);
  const months = Array.from({ length: year === now.getFullYear() ? now.getMonth() + 1 : 12 }, (_, i) => new Date(year, i, 1)).reverse().slice(0, 12);

  const share = async (month: Date) => {
    const from = isoDay(month);
    const label = `${monthName(from.slice(0, 7))} ${year}`;
    setBusy(from);
    setError(null);
    try {
      const page = await api.transactions({ from, to: isoDay(new Date(year, month.getMonth() + 1, 0)), sort: 'oldest', limit: 100 });
      const lines = page.items.map((t) => `${fullDate(t.createdAt)}  ${t.title}  ${t.direction === 'in' ? '+' : '-'}${formatNaira(t.amountMinor)}  ${t.reference}`);
      await Share.share({ message: [`Finora statement, ${label} (simulated)`, ...(lines.length ? lines : ['No transactions']), ...(page.nextOffset ? [`First ${page.items.length} of ${page.total} shown`] : [])].join('\n') }).catch(() => {});
    } catch (e) {
      setError(e);
    } finally {
      setBusy('');
    }
  };

  return (
    <Screen back title="Statements" subtitle="Share any month as a text statement.">
      <Segments options={[[now.getFullYear(), String(now.getFullYear())], [now.getFullYear() - 1, String(now.getFullYear() - 1)]]} value={year} onChange={setYear} />
      <ErrorText error={error} />
      <Panel className="mt-4 py-1">
        {months.map((m) => <Row key={isoDay(m)} leading={<IconTile icon={FileText} />} title={`${monthName(isoDay(m).slice(0, 7))} ${year}`} subtitle={busy === isoDay(m) ? 'Preparing…' : 'Monthly statement'} trailing={<Download size={17} color={colors.muted} />} onPress={() => void share(m)} />)}
      </Panel>
      {busy ? <SkeletonList rows={1} /> : null}
    </Screen>
  );
}
