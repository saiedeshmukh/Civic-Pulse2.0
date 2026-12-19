import { useState } from "react";
import { X, LogIn, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function AuthModal({ isOpen, onClose }) {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    ward: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleTabSwitch = (registerMode) => {
    setIsRegister(registerMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await register(
          formData.name,
          formData.email,
          formData.password,
          formData.ward
        );
      } else {
        await login(formData.email, formData.password);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="tab-buttons">
            <button
              type="button"
              className={`tab-btn ${!isRegister ? "active" : ""}`}
              onClick={() => handleTabSwitch(false)}
            >
              <LogIn size={16} /> Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${isRegister ? "active" : ""}`}
              onClick={() => handleTabSwitch(true)}
            >
              <UserPlus size={16} /> Register
            </button>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {error && (
            <div className="error-banner">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Neha Bagal"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Ward / Locality (Optional)</label>
                <input
                  type="text"
                  name="ward"
                  placeholder="e.g. Ward 12 / College Road"
                  value={formData.ward}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="citizen@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="At least 6 characters"
              value={formData.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            className="primary-btn submit-auth-btn"
            disabled={loading}
          >
            {loading
              ? "Processing..."
              : isRegister
              ? "Create Citizen Account"
              : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AuthModal;

