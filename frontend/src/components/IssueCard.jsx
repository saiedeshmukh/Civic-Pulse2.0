import { MapPin, ThumbsUp, Clock, User } from "lucide-react";

function IssueCard({ issue, onUpvote }) {
  const displayId =
    issue.trackingId ||
    issue.complaintId ||
    (issue._id ? issue._id.slice(-6).toUpperCase() : "CP");

  const imageSrc = issue.imageUrl || issue.image;

  const reporterName =
    typeof issue.reportedBy === "object" && issue.reportedBy !== null
      ? issue.reportedBy.name
      : typeof issue.reportedBy === "string"
      ? issue.reportedBy
      : "Anonymous Citizen";

  const upvoteCount =
    typeof issue.upvotes === "number"
      ? issue.upvotes
      : Array.isArray(issue.supporters)
      ? issue.supporters.length
      : 0;

  return (
    <div className="issue-card">
      {imageSrc && (
        <img
          src={
            imageSrc.startsWith("http") || imageSrc.startsWith("data:")
              ? imageSrc
              : `http://localhost:5000${imageSrc.startsWith("/") ? "" : "/"}${imageSrc}`
          }
          alt={issue.title}
          className="issue-image"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      )}

      <div className="issue-content">
        <div className="issue-top">
          <div className="badge-group">
            <span className="complaint-badge">#{displayId}</span>
            <span className="category">{issue.category}</span>
          </div>
          <span className="status">{issue.status}</span>
        </div>

        <h3>{issue.title}</h3>
        <p>{issue.description}</p>

        <div className="issue-meta-row">
          <div className="issue-location">
            <MapPin size={15} />
            <span>{issue.location}</span>
          </div>

          <div className="issue-reporter">
            <User size={13} />
            <span>{reporterName}</span>
          </div>
        </div>

        <div className="issue-bottom">
          <span className="date">
            <Clock size={14} />
            {issue.createdAt
              ? new Date(issue.createdAt).toLocaleDateString()
              : "Recent"}
          </span>

          <button
            type="button"
            className="upvote-btn"
            onClick={() => onUpvote && onUpvote(issue._id)}
            title="Upvote / Support this complaint"
          >
            <ThumbsUp size={15} />
            <span>{upvoteCount}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default IssueCard;