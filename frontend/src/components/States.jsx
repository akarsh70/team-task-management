// Small presentational helpers for loading / error / empty states, reused
// across pages so every data view handles all three.
export function Loading({ label = 'Loading…' }) {
  return <div className="center muted" role="status">{label}</div>;
}

export function ErrorState({ error, onRetry }) {
  const message = error?.response?.data?.error?.message || error?.message || 'Failed to load';
  return (
    <div className="center">
      <div>
        <p className="error" role="alert">{message}</p>
        {onRetry && <button className="secondary" onClick={onRetry}>Retry</button>}
      </div>
    </div>
  );
}

export function Empty({ children }) {
  return <div className="center muted">{children}</div>;
}
