import { useState } from 'react';
import { useAuth } from '@/shared/auth/useAuth';
import { getChildFees } from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { EmptyState, LoadError, Loading } from '@/shared/components';
import {
  BanknoteIcon, BuildingIcon, CheckIcon, CreditCardIcon, FileIcon, QrCodeIcon, RupeeIcon,
} from '@/shared/components/icons';
import { formatCurrency } from '@/shared/lib/format';
import { dayDate, shortDate } from '@/shared/lib/dateLabels';
import { FEE_STATUS, FEE_TONE, isFeeDue } from '../lib/fees';
import { ContactCard } from './RailCards';

// Payment happens at the centre only (no online payment in the MVP).
const WAYS_TO_PAY = [
  { icon: BanknoteIcon, title: 'Cash', text: 'At the front desk' },
  { icon: QrCodeIcon, title: 'UPI', text: 'Scan the QR at the front desk' },
  { icon: CreditCardIcon, title: 'Debit / credit card', text: 'All major cards' },
];

/** Everything still to pay, from any year (C5 `due`). Overdue is worked out by the server. */
// The fee's own detail (e.g. "2 therapies"), not the child's current therapies: a one-off fee
// such as an assessment is not for those.
function DueBanner({ due, centre }) {
  const { items, totalAmount, earliestDueDate } = due;
  // `isOverdue` is the server's; if it is left out, the items' own server-set status decides.
  const overdue = due.isOverdue ?? items.some((f) => f.status === FEE_STATUS.OVERDUE);
  const what = items.length === 1
    ? [items[0].description, items[0].detail].filter(Boolean).join(' · ')
    : `${items.length} items: ${items.map((f) => f.description).join(', ')}`;

  return (
    <section className={`fee-due ${overdue ? 'fee-due--overdue' : ''}`} aria-label="Payment due">
      <span className="fee-due__icon" aria-hidden="true"><RupeeIcon size={22} /></span>
      <div className="fee-due__text">
        <span className="fee-due__kicker">{overdue ? 'Overdue' : 'To pay'}</span>
        <strong>
          {totalAmount != null ? formatCurrency(totalAmount) : 'Payment due'}
          {earliestDueDate && ` ${overdue ? 'was due on' : 'due by'} ${dayDate(earliestDueDate)}`}
        </strong>
        <span>{what}</span>
      </div>
      <div className="fee-due__how">
        <strong><BuildingIcon size={14} /> Pay at the front desk</strong>
        <span>Cash, card or UPI at {centre?.name ?? 'your centre'}. Your receipt shows up here within a day.</span>
      </div>
    </section>
  );
}

export default function FeesTab({ child }) {
  const { user } = useAuth();
  const { centre } = child;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { status, data, error, reload } = useAsync(() => getChildFees(child.id, year), [user, child.id, year]);

  if (!data && status === 'loading') return <div className="mc-main"><Loading label="Loading fees…" /></div>;
  if (!data && status === 'error') return <div className="mc-main"><LoadError error={error} onRetry={reload} /></div>;

  const { due, items: rows, yearTotals, availableYears, monthlyPackagePerTherapy } = data;
  const shownYear = Number(data.year ?? year);
  // Every year with fees, plus the year on screen (it may have none), newest first. The picker shows
  // whenever there is another year to open, e.g. in January when all fees are from last year.
  const years = [...new Set([...availableYears.map(Number), shownYear])].sort((a, b) => b - a);
  // `due` is null when the server leaves it out: then neither the banner nor "all paid up" shows.
  const dueItems = due?.items ?? [];
  // Nothing billed yet: nothing due, nothing in the year shown, and no other year with fees.
  const noFees = dueItems.length === 0 && rows.length === 0 && years.length === 1;

  return (
    <>
      <div className="mc-main">
        {dueItems.length > 0 && <DueBanner due={due} centre={centre} />}
        {due && dueItems.length === 0 && !noFees && (
          <p className="cg-note cg-note--success"><CheckIcon size={16} /> You&apos;re all paid up. Thank you!</p>
        )}

        {noFees ? (
          <EmptyState icon={RupeeIcon} title="No fees yet">
            Fees and receipts show up here once your centre adds them.
          </EmptyState>
        ) : (
          <section className="cg-card fee-history">
            <header className="fee-history__head">
              <h2 className="cg-card__title">Payment history</h2>
              {years.length > 1 && (
                <select
                  className="filter-select"
                  value={shownYear}
                  onChange={(e) => setYear(Number(e.target.value))}
                  aria-label="Year"
                  disabled={status === 'loading'}
                >
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              )}
            </header>

            {status === 'error' && <LoadError error={error} onRetry={reload} />}
            {status !== 'error' && rows.length === 0 && <p className="mc-muted fee-history__empty">No fees in {shownYear}.</p>}
            {status !== 'error' && rows.length > 0 && (
              <div className="fee-table" role="table" aria-label={`Payment history ${shownYear}`}>
                <div className="fee-row fee-row--head" role="row">
                  <span role="columnheader">Item</span>
                  <span role="columnheader">Due / paid</span>
                  <span role="columnheader" className="fee-row__amount">Amount</span>
                  <span role="columnheader">Status</span>
                  <span role="columnheader">Receipt</span>
                </div>
                {rows.map((f) => {
                  const open = isFeeDue(f);
                  const late = f.status === FEE_STATUS.OVERDUE;
                  return (
                    <div key={f.id} className={`fee-row ${open ? 'fee-row--due' : ''}`} role="row">
                      <span role="cell" className="fee-row__item">
                        <strong>{f.description}</strong>
                        {f.detail && <small>{f.detail}</small>}
                      </span>
                      <span role="cell" className={`fee-row__date ${open ? 'fee-row__date--due' : ''} ${late ? 'fee-row__date--late' : ''}`}>
                        {open || !f.paidOn ? `Due ${shortDate(f.dueDate)}` : `Paid ${shortDate(f.paidOn)}`}
                      </span>
                      <span role="cell" className="fee-row__amount">{formatCurrency(f.amount)}</span>
                      <span role="cell" className="fee-row__status">
                        <span className={`pill pill--${FEE_TONE[f.status] ?? 'neutral'}`}>{f.status}</span>
                      </span>
                      <span role="cell" className="fee-row__receipt">
                        {f.receiptNo ? <><FileIcon size={14} /> {f.receiptNo}</> : <small>After payment</small>}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      <aside className="mc-rail" aria-label="Summary">
        <section className="cg-card">
          <h2 className="cg-card__title">{shownYear === thisYear ? `${shownYear} so far` : shownYear}</h2>
          {yearTotals && (
            <div className="mc-stats mc-stats--2">
              <div className="mc-stat mc-stat--success"><strong>{formatCurrency(yearTotals.paid ?? 0)}</strong><span>Paid</span></div>
              <div className="mc-stat mc-stat--warning"><strong>{formatCurrency(yearTotals.pending ?? 0)}</strong><span>Unpaid</span></div>
            </div>
          )}
          {child.therapies.length > 0 && monthlyPackagePerTherapy != null && (
            <p className="mc-muted mc-small">Monthly package: {formatCurrency(monthlyPackagePerTherapy)} per therapy</p>
          )}
        </section>

        <section className="cg-card">
          <h2 className="cg-card__title">Ways to pay</h2>
          <ul className="mc-ways">
            {WAYS_TO_PAY.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="mc-tile mc-tile--sm tone--speech"><Icon size={16} /></span>
                <span><strong>{title}</strong><small>{text}</small></span>
              </li>
            ))}
          </ul>
        </section>

        <ContactCard centre={centre} question="Questions about a fee?" />
      </aside>
    </>
  );
}
