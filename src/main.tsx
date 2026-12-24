import { Component, type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/theme.css';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-lg px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold m-0">Something went wrong</h1>
          <p className="text-sm text-[var(--fg-muted)] m-0">
            Reloading the page restores your saved study progress safely.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] rounded-full bg-[var(--brand)] px-6 text-sm font-bold text-white cursor-pointer"
          >
            Reload App
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
