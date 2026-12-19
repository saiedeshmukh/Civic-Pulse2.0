"use client";

export function AnimatedBarList({ items = [], labelKey = "label", valueKey = "count", emptyText = "No data yet." }) {
  if (!items.length) {
    return <p className="field-hint">{emptyText}</p>;
  }
  const max = Math.max(...items.map((item) => item[valueKey] || 0), 1);

  return (
    <div className="chart-bar-list">
      {items.map((item, idx) => {
        const value = item[valueKey] || 0;
        const pct = Math.round((value / max) * 100);
        return (
          <div key={item[labelKey] || idx} className="chart-bar-row">
            <div className="chart-bar-head">
              <span className="chart-bar-label">{item[labelKey]}</span>
              <strong className="chart-bar-val">{value}</strong>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill animated-fill"
                style={{
                  width: `${pct}%`,
                  animationDelay: `${idx * 60}ms`
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutMetric({ value = 0, total = 100, label = "Resolved", sublabel = "" }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const r = 44;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="donut-widget">
      <div className="donut-ring">
        <svg viewBox="0 0 112 112" className="donut-svg">
          <circle cx="56" cy="56" r={r} className="donut-track" />
          <circle
            cx="56"
            cy="56"
            r={r}
            className="donut-progress"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform="rotate(-90 56 56)"
          />
        </svg>
        <div className="donut-center">
          <strong>{pct}%</strong>
          <span>{label}</span>
        </div>
      </div>
      {sublabel && <p className="donut-sub">{sublabel}</p>}
    </div>
  );
}
