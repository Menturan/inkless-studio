import { useEffect, useState } from 'react';

export type Loaded<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/**
 * Runs a loader when `key` is first seen and again when it changes (the loaders cache, so a
 * repeat is instant); a failure is logged and reported as `error`. Pass `key: null` to wait.
 */
export function useLoaded<T>(load: () => Promise<T>, key: string | null = ''): Loaded<T> {
  const [state, setState] = useState<{ key: string; result: Loaded<T> } | null>(null);
  useEffect(() => {
    if (key === null) return undefined;
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ key, result: { status: 'ready', data } });
      },
      (error: unknown) => {
        console.error(error);
        if (active) setState({ key, result: { status: 'error' } });
      },
    );
    return () => {
      active = false;
    };
    // `load` is a module-level function that `key` identifies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state !== null && state.key === key ? state.result : { status: 'loading' };
}
