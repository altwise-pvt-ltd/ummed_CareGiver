import { create } from 'zustand';
import { getUnreadCount } from '@/shared/api/dataService';

// Unread count for the nav badge (N2), shared with the Notifications page. The page loads its
// own list (N1) and keeps this count in step: each N1 answer carries the latest unreadCount.
// How often the badge is read again while the app is open and on screen.
export const BADGE_REFRESH_MS = 2 * 60_000;

// Only the latest request may set the count (an older answer, or one for a parent who signed out, is dropped).
let latest = 0;

export const useNotificationStore = create((set) => ({
  unreadCount: 0,

  // Read on sign-in and page load, when the parent comes back to the app, and every
  // BADGE_REFRESH_MS while it is open (see CaregiverLayout), so new posts and reports count.
  load: async (user) => {
    const ticket = ++latest;
    if (!user) {
      set({ unreadCount: 0 });
      return;
    }
    try {
      const unreadCount = await getUnreadCount(user);
      if (ticket === latest) set({ unreadCount });
    } catch {
      // The badge is a hint only; the Notifications page shows its own errors.
    }
  },

  setUnreadCount: (unreadCount) => set({ unreadCount: Math.max(0, unreadCount) }),
  decrement: () => set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),
}));

export const useUnreadCount = () => useNotificationStore((s) => s.unreadCount);
