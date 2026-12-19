export function SkeletonStats({ count = 4 }) {
  return (
    <div className="stats-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="stat-card skeleton-card">
          <div className="skeleton skeleton-line w-40" />
          <div className="skeleton skeleton-value" />
          <div className="skeleton skeleton-line w-60" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 4 }) {
  return (
    <div className="row-list">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="row-item skeleton-row">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="skeleton skeleton-line w-60" />
            <div className="skeleton skeleton-line w-40" />
          </div>
          <div className="skeleton skeleton-pill" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCardGrid({ count = 6 }) {
  return (
    <div className="issue-card-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="issue-item-card skeleton-card">
          <div className="issue-item-body">
            <div className="skeleton skeleton-line w-40" />
            <div className="skeleton skeleton-line w-80" />
            <div className="skeleton skeleton-line w-100" />
            <div className="skeleton skeleton-line w-60" />
          </div>
        </div>
      ))}
    </div>
  );
}
