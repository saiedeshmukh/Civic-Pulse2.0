import { useState } from "react";
import { Send, UserCheck, Info } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API_URL = "http://localhost:5000/api/issues";

function ReportIssue({ onIssueCreated, onOpenAuth }) {
  const { user, token, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Roads",
    location: user?.ward ? user.ward : "",
    imageUrl: ""
  });

  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setSubmitting(true);

    try {
      const headers = {
        "Content-Type": "application/json"
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit report");
      }

      setIsSuccess(true);
      setMessage(
        `Issue reported successfully! Assigned Complaint ID: #${
          data.complaintId || data._id.slice(-6).toUpperCase()
        }`
      );

      setFormData({
        title: "",
        description: "",
        category: "Roads",
        location: user?.ward ? user.ward : "",
        imageUrl: ""
      });

      onIssueCreated(data);
    } catch (error) {
      setIsSuccess(false);
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="report-form" onSubmit={handleSubmit}>
      <div className="form-auth-status">
        {isAuthenticated ? (
          <div className="auth-indicator logged-in">
            <UserCheck size={16} />
            <span>
              Reporting as <strong>{user?.name}</strong>
              {user?.ward && ` (${user.ward})`}
            </span>
          </div>
        ) : (
          <div className="auth-indicator guest">
            <Info size={16} />
            <span>
              Submitting as Guest.{" "}
              <button
                type="button"
                className="link-btn"
                onClick={onOpenAuth}
              >
                Sign in
              </button>{" "}
              to track this in your profile.
            </span>
          </div>
        )}
      </div>

      <div className="form-group">
        <label>Issue Title</label>
        <input
          type="text"
          name="title"
          placeholder="Example: Large pothole near college road"
          value={formData.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Category</label>
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
        >
          <option>Roads</option>
          <option>Garbage</option>
          <option>Streetlights</option>
          <option>Water</option>
          <option>Drainage</option>
          <option>Public Safety</option>
          <option>Other</option>
        </select>
      </div>

      <div className="form-group">
        <label>Location</label>
        <input
          type="text"
          name="location"
          placeholder="Enter issue location, e.g. College Road, Ward 12"
          value={formData.location}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea
          name="description"
          placeholder="Describe the civic problem clearly..."
          value={formData.description}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Image URL (optional)</label>
        <input
          type="url"
          name="imageUrl"
          placeholder="Paste image URL (e.g. https://...)"
          value={formData.imageUrl}
          onChange={handleChange}
        />
      </div>

      <button
        className="primary-btn"
        type="submit"
        disabled={submitting}
      >
        <Send size={18} />
        {submitting ? "Submitting Report..." : "Submit Report"}
      </button>

      {message && (
        <p className={`form-message ${isSuccess ? "success" : "error"}`}>
          {message}
        </p>
      )}
    </form>
  );
}

export default ReportIssue;
