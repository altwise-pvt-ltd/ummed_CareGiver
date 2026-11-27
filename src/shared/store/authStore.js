import { create } from 'zustand';
import { authApi } from '@/shared/api/authApi';
import { setAuthHandlers } from '@/shared/api/client';
import { caregivers } from '@/shared/api/caregiverMockData';
import { ROLES } from '@/shared/constants/roles';

// Signed-in parent and access token. Kept in memory only (never in browser storage).
// After a page reload the session comes back from the HttpOnly refresh cookie.

let refreshing = null;

// Dev builds only: the demo parent signs in against mock data with their mock mobile and
// code 1234. Nothing is sent to the API and no token is issued, so a full page reload signs
// them out. Vite strips this from production builds.
const DEMO_CODE = '1234';
const demoParent = (mobile) => (import.meta.env.DEV ? caregivers.find((c) => c.mobile === mobile) : null);

// The refresh cookie is shared with the staff app (same API), so a session restored here can
// belong to a staff member. Only Caregiver sessions are used.
function toParent(apiUser) {
  if (!apiUser?.roles?.includes('Caregiver')) return null;
  return { id: String(apiUser.userId), name: apiUser.fullName, role: ROLES.CAREGIVER };
}

function applySession(res) {
  const user = toParent(res.user);
  if (!user) throw new Error('This app is for parents. Staff members sign in on the staff portal.');
  useAuthStore.setState({ user, accessToken: res.accessToken });
  return user;
}

// One renewal at a time, shared by every caller (a burst of 401s, or React StrictMode).
function refreshSession() {
  if (!refreshing) {
    refreshing = authApi
      .refresh()
      .then((res) => {
        applySession(res);
        return true;
      })
      .catch(() => {
        useAuthStore.setState({ user: null, accessToken: null });
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export const useAuthStore = create((set, get) => ({
  status: 'checking', // 'checking' until the first session check on page load is done, then 'ready'
  user: null,
  accessToken: null,

  /** Step 1: send a code to the mobile. Returns { expiresInSeconds, resendAfterSeconds }. */
  sendCode: async (mobile) => {
    if (demoParent(mobile)) return { expiresInSeconds: 300, resendAfterSeconds: 30 };
    return authApi.sendOtp(mobile);
  },

  /** Step 2: check the code and sign in. */
  verifyCode: async (mobile, code) => {
    const demo = demoParent(mobile);
    if (demo) {
      if (code !== DEMO_CODE) throw Object.assign(new Error('Wrong code'), { status: 401 });
      const user = { id: demo.id, name: demo.name, role: ROLES.CAREGIVER, isDemo: true };
      set({ user, accessToken: null });
      return user;
    }
    return applySession(await authApi.verifyOtp(mobile, code));
  },

  restore: async () => {
    if (get().status !== 'checking') return;
    await refreshSession();
    set({ status: 'ready' });
  },

  logout: async () => {
    const wasDemo = get().user?.isDemo;
    set({ user: null, accessToken: null });
    if (!wasDemo) await authApi.logout().catch(() => {});
  },
}));

setAuthHandlers({
  getToken: () => useAuthStore.getState().accessToken,
  refresh: refreshSession,
});
