import { useState } from 'react';
import { useAuth } from '@/shared/auth/useAuth';
import { downloadChildReport, getChildReports, isPdfNotReady } from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { Button, EmptyState, LoadError, Loading } from '@/shared/components';
import { AlertIcon, DownloadIcon, FileIcon, LockIcon, RefreshIcon } from '@/shared/components/icons';
import { shortDate } from '@/shared/lib/dateLabels';
import { toneClass } from '@/shared/lib/therapy';
import { ContactCard, NextReviewCard } from './RailCards';

function ReportCard({ report: r, childId }) {
  const { user } = useAuth();
  const [download, setDownload] = useState('idle'); // idle | loading | failed | not_ready

  const handleDownload = async () => {
    setDownload('loading');
    try {
      await downloadChildReport(user, childId, r);
      setDownload('idle');
    } catch (err) {
      setDownload(isPdfNotReady(err) ? 'not_ready' : 'failed');
    }
  };

  return (
    <li className={`cr-card ${toneClass(r.therapy)}`}>
      <div className="cr-card__head">
        <span className="mc-tile"><FileIcon size={18} /></span>
        <div className="cr-card__who">
          <h3>{r.title}</h3>
          <small>{[`Shared ${shortDate(r.sharedOn)}`, `Version ${r.version}`, r.sharedByName].filter(Boolean).join(' · ')}</small>
        </div>
        <Button variant="secondary" size="sm" className="mc-btn-icon" onClick={handleDownload} disabled={download === 'loading'}>
          <DownloadIcon size={15} /> {download === 'loading' ? 'Preparing…' : 'PDF'}
        </Button>
      </div>

      {r.updating && (
        <p className="cg-note cg-note--info">
          <RefreshIcon size={16} />
          <span>
            You&apos;re viewing version {r.version}. The care team is preparing an update, and we&apos;ll let you know when it&apos;s shared.
          </span>
        </p>
      )}

      {r.summary && <p className="cr-card__summary">{r.summary}</p>}

      {(download === 'failed' || download === 'not_ready') && (
        <p className="cg-note cg-note--danger" role="alert">
          <AlertIcon size={16} />
          <span>
            {download === 'not_ready'
              ? "The PDF is still being prepared. Please try again in a few minutes."
              : "The PDF couldn't be downloaded. You can still read the report here."}
          </span>
          <button type="button" className="cg-note__action" onClick={handleDownload}>Retry</button>
        </p>
      )}
    </li>
  );
}

export default function ChildReportsTab({ child }) {
  const { user } = useAuth();
  const { centre } = child;
  const { status, data, error, reload } = useAsync(() => getChildReports(user, child.id), [user, child.id]);
  const reports = data ?? [];

  return (
    <>
      <div className="mc-main">
        {!data && status === 'loading' && <Loading label="Loading reports…" />}
        {!data && status === 'error' && <LoadError error={error} onRetry={reload} />}
        {data && reports.length > 0 && (
          <ul className="cr-list">
            {reports.map((r) => <ReportCard key={r.id} report={r} childId={child.id} />)}
          </ul>
        )}
        {data && reports.length === 0 && (
          <EmptyState icon={FileIcon} title="No child reports yet">
            Assessment and review reports appear here once the care team shares them with you.
          </EmptyState>
        )}
      </div>

      <aside className="mc-rail" aria-label="Summary">
        <section className="cg-card">
          <h2 className="cg-card__title"><LockIcon size={18} /> About these reports</h2>
          <p className="mc-muted">
            The care team shares a report after each assessment and review. Shared reports are locked: any change
            comes as a new version, and you&apos;ll be told when it&apos;s ready.
          </p>
        </section>
        <NextReviewCard review={child.nextReview} />
        <ContactCard centre={centre} question="Question about a report?" />
      </aside>
    </>
  );
}
