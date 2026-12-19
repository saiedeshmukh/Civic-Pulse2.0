import { useState } from "react";
import { ChevronDown } from "lucide-react";

function PollCard({ onNavigateToPolls }) {
  const [selectedTopic, setSelectedTopic] = useState("Urban Garden");
  const [showDropdown, setShowDropdown] = useState(false);
  const [yesVotes, setYesVotes] = useState(373);
  const [noVotes, setNoVotes] = useState(24);
  const [userVoted, setUserVoted] = useState(null);

  const topics = [
    "Urban Garden",
    "Street Light Renewal",
    "College Road Pothole",
    "Bicycle Lanes"
  ];

  const handleVote = (choice) => {
    if (userVoted === choice) return;

    if (choice === "yes") {
      setYesVotes((prev) => prev + 1);
      if (userVoted === "no") setNoVotes((prev) => Math.max(0, prev - 1));
      setUserVoted("yes");
    } else {
      setNoVotes((prev) => prev + 1);
      if (userVoted === "yes") setYesVotes((prev) => Math.max(0, prev - 1));
      setUserVoted("no");
    }
  };

  return (
    <div className="dashboard-card poll-card">
      <div className="card-header">
        <h3>Poll Results</h3>

        <div className="dropdown-container">
          <button
            type="button"
            className="card-dropdown-pill"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <span>{selectedTopic}</span>
            <ChevronDown size={14} />
          </button>

          {showDropdown && (
            <div className="dropdown-menu card-menu">
              {topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`dropdown-item ${selectedTopic === t ? "active" : ""}`}
                  onClick={() => {
                    setSelectedTopic(t);
                    setShowDropdown(false);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="poll-bars-container">
        {/* Yes Option Pill */}
        <button
          type="button"
          className={`poll-option-pill pill-yes ${userVoted === "yes" ? "selected" : ""}`}
          onClick={() => handleVote("yes")}
        >
          <span className="option-label">Yes</span>
          <span className="option-count">{yesVotes} Votes</span>
        </button>

        {/* No Option Pill */}
        <button
          type="button"
          className={`poll-option-pill pill-no ${userVoted === "no" ? "selected" : ""}`}
          onClick={() => handleVote("no")}
        >
          <span className="option-label">No</span>
          <span className="option-count">{noVotes} Votes</span>
        </button>
      </div>

      <div className="card-action-footer">
        <button
          type="button"
          className="link-action-btn"
          onClick={onNavigateToPolls}
        >
          View Poll
        </button>
      </div>
    </div>
  );
}

export default PollCard;

