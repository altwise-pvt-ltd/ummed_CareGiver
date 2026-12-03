import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import ummeedLogo from '@/assets/images/ummeed-logo.png';
import { useAuth } from '@/shared/auth/useAuth';
import { ROLE_LABELS } from '@/shared/constants/roles';
import { SEARCH_MAX_LENGTH } from '@/shared/constants/features';
import { initials } from '@/shared/lib/format';
import { ErrorBoundary } from '@/shared/components';
import { ChevronDownIcon, LogoutIcon, SearchIcon, XIcon } from '@/shared/components/icons';
import { BADGE_REFRESH_MS, useNotificationStore, useUnreadCount } from '@/features/notifications';
import { NAV } from './nav';

// Avatar in the top bar; opens a small menu with Logout. Parents sign in with a code, so there is no password.
function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const [leaving, setLeaving] = useState(false);
  const [logoutError, setLogoutError] = useState(null);

  const handleLogout = async () => {
    if (leaving) return;
    setLeaving(true);
    setLogoutError(null);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError("Couldn't sign you out. Check your connection and try again.");
      setLeaving(false);
    }
  };

  return (
    <div className="cg-user" ref={ref}>
      <button
        type="button"
        className="cg-user__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="cg-avatar">{initials(user.name)}</span>
        <ChevronDownIcon size={16} className={`cg-user__chevron ${open ? 'cg-user__chevron--open' : ''}`} />
      </button>
      {open && (
        <div className="cg-user__menu" role="menu">
          <div className="cg-user__who">
            <strong>{user.name}</strong>
            <small>{ROLE_LABELS[user.role]}</small>
          </div>
          <button
            type="button"
            className="cg-user__item cg-user__item--danger"
            role="menuitem"
            onClick={handleLogout}
            disabled={leaving}
          >
            <LogoutIcon size={16} /> {leaving ? 'Signing out…' : 'Logout'}
          </button>
          {logoutError && <p className="form-error cg-user__error" role="alert">{logoutError}</p>}
        </div>
      )}
    </div>
  );
}

/** Search box: searches the feed (title, summary, topics) via /feed?q=… */
function SearchForm({ className, autoFocus, onDone }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [query, setQuery] = useState((params.get('q') ?? '').slice(0, SEARCH_MAX_LENGTH));

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim().slice(0, SEARCH_MAX_LENGTH);
    navigate(q ? `/feed?q=${encodeURIComponent(q)}` : '/feed');
    onDone?.();
  };

  return (
    <form role="search" className={`cg-search ${className}`} onSubmit={handleSubmit}>
      <SearchIcon size={16} className="cg-search__icon" />
      <input
        type="search"
        className="cg-search__input"
        placeholder="Search articles…"
        aria-label="Search articles"
        maxLength={SEARCH_MAX_LENGTH}
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
}

function NavBadge({ count }) {
  if (!count) return null;
  return (
    <span className="cg-badge">
      {count > 9 ? '9+' : count}
      <span className="sr-only"> unread</span>
    </span>
  );
}

/**
 * Shell of the parent app. Web: logo, portal name, tabs and search in one top bar.
 * Tablet (< 1024px): compact top bar with a search button. Mobile (< 600px): slim header
 * plus a bottom tab bar. One NAV list drives both, and CSS picks which one shows.
 */
export default function CaregiverLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const searchQuery = params.get('q') ?? '';
  const loadNotifications = useNotificationStore((s) => s.load);
  const unread = useUnreadCount();
  const [searchOpen, setSearchOpen] = useState(false);

  // Unread badge: read now, when the parent comes back to the tab, and every few minutes while it's on screen.
  useEffect(() => {
    loadNotifications(user);
    const refresh = () => {
      if (document.visibilityState === 'visible') loadNotifications(user);
    };
    const timer = setInterval(refresh, BADGE_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [user, loadNotifications]);

  // Each page starts at the top, like a normal page load.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  const badgeFor = (to) => (to === 'notifications' ? unread : 0);

  return (
    <div className="cg-shell">
      <header className="cg-top">
        <div className="cg-top__inner">
          <Link to="/" className="cg-brand" aria-label="Ummeed Parent Community, home">
            <img src={ummeedLogo} alt="" className="cg-brand__logo" />
            <span className="cg-brand__divider" aria-hidden="true" />
            <span className="cg-brand__name">Parent Community</span>
          </Link>

          <nav className="cg-tabs" aria-label="Main">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={`/${to}`} className={({ isActive }) => `cg-tab ${isActive ? 'cg-tab--active' : ''}`}>
                <Icon size={18} />
                {label}
                <NavBadge count={badgeFor(to)} />
              </NavLink>
            ))}
          </nav>

          {/* Keyed by the search too, so the box follows the URL when a search is cleared. */}
          <SearchForm className="cg-search--inline" key={`inline-${pathname}?${searchQuery}`} />
          <button
            type="button"
            className="cg-search-toggle"
            aria-label={searchOpen ? 'Close search' : 'Search articles'}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            {searchOpen ? <XIcon size={18} /> : <SearchIcon size={18} />}
          </button>

          <UserMenu />
        </div>
        {searchOpen && (
          <div className="cg-searchbar">
            <SearchForm className="cg-search--bar" autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        )}
      </header>

      <main className="cg-main">
        {/* A page that fails to draw shows a message here; the nav stays, and moving to another page retries. */}
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <nav className="cg-tabbar" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={`/${to}`}
            className={({ isActive }) => `cg-tabbar__item ${isActive ? 'cg-tabbar__item--active' : ''}`}
          >
            <span className="cg-tabbar__icon">
              <Icon size={20} />
              <NavBadge count={badgeFor(to)} />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
