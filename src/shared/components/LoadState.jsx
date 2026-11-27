import Button from './Button';
import EmptyState from './EmptyState';
import { AlertIcon } from './icons';

/** Spinner for a page or card while its data loads. */
export function Loading({ label = 'Loading…', compact = false }) {
  return (
    <div className={`load-state ${compact ? 'load-state--compact' : ''}`} role="status">
      <span className="app-loading__spinner" aria-hidden="true" /> {label}
    </div>
  );
}

/** "Couldn't load" block with the server's message and a Try again button. */
export function LoadError({ error, onRetry, title = "We couldn't load this" }) {
  return (
    <EmptyState
      icon={AlertIcon}
      title={title}
      action={onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    >
      {error?.message || 'Something went wrong. Please try again.'}
    </EmptyState>
  );
}

/** Small inline error for a card in the side column. */
export function CardError({ error, onRetry }) {
  return (
    <p className="cg-note cg-note--danger" role="alert">
      <AlertIcon size={14} />
      <span>{error?.message || "Couldn't load this."}</span>
      {onRetry && <button type="button" className="cg-note__action" onClick={onRetry}>Retry</button>}
    </p>
  );
}
