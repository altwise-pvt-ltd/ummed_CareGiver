import { useCallback, useEffect, useRef, useState } from 'react';

const EMPTY = { status: 'loading', items: [], totalCount: 0, page: 0, last: null, error: null, moreError: null };

// Pages are offset-based over newest-first lists: an item added between loads shifts the
// next page by one, so it can start with an item already shown. Skip those by id.
function appendNew(items, next) {
  const seen = new Set(items.map((i) => i.id));
  return [...items, ...next.filter((i) => !seen.has(i.id))];
}

/**
 * A list the API returns a page at a time ({ items, totalCount, ... }), with "Show more".
 * `fetchPage(page)` loads one page; it starts again from page 1 whenever `deps` change.
 * `last` is the latest full answer, for extras such as `featured` or `monthSummary`.
 * status: loading (first page) | ready | more (loading the next page) | error (first page failed).
 */
export function usePagedList(fetchPage, deps) {
  const [state, setState] = useState(EMPTY);
  const request = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetcher = useCallback(fetchPage, deps);

  const run = useCallback(
    async (page) => {
      const ticket = ++request.current;
      const append = page > 1;
      setState((s) => (append ? { ...s, status: 'more', moreError: null } : { ...EMPTY }));
      try {
        const res = await fetcher(page);
        if (ticket !== request.current) return;
        setState((s) => ({
          status: 'ready',
          items: append ? appendNew(s.items, res.items) : res.items,
          totalCount: res.totalCount,
          page,
          last: res,
          error: null,
          moreError: null,
        }));
      } catch (error) {
        if (ticket !== request.current) return;
        setState((s) => (append ? { ...s, status: 'ready', moreError: error } : { ...s, status: 'error', error }));
      }
    },
    [fetcher],
  );

  useEffect(() => {
    run(1);
    return () => {
      request.current += 1;
    };
  }, [run]);

  const { page, items, totalCount, status } = state;
  return {
    ...state,
    hasMore: status !== 'loading' && status !== 'error' && items.length < totalCount,
    loadMore: () => run(page + 1),
    reload: () => run(1),
    /** Changes loaded items in place, e.g. after a reaction: update((item) => next item). */
    update: (fn) => setState((s) => ({ ...s, items: s.items.map(fn) })),
    /** Changes the latest answer's extras in place, e.g. the featured post. */
    updateLast: (fn) => setState((s) => ({ ...s, last: s.last && fn(s.last) })),
  };
}
