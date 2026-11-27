import { create } from 'zustand';
import { getUnreadCount } from '@/shared/api/dataService';

// Unread count for the nav badge (N2), shared with the Notifications page. The page loads its
// own list (N1) and keeps this count in step: each N1 answer carries the latest unreadCount.
export const useNotificationStore = create((set) => ({
  unreadCount: 0,

  // Read again on every sign-in and page load, so posts and reports staff shared meanwhile count.
  load: async (user) => {
    if (!user) {
      set({ unreadCount: 0 });
      return;
    }
    try {
      set({ unreadCount: await getUnreadCount(user) });
    } catch {
      // The badge is a hint only; the Notifications page shows its own errors.
    }
  },

  setUnreadCount: (unreadCount) => set({ unreadCount: Math.max(0, unreadCount) }),
  decrement: () => set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),
}));

export const useUnreadCount = () => useNotificationStore((s) => s.unreadCount);
