import { Component } from 'react';

// Catches unexpected render errors so users see a message instead of a blank page.
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
        <h1 className="text-2xl font-extrabold">Something went wrong</h1>
        <p className="max-w-md text-sm text-gray-600">An unexpected error occurred. Reloading usually fixes it.</p>
        <button className="btn-primary" onClick={() => window.location.assign('/')}>Reload LW Mart</button>
      </div>
    );
  }
}
