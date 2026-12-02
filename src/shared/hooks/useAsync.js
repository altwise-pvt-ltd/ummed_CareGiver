import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs `load` when `deps` change and tracks it: { status: 'loading' | 'ready' | 'error', data, error }.
 * While it reloads, the last data stays in place, so the page doesn't flash empty.
 * `reload()` runs it again and returns a promise that settles once it is done; `setData(next | fn)` changes the data locally (after a reaction, for example).
 * An answer that arrives after a newer request started is dropped.
 */
export function useAsync(load, deps) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const request = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  const start = useCallback(() => {
    const ticket = ++request.current;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    // Returned so a caller can wait for fresh data; it never rejects (errors go to `error`).
    return run().then(
      (data) => ticket === request.current && setState({ status: 'ready', data, error: null }),
      (error) => ticket === request.current && setState((s) => ({ ...s, status: 'error', error })),
    );
  }, [run]);

  useEffect(() => {
    start();
    return () => {
      request.current += 1; // ignore answers after unmount or a deps change
    };
  }, [start]);

  const setData = useCallback(
    (next) => setState((s) => ({ ...s, data: typeof next === 'function' ? next(s.data) : next })),
    [],
  );

  return { ...state, reload: start, setData };
}
