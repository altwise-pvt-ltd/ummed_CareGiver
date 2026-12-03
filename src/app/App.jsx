// Layout styles first, so feature styles can build on them.
import './layout/caregiver.css';
import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useAuth } from '@/shared/auth/useAuth';
import { LoginPage } from '@/features/auth';
import { FeedPage, PostPage } from '@/features/feed';
import { MyChildPage } from '@/features/my-child';
import { NotificationsPage } from '@/features/notifications';
import CaregiverLayout from './layout/CaregiverLayout';

// Signed-in pages only: anyone else goes to the login page, which brings them back here after sign-in.
function RequireParent() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: `${pathname}${search}${hash}` }} />;
}

/** Parent app. Restores the session from the refresh cookie, then lands on the feed. */
export default function App() {
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    useAuthStore.getState().restore();
  }, []);

  if (status === 'checking') {
    return (
      <div className="app-loading" role="status">
        <span className="app-loading__spinner" aria-hidden="true" /> Loading…
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireParent />}>
        <Route element={<CaregiverLayout />}>
          <Route index element={<Navigate to="/feed" replace />} />
          <Route path="feed" element={<FeedPage />} />
          <Route path="feed/:postId" element={<PostPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="my-child/*" element={<MyChildPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
