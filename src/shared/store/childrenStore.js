import { useEffect } from 'react';
import { create } from 'zustand';
import { getMyChildren } from '@/shared/api/dataService';
import { useAuth } from '@/shared/auth/useAuth';

// The signed-in parent's children (C1), shared by My Child, the feed's "at a glance" cards and
// Notifications. Each page that needs them asks for a fresh copy when it opens, and shows the
// copy it already has meanwhile. Another parent signing in starts from an empty list.

let inflight = null;

export const useChildrenStore = create((set, get) => ({
  userId: null,
  items: [],
  status: 'idle', // idle | loading | ready | error
  error: null,

  load: (user) => {
    const userId = user?.id ?? null;
    if (get().userId !== userId) {
      inflight = null;
      set({ userId, items: [], status: 'idle', error: null });
    }
    if (!user) return Promise.resolve();
    if (inflight) return inflight;

    // Keep showing what we have while a refresh runs.
    set((s) => ({ status: s.status === 'ready' ? 'ready' : 'loading', error: null }));
    const request = getMyChildren(user)
      .then(
        (items) => get().userId === userId && set({ items, status: 'ready', error: null }),
        (error) => get().userId === userId && set((s) => ({ status: s.status === 'ready' ? 'ready' : 'error', error })),
      )
      .finally(() => {
        if (inflight === request) inflight = null;
      });
    inflight = request;
    return request;
  },
}));

/** { children, status: 'loading' | 'ready' | 'error', error, reload } for the signed-in parent. */
export function useMyChildren() {
  const { user } = useAuth();
  const items = useChildrenStore((s) => s.items);
  const status = useChildrenStore((s) => s.status);
  const error = useChildrenStore((s) => s.error);
  const storeUser = useChildrenStore((s) => s.userId);
  const load = useChildrenStore((s) => s.load);

  useEffect(() => {
    load(user);
  }, [user, load]);

  const current = storeUser === (user?.id ?? null);
  return {
    children: current ? items : [],
    status: !current || status === 'idle' ? 'loading' : status,
    error,
    reload: () => load(user),
  };
}
