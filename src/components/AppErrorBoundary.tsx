import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

/* A lazy chunk can disappear under an open tab: every deploy replaces the
 * hashed files, so a visitor who opened the site before it and clicks a case
 * after it gets a failed dynamic import. One reload fetches the new build.
 * The timestamp guard stops a reload loop when the network is really down. */
const RELOAD_KEY = 'linfeng-chunk-reload';
const RELOAD_GUARD_MS = 10_000;

export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Unable to preload CSS/i.test(message);
}

export function reloadOnceForNewBuild() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_GUARD_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; /* storage blocked: no guard, so do not risk a loop */
  }
  window.location.reload();
  return true;
}

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (isChunkLoadError(error) && reloadOnceForNewBuild()) return;
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const en = window.location.pathname.startsWith('/en');
    return (
      <main
        id="main-content"
        className="font-sans-body"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: 24,
          background: '#141413',
          color: '#F2EDE4',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6 }}>
          {en ? 'This page failed to load.' : '页面加载失败。'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '10px 22px',
            borderRadius: 999,
            border: 'none',
            background: '#F2EDE4',
            color: '#1C1C1C',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          {en ? 'Reload' : '重新加载'}
        </button>
      </main>
    );
  }
}
