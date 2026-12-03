import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { useMyChildren } from '@/shared/store/childrenStore';
import { EmptyState, LoadError, Loading } from '@/shared/components';
import { AlertIcon, ChildIcon } from '@/shared/components/icons';
import ChildBand from '../components/ChildBand';
import MyChildTabs from '../components/MyChildTabs';
import SessionReportsTab from '../components/SessionReportsTab';
import ChildReportsTab from '../components/ChildReportsTab';
import GoalsTab from '../components/GoalsTab';
import HomeProgramTab from '../components/HomeProgramTab';
import FeesTab from '../components/FeesTab';
import { MY_CHILD_PATH } from '../paths';
import '../myChild.css';

// Title word under the child's name for each tab, matching the tab labels: "Aarav's session reports", ...
const NOUN = {
  '': 'session reports', reports: 'child reports', goals: 'goals', 'home-program': 'home program', fees: 'fees',
};

/**
 * My Child: session reports, child reports, goals, home program and fees for one child.
 * A parent with several children switches with ?child=<id>; the first child is the default.
 * A ?child= that isn't one of theirs (an old link, a child no longer linked) also shows the first
 * child, with a note saying so, so the parent never reads a sibling's records as the one asked for.
 */
export default function MyChildPage() {
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const { children, status, error, reload } = useMyChildren();
  const asked = params.get('child');
  const found = children.find((c) => c.id === asked);
  const child = found ?? children[0];
  const unknownChild = Boolean(asked) && !found && status !== 'loading';

  if (!child && status === 'loading') {
    return <div className="cg-container cg-page"><Loading label="Loading your child's details…" /></div>;
  }
  if (!child && status === 'error') {
    return <div className="cg-container cg-page"><LoadError error={error} onRetry={reload} /></div>;
  }
  if (!child) {
    return (
      <div className="cg-container cg-page">
        <EmptyState icon={ChildIcon} title="No child linked to your account yet">
          Your centre links your child to this account after registration. Please ask at the front desk.
        </EmptyState>
      </div>
    );
  }

  const section = pathname.slice(MY_CHILD_PATH.length).split('/')[1] ?? '';
  const search = children.length > 1 ? `?child=${child.id}` : '';
  // Tab counts come with the child (C1), so the tabs don't each need a request.
  const counts = {
    sessions: child.counts.sessionReports,
    reports: child.counts.childReports,
    goals: child.counts.goals,
    homeGoals: child.counts.homeGoals,
    feeDue: child.glance.feesDue?.count > 0,
  };

  return (
    <>
      <ChildBand
        child={child}
        siblings={children}
        noun={NOUN[section] ?? 'records'}
        onSwitch={(id) => setParams({ child: id })}
      />

      {unknownChild && (
        <div className="cg-container mc-unknown-child">
          <p className="cg-note cg-note--warning" role="status">
            <AlertIcon size={16} />
            <span>That link was for a child who isn&apos;t on your account. Showing {child.name}&apos;s records.</span>
          </p>
        </div>
      )}

      {/* key: a different child starts with fresh filters and paging */}
      <div className="cg-container mc-body" key={child.id}>
        <MyChildTabs search={search} counts={counts} />
        <Routes>
          <Route index element={<SessionReportsTab child={child} />} />
          <Route path="reports" element={<ChildReportsTab child={child} />} />
          <Route path="goals" element={<GoalsTab child={child} />} />
          <Route path="home-program" element={<HomeProgramTab child={child} />} />
          <Route path="fees" element={<FeesTab child={child} />} />
          <Route path="*" element={<Navigate to={`${MY_CHILD_PATH}${search}`} replace />} />
        </Routes>
      </div>
    </>
  );
}
