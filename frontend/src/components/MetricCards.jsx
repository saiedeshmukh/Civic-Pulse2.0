import { Users, Eye, RotateCw, ArrowUpRight } from "lucide-react";

function MetricCards({ totalIssues = 0, resolvedIssues = 0 }) {
  // Calculated resolution rate or default to 76%
  const resolutionRate =
    totalIssues > 0
      ? Math.round((resolvedIssues / totalIssues) * 100)
      : 76;

  const displayObservations =
    totalIssues > 0 ? `${totalIssues} reports` : "1.2m";

  return (
    <div className="metrics-row-grid">
      {/* 1. Users Card */}
      <div className="metric-card users-card">
        {/* Decorative Concentric Contour Lines */}
        <div className="contour-decoration top-right">
          <svg viewBox="0 0 100 100" fill="none">
            <circle cx="100" cy="0" r="35" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="55" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="75" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="95" stroke="#e2e8f0" strokeWidth="1.2" />
          </svg>
        </div>

        <div className="card-top-icon icon-blue">
          <Users size={18} />
        </div>

        <div className="metric-details">
          <h2>125k</h2>
          <span className="metric-label">Users</span>
        </div>

        <div className="metric-footer">
          <span className="trend-text">↑ 2.8% Weekly</span>
          <div className="trend-circle-btn">
            <ArrowUpRight size={14} />
          </div>
        </div>
      </div>

      {/* 2. Observations Card */}
      <div className="metric-card observations-card">
        <div className="card-top-icon icon-peach">
          <Eye size={18} />
        </div>

        <div className="metric-details">
          <h2>{displayObservations}</h2>
          <span className="metric-label">Observations</span>
        </div>

        <div className="metric-footer">
          <span className="trend-text">↑ 5.9% Daily</span>
          <div className="trend-circle-btn">
            <ArrowUpRight size={14} />
          </div>
        </div>
      </div>

      {/* 3. Retention / Resolution Card */}
      <div className="metric-card retention-card">
        {/* Decorative Concentric Contour Lines */}
        <div className="contour-decoration top-right">
          <svg viewBox="0 0 100 100" fill="none">
            <circle cx="100" cy="0" r="35" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="55" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="75" stroke="#e2e8f0" strokeWidth="1.2" />
            <circle cx="100" cy="0" r="95" stroke="#e2e8f0" strokeWidth="1.2" />
          </svg>
        </div>

        <div className="card-top-icon icon-green">
          <RotateCw size={18} />
        </div>

        <div className="metric-details">
          <h2>{resolutionRate}%</h2>
          <span className="metric-label">Retention</span>
        </div>

        <div className="metric-footer">
          <span className="trend-text">↑ 4.1% Monthly</span>
          <div className="trend-circle-btn">
            <ArrowUpRight size={14} />
          </div>
        </div>
      </div>

      {/* 4. Engagement Chart Card */}
      <div className="metric-card engagement-card">
        <div className="engagement-header">
          <h3>Engagement</h3>
        </div>

        <div className="engagement-chart-wrapper">
          {/* Y Axis labels */}
          <div className="chart-y-axis">
            <span>100k</span>
            <span>50k</span>
            <span>0</span>
          </div>

          {/* SVG Smooth Curve */}
          <div className="chart-svg-container">
            <svg
              viewBox="0 0 340 120"
              preserveAspectRatio="none"
              className="engagement-svg"
            >
              <defs>
                <linearGradient id="engagementFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Area fill */}
              <path
                d="M 10 105
                   C 35 90, 50 78, 70 70
                   C 95 62, 105 80, 130 55
                   C 155 35, 175 42, 200 65
                   C 225 88, 245 75, 270 45
                   C 295 20, 315 35, 330 38
                   L 330 115 L 10 115 Z"
                fill="url(#engagementFill)"
              />

              {/* Curve stroke */}
              <path
                d="M 10 105
                   C 35 90, 50 78, 70 70
                   C 95 62, 105 80, 130 55
                   C 155 35, 175 42, 200 65
                   C 225 88, 245 75, 270 45
                   C 295 20, 315 35, 330 38"
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                strokeLinecap="round"
              />

              {/* Data marker dots */}
              <circle cx="70" cy="70" r="3.5" fill="#3b82f6" />
              <circle cx="130" cy="55" r="3.5" fill="#3b82f6" />
              <circle cx="200" cy="65" r="3.5" fill="#3b82f6" />
              <circle cx="270" cy="45" r="3.5" fill="#3b82f6" />
              <circle cx="330" cy="38" r="3.5" fill="#3b82f6" />
            </svg>

            {/* X Axis Months */}
            <div className="chart-x-axis">
              <span>Apr</span>
              <span>Jun</span>
              <span>Jul</span>
              <span>Aug</span>
              <span>Sep</span>
              <span>Oct</span>
              <span>Nov</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MetricCards;

