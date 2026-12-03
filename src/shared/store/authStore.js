import { create } from 'zustand';
import { authApi } from '@/shared/api/authApi';
import { setAuthHandlers } from '@/shared/api/client';
import { ROLES } from '@/shared/constants/roles';

// Signed-in parent and access token. Kept in memory only (never in browser storage).
// After a page reload the session comes back from the HttpOnly refresh cookie.

let refreshing = null;
// Bumped on sign-out, so a renewal that was already on its way can't sign the parent back in.
let generation = 0;

// The network or the server failed, not the session: the refresh cookie may still be good.
const isTemporary = (err) => err?.status === 0 || err?.status === 429 || err?.status >= 500;

// Dev builds only: the demo parent signs in against mock data with their mock mobile and
// code 1234. Nothing is sent to the API and no token is issued, so a full page reload signs
// them out. The mock data is imported on demand behind import.meta.env.DEV, which production
// builds replace with false, so it is left out of the production bundle.
const DEMO_CODE = '1234';
async function demoParent(mobile) {
  if (!import.meta.env.DEV) return null;
  const { caregivers } = await import('@/shared/api/caregiverMockData');
  return caregivers.find((c) => c.mobile === mobile) ?? null;
}

// The refresh cookie is shared with the staff app (same API), so a session restored here can
// belong to a staff member. Only Caregiver sessions are used.
function toParent(apiUser) {
  if (!apiUser?.roles?.includes('Caregiver')) return null;
  // Screens call string methods on `name` (initials, first name), so it is never empty.
  const name = typeof apiUser.fullName === 'string' && apiUser.fullName.trim() ? apiUser.fullName.trim() : 'Parent';
  return { id: String(apiUser.userId), name, role: ROLES.CAREGIVER };
}

function applySession(res) {
  const next = toParent(res.user);
  if (!next) throw new Error('This app is for parents. Staff members sign in on the staff portal.');
  // A renewed token for the same parent keeps the same user object: pages reload their data
  // whenever `user` changes, which would reset lists and drop "Show more" mid-request.
  const prev = useAuthStore.getState().user;
  const user = prev && !prev.isDemo && prev.id === next.id && prev.name === next.name ? prev : next;
  useAuthStore.setState({ user, accessToken: res.accessToken });
  return user;
}

// One renewal at a time, shared by every caller (a burst of 401s, or React StrictMode).
// A refused session signs the parent out. A network or server failure keeps them signed in:
// the request that needed the renewal fails and can be retried, with no new SMS code needed.
function refreshSession() {
  if (!refreshing) {
    const started = generation;
    refreshing = authApi
      .refresh()
      .then((res) => {
        if (started !== generation) return false;
        applySession(res);
        return true;
      })
      .catch((err) => {
        if (started === generation && !isTemporary(err)) useAuthStore.setState({ user: null, accessToken: null });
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
    if (await demoParent(mobile)) return { expiresInSeconds: 300, resendAfterSeconds: 30 };
    return authApi.sendOtp(mobile);
  },

  /** Step 2: check the code and sign in. */
  verifyCode: async (mobile, code) => {
    const demo = await demoParent(mobile);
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

  /**
   * Signs out on the server first: only the server can clear the HttpOnly refresh cookie, and
   * a cookie left behind would sign this parent back in on the next visit (a shared phone).
   * Throws if the server can't be reached; the parent stays signed in and can try again.
   */
  logout: async () => {
    if (!get().user?.isDemo) {
      await refreshing; // a renewal in flight may replace the cookie; sign out the new one
      await authApi.logout().catch((err) => {
        if (err?.status !== 401) throw err; // 401: the session had already ended
      });
    }
    generation += 1;
    set({ user: null, accessToken: null });
  },
}));

setAuthHandlers({
  getToken: () => useAuthStore.getState().accessToken,
  refresh: refreshSession,
});
