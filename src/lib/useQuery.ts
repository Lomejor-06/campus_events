import { useCallback, useEffect, useEffectEvent, useState } from 'react';

interface QueryState<T> {
  key: string | null;
  version: number;
  data: T | undefined;
  error: unknown;
}

/**
 * Loads data for a key and reloads whenever the key changes.
 * Pass `null` as the key to wait (for example until the user is known).
 * While reloading the same key, the previous data stays on screen
 * (with `keepPrevious`, also while a different key is loading).
 */
export function useQuery<T>(key: string | null, fetcher: () => Promise<T>, options: { keepPrevious?: boolean } = {}) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<QueryState<T>>({ key: null, version: -1, data: undefined, error: null });
  const run = useEffectEvent(fetcher);

  useEffect(() => {
    if (key === null) return;
    let active = true;
    run().then(
      (data) => {
        if (active) setState({ key, version, data, error: null });
      },
      (error: unknown) => {
        if (active) setState({ key, version, data: undefined, error });
      },
    );
    return () => {
      active = false;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const mutate = useCallback((update: (current: T | undefined) => T | undefined) => {
    setState((s) => ({ ...s, data: update(s.data) }));
  }, []);

  const sameKey = state.key === key;
  const fresh = sameKey && state.version === version;
  return {
    data: sameKey || options.keepPrevious ? state.data : undefined,
    error: fresh ? state.error : null,
    loading: key !== null && !fresh,
    reload,
    mutate,
  };
}
