import React from 'react';
import { trackEvent } from '../core/analytics';

interface Props {
  children: React.ReactNode;
  scope?: 'app' | 'map';
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    trackEvent('runtime_error', {
      source: this.props.scope || 'app',
      message: (error?.message || 'Render error').slice(0, 140)
    });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isMap = this.props.scope === 'map';
    return (
      <div
        role="alert"
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '100%',
          minHeight: isMap ? 320 : '100vh',
          padding: 24,
          textAlign: 'center',
          background: 'var(--bg-canvas, #f8fafc)',
          color: 'var(--ink-primary, #0f172a)'
        }}
      >
        <div
          style={{
            maxWidth: 400,
            padding: 20,
            borderRadius: 16,
            border: '1px solid var(--border-subtle, #e2e8f0)',
            background: 'var(--bg-panel, #ffffff)',
            boxShadow: '0 10px 28px rgba(15,23,42,0.08)'
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 6 }}>
            {isMap ? 'Mapa 3D napotkała chwilowy problem' : 'Coś poszło nie tak'}
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--ink-secondary, #475569)' }}>
            {isMap
              ? 'Twoja lista obiektów i filtry po lewej nadal działają. Możesz też odświeżyć widok.'
              : 'Odśwież stronę, aby przywrócić pełny widok MoveToday.pl.'}
          </p>
          <button
            type="button"
            className="pill-btn accent"
            onClick={() => window.location.reload()}
          >
            Odśwież stronę
          </button>
        </div>
      </div>
    );
  }
}
