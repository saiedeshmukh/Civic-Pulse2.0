"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  Globe,
  Vote,
  Bell,
  User,
  Building2,
  Users,
  ShieldCheck,
  Menu,
  X,
  CheckCheck,
  Send,
  Sun,
  Moon
} from "lucide-react";
import Logo from "./Logo";
import OrbitalLogoLoader from "./OrbitalLogoLoader";
import SarthiAssistant from "./SarthiAssistant";
import PortalSidebar from "./PortalSidebar";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { api, subscribeApiActivity } from "@/lib/api";
import { formatDateTime, getDashboardPathForRole } from "@/lib/constants";

function getNavItemsForRole(role) {
  if (role === "admin") {
    return [
      { type: "link", href: "/admin", label: "Overview", icon: ShieldCheck, exact: true },
      {
        type: "group",
        id: "admin-operations",
        label: "Operations",
        icon: ClipboardList,
        children: [
          { href: "/admin/issues", label: "Issues", icon: ClipboardList },
          { href: "/admin/departments", label: "Departments", icon: Building2 },
          { href: "/admin/users", label: "Users", icon: Users }
        ]
      },
      {
        type: "group",
        id: "admin-engagement",
        label: "Engagement",
        icon: Vote,
        children: [
          { href: "/admin/polls", label: "Polls", icon: Vote },
          { href: "/admin/notifications", label: "Broadcasts", icon: Send }
        ]
      },
      { type: "link", href: "/issues", label: "Public Board", icon: Globe }
    ];
  }
  if (role === "department") {
    return [
      { type: "link", href: "/department", label: "Overview", icon: LayoutDashboard, exact: true },
      {
        type: "group",
        id: "dept-issues",
        label: "Issues",
        icon: ClipboardList,
        children: [
          { href: "/department/issues", label: "Assigned Issues", icon: ClipboardList },
          { href: "/issues", label: "Public Board", icon: Globe }
        ]
      },
      { type: "link", href: "/polls", label: "Polls", icon: Vote },
      { type: "link", href: "/notifications", label: "Notifications", icon: Bell, showUnread: true },
      { type: "link", href: "/profile", label: "Profile", icon: User }
    ];
  }
  return [
    { type: "link", href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    {
      type: "group",
      id: "citizen-issues",
      label: "Issues",
      icon: ClipboardList,
      children: [
        { href: "/report", label: "Report Issue", icon: FilePlus2 },
        { href: "/my-issues", label: "My Complaints", icon: ClipboardList },
        { href: "/issues", label: "Community", icon: Globe }
      ]
    },
    { type: "link", href: "/polls", label: "Polls", icon: Vote },
    { type: "link", href: "/notifications", label: "Notifications", icon: Bell, showUnread: true },
    { type: "link", href: "/profile", label: "Profile", icon: User }
  ];
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [apiBusy, setApiBusy] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const notifRef = useRef(null);
  const prevPathRef = useRef(pathname);

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isLanding = pathname === "/";
  const useDashboardShell = isAuthenticated && !isAuthPage && !isLanding;

  // 1. Track global API request activity for non-shifting background indicator
  useEffect(() => {
    return subscribeApiActivity((count) => {
      setApiBusy(count > 0);
    });
  }, []);

  // 2. Initial application splash screen completes once auth hydrates
  useEffect(() => {
    if (!authLoading) {
      const t = setTimeout(() => setBootDone(true), 220);
      return () => clearTimeout(t);
    }
  }, [authLoading]);

  // 3. Subtle route transition indicator (stops automatically)
  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      setTransitioning(true);
      const t = setTimeout(() => setTransitioning(false), 420);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    const saved = localStorage.getItem("cp_sidebar_collapsed");
    if (saved === "true") setCollapsed(true);
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("cp_sidebar_collapsed", String(next));
      return next;
    });
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const userRole = user?.role;
  const navItems = useMemo(
    () => (userRole ? getNavItemsForRole(userRole) : []),
    [userRole]
  );

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setNotifLoading(true);
    try {
      const res = await api.get("/notifications", { params: { limit: 6 } });
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Quietly ignore polling errors
    } finally {
      setNotifLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkOneRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info("You have been signed out.");
    router.push("/login");
  };

  // Initial application loading screen (only until auth hydration completes)
  if (!bootDone) {
    return (
      <div className="app-splash" role="status" aria-live="polite" aria-label="Loading CivicPulse">
        <OrbitalLogoLoader size="xl" speed={1.7} active showText />
        <span className="splash-caption">Loading civic portal...</span>
      </div>
    );
  }

  // Public top navigation layout (Landing, Login, Register, unauthenticated browsing)
  if (!useDashboardShell) {
    return (
      <div className="public-shell">
        <header className="pub-header">
          <div className="pub-header-inner">
            <Logo
              href={isAuthenticated ? getDashboardPathForRole(user.role) : "/"}
              spinning={apiBusy || transitioning}
              speed={1.5}
            />

            <nav className="pub-nav" aria-label="Public navigation">
              <Link href="/" className={`pub-nav-link ${pathname === "/" ? "active" : ""}`}>
                Home
              </Link>
              <Link
                href="/issues"
                className={`pub-nav-link ${pathname.startsWith("/issues") ? "active" : ""}`}
              >
                Public Issues
              </Link>
              <Link
                href="/polls"
                className={`pub-nav-link ${pathname.startsWith("/polls") ? "active" : ""}`}
              >
                Community Polls
              </Link>
            </nav>

            <div className="pub-actions">
              <button
                type="button"
                className="icon-btn-sm theme-toggle-btn"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                <Moon size={17} className="theme-icon-moon" aria-hidden="true" />
                <Sun size={17} className="theme-icon-sun" aria-hidden="true" />
              </button>
              {isAuthenticated ? (
                <Link
                  href={getDashboardPathForRole(user.role)}
                  className="btn-primary btn-sm"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="btn-ghost btn-sm">
                    Sign In
                  </Link>
                  <Link href="/register" className="btn-primary btn-sm">
                    Get Started
                  </Link>
                </>
              )}
              <button
                type="button"
                className="icon-btn-sm mobile-only"
                onClick={() => setMobileOpen((p) => !p)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="pub-mobile-menu">
              <Link href="/" className={`pub-mobile-link ${pathname === "/" ? "active" : ""}`}>Home</Link>
              <Link href="/issues" className={`pub-mobile-link ${pathname.startsWith("/issues") ? "active" : ""}`}>Public Issues</Link>
              <Link href="/polls" className={`pub-mobile-link ${pathname.startsWith("/polls") ? "active" : ""}`}>Community Polls</Link>
              {isAuthenticated ? (
                <Link href={getDashboardPathForRole(user.role)} className="btn-primary btn-block">
                  Open Dashboard
                </Link>
              ) : (
                <div className="pub-mobile-auth">
                  <Link href="/login" className="btn-outline btn-block">Sign In</Link>
                  <Link href="/register" className="btn-primary btn-block">Register</Link>
                </div>
              )}
            </div>
          )}
        </header>

        <main className="pub-main page-enter">{children}</main>

        <footer className="app-footer">
          <div className="footer-inner">
            <Logo href="/" size="sm" />
            <div className="footer-meta">
              <span>Municipal Issue Reporting & Resolution Platform</span>
              <span>© {new Date().getFullYear()} CivicPulse</span>
            </div>
          </div>
        </footer>
        <SarthiAssistant />
      </div>
    );
  }

  // Authenticated collapsible sidebar portal layout
  const roleLabel =
    user.role === "admin"
      ? "Administrator"
      : user.role === "department"
      ? user.department?.name || "Department"
      : user.ward || "Citizen";

  return (
    <div className={`portal-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <PortalSidebar
        user={user}
        roleLabel={roleLabel}
        navItems={navItems}
        pathname={pathname}
        unreadCount={unreadCount}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobileMenu}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="portal-body">
        <header className="portal-topbar">
          <div className="portal-topbar-left">
            <button
              type="button"
              className="icon-btn-sm mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <span className="portal-role-chip">{user.role} portal</span>
            {(apiBusy || transitioning) && (
              <span className="api-activity-pill" role="status" aria-label="Syncing data">
                <OrbitalLogoLoader size="xs" speed={1.25} active />
                <span className="hide-xs">{transitioning ? "Loading..." : "Syncing"}</span>
              </span>
            )}
          </div>

          <div className="portal-topbar-right">
            <button
              type="button"
              className="icon-btn-sm theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <Moon size={17} className="theme-icon-moon" aria-hidden="true" />
              <Sun size={17} className="theme-icon-sun" aria-hidden="true" />
            </button>
            {/* Animated Notification Panel */}
            <div className="notif-wrapper" ref={notifRef}>
              <button
                type="button"
                className="icon-btn-sm notif-trigger"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) fetchNotifications();
                }}
                aria-label="Notifications"
              >
                <Bell size={17} />
                {unreadCount > 0 && <span className="notif-dot">{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="notif-panel" role="dialog" aria-label="Recent notifications">
                  <div className="notif-panel-head">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="notif-mark-all"
                        onClick={handleMarkAllRead}
                      >
                        <CheckCheck size={13} /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notif-panel-list">
                    {notifLoading ? (
                      <div className="notif-empty">
                        <OrbitalLogoLoader size="sm" speed={1.4} active />
                      </div>
                    ) : notifications.length === 0 ? (
                      <p className="notif-empty">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`notif-entry ${!n.read ? "is-unread" : ""}`}
                          onClick={() => {
                            if (!n.read) handleMarkOneRead(n._id);
                            if (n.issue?.trackingId) {
                              setNotifOpen(false);
                              router.push(`/issues/${n.issue.trackingId}`);
                            } else if (n.poll) {
                              setNotifOpen(false);
                              router.push("/polls");
                            }
                          }}
                        >
                          <div className="notif-entry-top">
                            <strong>{n.title}</strong>
                            {!n.read && <span className="unread-pip" />}
                          </div>
                          <p>{n.message}</p>
                          <span className="notif-time">{formatDateTime(n.createdAt)}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <Link
                    href="/notifications"
                    className="notif-panel-foot"
                    onClick={() => setNotifOpen(false)}
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {user.role === "citizen" && (
              <Link href="/report" className="btn-primary btn-sm">
                <FilePlus2 size={15} />
                <span className="hide-xs">Report Issue</span>
              </Link>
            )}
          </div>
        </header>

        <main className="portal-main page-enter">{children}</main>
      </div>
      <SarthiAssistant />
    </div>
  );
}
