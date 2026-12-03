import { useAuthStore } from '@/shared/store/authStore';

// Current parent and auth actions, backed by the Zustand auth store.
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const sendCode = useAuthStore((s) => s.sendCode);
  const verifyCode = useAuthStore((s) => s.verifyCode);
  const logout = useAuthStore((s) => s.logout);
  return { user, sendCode, verifyCode, logout };
}
