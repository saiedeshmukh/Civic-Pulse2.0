import { Activity, Menu, X, User, LogOut, FileText } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

function Navbar({ onOpenAuth, onOpenMyIssues }) {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();

  const handleAction = (callback) => {
    setOpen(false);
    if (callback) callback();
  };

  const scrollToSection = (id) => {
    setOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <a
          href="#home"
          className="logo"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection("home");
          }}
        >
          <Activity size={28} />
          Civic<span>Pulse</span>
        </a>

        <button
          className="menu-btn"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${open ? "show" : ""}`}>
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("home");
            }}
          >
            Home
          </a>
          <a
            href="#report"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("report");
            }}
          >
            Report Issue
          </a>
          <a
            href="#issues"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("issues");
            }}
          >
            Community Issues
          </a>

          <div className="nav-auth-section">
            {isAuthenticated ? (
              <div className="user-nav-group">
                <button
                  type="button"
                  className="my-reports-btn"
                  onClick={() => handleAction(onOpenMyIssues)}
                >
                  <FileText size={16} />
                  My Reports
                </button>

                <div className="user-badge" title={user?.email}>
                  <User size={15} />
                  <span>{user?.name?.split(" ")[0]}</span>
                </div>

                <button
                  type="button"
                  className="logout-btn"
                  onClick={() => handleAction(logout)}
                  title="Log out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="primary-btn nav-login-btn"
                onClick={() => handleAction(onOpenAuth)}
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;