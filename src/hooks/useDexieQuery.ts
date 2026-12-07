import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';

/**
 * React hook that subscribes to a Dexie live query.
 * Used instead of dexie-react-hooks to guarantee re-renders on every data
 * change across React 19.
 */
export function useDexieQuery<T>(
  querier: () => T | Promise<T>,
  deps: unknown[] = [],
): T | undefined {
  const [result, setResult] = useState<T | undefined>(undefined);
  useEffect(() => {
    const subscription = liveQuery(querier).subscribe({
      next: (value) => setResult(value),
      error: (err) => console.error('Dexie live query error', err),
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return result;
}