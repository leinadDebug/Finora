import { CloudOff } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { EmptyState, SkeletonList } from './Blocks';

/** Loading skeleton, retryable error, or content. Cached data always wins over an error. */
export function QueryState<T>({ query, children, rows }: { query: { data: T | undefined; error: unknown; refetch: () => unknown }; children: (data: T) => ReactNode; rows?: number }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) return <EmptyState icon={CloudOff} title="Couldn’t load this" body={(query.error as Error).message} action="Try again" onAction={() => void query.refetch()} />;
  return <SkeletonList rows={rows} />;
}
