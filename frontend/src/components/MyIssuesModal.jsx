import { useEffect, useState } from "react";
import { X, Clock, MapPin, ThumbsUp, Tag, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function MyIssuesModal({ isOpen, onClose, onNavigateToReport }) {
  const { user, token } = useAuth();
  const [myIssues, setMyIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !token) return;

    const fetchMyIssues = async () => {
      setLoading(true);
      try {
        const response = await fetch("http://localhost:5000/api/issues/my-issues", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setMyIssues(data);
        }
      } catch (err) {
        console.error("Failed to load user issues:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyIssues();
  }, [isOpen, token]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container my-issues-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>My Reported Issues</h2>
            <p className="modal-subtitle">
              Logged in as <strong>{user?.name}</strong>
              {user?.ward && <span> • {user.ward}</span>}
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="my-issues-content">
          {loading ? (
            <p className="empty">Loading your reports...</p>
          ) : myIssues.length === 0 ? (
            <div className="empty-my-issues">
              <ShieldCheck size={48} />
              <h3>No complaints filed yet</h3>
              <p>
                You haven't reported any civic problems yet. Help improve your
                neighborhood today!
              </p>
              <button
                className="primary-btn"
                onClick={() => {
                  onClose();
                  if (onNavigateToReport) onNavigateToReport();
                }}
              >
                Report an Issue
              </button>
            </div>
          ) : (
            <div className="my-issues-list">
              {myIssues.map((issue) => (
                <div key={issue._id} className="my-issue-item">
                  <div className="my-issue-top">
                    <span className="complaint-badge">
                      #{issue.complaintId || issue._id.slice(-6).toUpperCase()}
                    </span>
                    <span className="status">{issue.status}</span>
                  </div>

                  <h4>{issue.title}</h4>
                  <p className="my-issue-desc">{issue.description}</p>

                  <div className="my-issue-meta">
                    <span className="category">
                      <Tag size={12} /> {issue.category}
                    </span>
                    <span className="location">
                      <MapPin size={13} /> {issue.location}
                    </span>
                    <span className="upvotes">
                      <ThumbsUp size={13} /> {issue.upvotes} upvotes
                    </span>
                    <span className="date">
                      <Clock size={13} />
                      {new Date(issue.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MyIssuesModal;

