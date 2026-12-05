import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) { console.error('UI crash:', error, info.componentStack); }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="screen-center">
        <h1>Something went wrong</h1>
        <p className="muted">Please reload the page to continue.</p>
        <button type="button" className="btn btn--primary btn--md" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
