"use client";

const DEFAULT_BAR_TONES = ["primary", "violet", "blue", "teal", "amber"];

const STATUS_TONE_MAP = {
  Pending: "amber",
  "Under Review": "violet",
  Assigned: "blue",
  "In Progress": "primary",
  Resolved: "emerald",
  Rejected: "danger"
};

export function AnimatedBarList({
  items = [],
  labelKey = "label",
  valueKey = "count",
  emptyText = "No data yet.",
  colorByStatus = false,
  showPercentage = true
}) {
  if (!items.length) {
    return <p className="field-hint">{emptyText}</p>;
  }

  const total = items.reduce((sum, item) => sum + (item[valueKey] || 0), 0) || 1;
  const max = Math.max(...items.map((item) => item[valueKey] || 0), 1);

  return (
    <div className="chart-bar-list">
      {items.map((item, idx) => {
        const label = item[labelKey];
        const value = item[valueKey] || 0;
        const barWidth = Math.max(value > 0 ? 6 : 0, Math.round((value / max) * 100));
        const share = Math.round((value / total) * 100);
        const tone = colorByStatus
          ? STATUS_TONE_MAP[label] || "primary"
          : DEFAULT_BAR_TONES[idx % DEFAULT_BAR_TONES.length];

        return (
          <div key={label || idx} className="chart-bar-row">
            <div className="chart-bar-head">
              <span className="chart-bar-label">
                <span className={`chart-dot tone-${tone}`} aria-hidden="true" />
                {label}
              </span>
              <span className="chart-bar-metrics">
                <strong className="chart-bar-val">{value}</strong>
                {showPercentage && <span className="chart-bar-pct">{share}%</span>}
              </span>
            </div>
            <div className="bar-track">
              <div
                className={`bar-fill animated-fill tone-${tone}`}
                style={{
                  width: `${barWidth}%`,
                  animationDelay: `${idx * 65}ms`
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutMetric({
  value = 0,
  total = 100,
  label = "Resolved",
  sublabel = "",
  breakdown = null
}) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="donut-widget">
      <div className="donut-ring">
        <svg viewBox="0 0 120 120" className="donut-svg">
          <circle cx="60" cy="60" r={r} className="donut-track" />
          <circle
            cx="60"
            cy="60"
            r={r}
            className="donut-progress"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div className="donut-center">
          <strong>{pct}%</strong>
          <span>{label}</span>
        </div>
      </div>
      {sublabel && <p className="donut-sub">{sublabel}</p>}
      {Array.isArray(breakdown) && breakdown.length > 0 && (
        <div className="donut-breakdown">
          {breakdown.map((b) => (
            <div key={b.label} className="donut-breakdown-item">
              <span className="donut-breakdown-label">
                <span className={`chart-dot tone-${b.tone || "primary"}`} aria-hidden="true" />
                {b.label}
              </span>
              <strong>{b.value}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
