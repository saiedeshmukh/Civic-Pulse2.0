import { useState } from "react";
import { ChevronDown } from "lucide-react";

function SurveyCard({ onOpenSurvey }) {
  const [selectedSurvey, setSelectedSurvey] = useState("Street Lights");
  const [showDropdown, setShowDropdown] = useState(false);

  const surveys = [
    "Street Lights",
    "Waste Management",
    "Pothole Repair Ward 12",
    "Parks Cleanliness"
  ];

  return (
    <div className="dashboard-card survey-card">
      <div className="card-header">
        <h3>Survey Results</h3>

        <div className="dropdown-container">
          <button
            type="button"
            className="card-dropdown-pill"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <span>{selectedSurvey}</span>
            <ChevronDown size={14} />
          </button>

          {showDropdown && (
            <div className="dropdown-menu card-menu">
              {surveys.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`dropdown-item ${selectedSurvey === s ? "active" : ""}`}
                  onClick={() => {
                    setSelectedSurvey(s);
                    setShowDropdown(false);
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="survey-body">
        {/* Circular Donut Ring */}
        <div className="donut-chart-container">
          <svg viewBox="0 0 100 100" className="donut-svg">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="10"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#2563eb"
              strokeWidth="10"
              strokeDasharray="251.2"
              strokeDashoffset="65"
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div className="donut-center-text">
            <strong>52k</strong>
            <span>Responses</span>
          </div>
        </div>

        {/* Status & Participation Bar */}
        <div className="survey-meta-side">
          <div className="status-indicator-row">
            <span className="meta-sublabel">Status</span>
            <div className="status-tag in-progress">
              <span className="status-dot yellow-dot" />
              <span>In Progress</span>
            </div>
          </div>

          <div className="participation-group">
            <span className="meta-sublabel">Participation Rate</span>
            <div className="participation-bar-wrapper">
              <div
                className="participation-fill"
                style={{ width: "87.5%" }}
              />
            </div>
            <span className="participation-value">87.5%</span>
          </div>
        </div>
      </div>

      <div className="card-action-footer">
        <button
          type="button"
          className="link-action-btn"
          onClick={onOpenSurvey}
        >
          View Survey
        </button>
      </div>
    </div>
  );
}

export default SurveyCard;

