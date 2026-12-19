import { useState } from "react";
import { Search, ChevronDown, Bell, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function DashboardHeader({
  search,
  setSearch,
  community,
  setCommunity,
  onOpenAuth,
  onOpenMyIssues
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const [greeting] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  });
  const [showCommunityMenu, setShowCommunityMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const unreadNotifications = 3;

  const communities = [
    "My Community",
    "Ward 12 - Central",
    "College Road",
    "Downtown Civic District",
    "Greenwood Parks",
    "Riverside Ward"
  ];

  return (
    <header className="dashboard-header">
      {/* Title & Subtitle */}
      <div className="header-titles">
        <h1>{greeting}</h1>
        <p>This is the latest analysis of your project</p>
      </div>

      {/* Action Controls */}
      <div className="header-controls">
        {/* Search Input */}
        <div className="search-pill">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Community Dropdown */}
        <div className="dropdown-container">
          <button
            type="button"
            className="community-pill"
            onClick={() => setShowCommunityMenu(!showCommunityMenu)}
          >
            <span>{community}</span>
            <ChevronDown size={16} />
          </button>

          {showCommunityMenu && (
            <div className="dropdown-menu community-menu">
              {communities.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`dropdown-item ${community === c ? "active" : ""}`}
                  onClick={() => {
                    setCommunity(c);
                    setShowCommunityMenu(false);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Icon with Indicator */}
        <button
          type="button"
          className="notification-pill"
          onClick={onOpenMyIssues}
          title="View recent updates"
        >
          <Bell size={18} />
          {unreadNotifications > 0 && <span className="notification-dot" />}
        </button>

        {/* User Avatar */}
        <div className="user-profile-wrapper">
          <button
            type="button"
            className="user-avatar-btn"
            onClick={() => {
              if (!isAuthenticated) {
                onOpenAuth();
              } else {
                setShowUserMenu(!showUserMenu);
              }
            }}
            title={isAuthenticated ? user?.name : "Sign In"}
          >
            <div className="avatar-circle">
              {isAuthenticated ? (
                <span className="avatar-initials">
                  {user?.name?.slice(0, 2).toUpperCase()}
                </span>
              ) : (
                <User size={18} />
              )}
            </div>
          </button>

          {isAuthenticated && showUserMenu && (
            <div className="dropdown-menu user-dropdown-menu">
              <div className="dropdown-user-header">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                {user.ward && <small>{user.ward}</small>}
              </div>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setShowUserMenu(false);
                  onOpenMyIssues();
                }}
              >
                My Reports & History
              </button>
              <button
                type="button"
                className="dropdown-item logout-item"
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                }}
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;
