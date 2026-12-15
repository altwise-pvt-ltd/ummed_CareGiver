import { NavLink } from 'react-router-dom';
import { MY_CHILD_PATH } from '../paths';

// "Goals · 3". A count the API left out shows no number, rather than a made-up 0.
const withCount = (label, n) => (typeof n === 'number' ? `${label} · ${n}` : label);

/** Section tabs. `search` keeps the chosen child (?child=) when moving between tabs. */
export default function MyChildTabs({ search, counts }) {
  const tabs = [
    { to: '', label: withCount('Session reports', counts.sessions) },
    { to: 'reports', label: withCount('Child reports', counts.reports) },
    { to: 'goals', label: withCount('Goals', counts.goals) },
    { to: 'home-program', label: withCount('Home program', counts.homeGoals) },
    { to: 'fees', label: 'Fees', dot: counts.feeDue },
  ];

  return (
    <nav className="mc-tabs" aria-label="My child sections">
      {tabs.map(({ to, label, dot }) => (
        <NavLink
          key={to || 'sessions'}
          end
          to={{ pathname: to ? `${MY_CHILD_PATH}/${to}` : MY_CHILD_PATH, search }}
          className={({ isActive }) => `mc-tabs__item ${isActive ? 'mc-tabs__item--active' : ''}`}
        >
          {label}
          {dot && (
            <>
              <span className="mc-tabs__dot" aria-hidden="true" />
              <span className="sr-only">(payment due)</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
