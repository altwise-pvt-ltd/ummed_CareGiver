import { useCallback, useEffect, useRef, useState } from 'react';

// `fetched` counts what the server sent, repeats included: "Show more" depends on that, not on
// the de-duplicated list, or one skipped repeat would keep it showing for good.
const EMPTY = { status: 'loading', items: [], fetched: 0, totalCount: 0, page: 0, last: null, error: null, moreError: null };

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
          fetched: (append ? s.fetched : 0) + res.items.length,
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

  const { page, fetched, last, totalCount, status } = state;
  return {
    ...state,
    // An empty page means the end, even if totalCount grew since the first page.
    hasMore: status !== 'loading' && status !== 'error' && fetched < totalCount && (page <= 1 || last?.items.length > 0),
    loadMore: () => run(page + 1),
    reload: () => run(1),
    /** Changes loaded items in place, e.g. after a reaction: update((item) => next item). */
    update: (fn) => setState((s) => ({ ...s, items: s.items.map(fn) })),
    /** Changes the latest answer's extras in place, e.g. the featured post. */
    updateLast: (fn) => setState((s) => ({ ...s, last: s.last && fn(s.last) })),
  };
}
