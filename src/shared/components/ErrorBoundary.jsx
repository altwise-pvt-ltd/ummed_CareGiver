import { Component } from 'react';
import Button from './Button';
import EmptyState from './EmptyState';
import { AlertIcon } from './icons';

/**
 * Catches an error while drawing the pages below it and shows a friendly message instead of a
 * blank screen. When `resetKey` changes (the layout passes the path, so moving to another page
 * counts), it tries drawing them again.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Page failed to render:', error, info.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.reset();
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="cg-container cg-page">
        <EmptyState
          icon={AlertIcon}
          title="Something went wrong on this page"
          action={(
            <div className="empty-state__actions">
              <Button size="sm" onClick={this.reset}>Try again</Button>
              <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload</Button>
            </div>
          )}
        >
          Please try again. If it keeps happening, call your centre and tell them which page it was.
        </EmptyState>
      </div>
    );
  }
}
