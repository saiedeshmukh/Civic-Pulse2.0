import { MoreHorizontal } from "lucide-react";

function TopicSentiment() {
  const topics = [
    {
      name: "Public Transportation",
      positive: 28,
      negative: 23
    },
    {
      name: "Parks and Recreation",
      positive: 51,
      negative: 22
    },
    {
      name: "Waste Management",
      positive: 18,
      negative: 30
    },
    {
      name: "Environmental Issues",
      positive: 62,
      negative: 15
    },
    {
      name: "Pedestrian and Cycling Infrastructure",
      positive: 27,
      negative: 19
    }
  ];

  return (
    <div className="dashboard-card sentiment-card">
      <div className="card-header">
        <h3>Sentiment by Topic</h3>
        <button type="button" className="more-btn" aria-label="Topic options">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="sentiment-list">
        {topics.map((t) => (
          <div key={t.name} className="sentiment-item">
            <span className="topic-name">{t.name}</span>
            <div className="split-progress-track">
              {/* Positive Bar (Royal Blue) */}
              <div
                className="progress-segment positive-segment"
                style={{ width: `${t.positive}%` }}
              >
                <span>{t.positive}%</span>
              </div>

              {/* Negative Bar (Light Blue) */}
              <div
                className="progress-segment negative-segment"
                style={{ width: `${t.negative}%` }}
              >
                <span>{t.negative}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="sentiment-legend">
        <div className="legend-item">
          <span className="legend-dot dot-positive" />
          <span>Positive</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot dot-negative" />
          <span>Negative</span>
        </div>
      </div>
    </div>
  );
}

export default TopicSentiment;

