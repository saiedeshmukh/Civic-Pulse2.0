"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from "lucide-react";
import Logo from "../Logo";
import { getDashboardPathForRole } from "@/lib/constants";
import SidebarOverlays, {
  SIDEBAR_EASE,
  getCollapsedPanelPos,
  isRouteActive
} from "./SidebarOverlays";

export default function SidebarContent({
  user,
  roleLabel,
  navItems,
  pathname,
  unreadCount,
  isCollapsed,
  isDrawer,
  onToggleCollapse,
  onCloseMobile,
  onLogout
}) {
  const [openGroups, setOpenGroups] = useState(() => {
    const initial = {};
    navItems.forEach((item) => {
      if (item.type === "group") {
        initial[item.id] = item.children.some((c) => isRouteActive(pathname, c));
      }
    });
    return initial;
  });

  const [tooltip, setTooltip] = useState(null);
  const [flyout, setFlyout] = useState(null);
  const closeTimerRef = useRef(null);
  const navRef = useRef(null);
  const flyoutRef = useRef(null);
  const pillLayoutId = isDrawer ? "sidebar-active-pill-mobile" : "sidebar-active-pill-desktop";

  // Auto-expand the parent group when navigating into one of its child routes
  useEffect(() => {
    setOpenGroups((prev) => {
      let changed = false;
      const next = { ...prev };
      navItems.forEach((item) => {
        if (item.type === "group") {
          const activeChild = item.children.some((c) => isRouteActive(pathname, c));
          if (activeChild && !next[item.id]) {
            next[item.id] = true;
            changed = true;
          }
        }
      });
      return changed ? next : prev;
    });
    setTooltip(null);
    setFlyout(null);
  }, [pathname, navItems]);

  // Clear collapsed popovers when expanding or unmounting
  useEffect(() => {
    if (!isCollapsed) {
      setTooltip(null);
      setFlyout(null);
    }
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [isCollapsed]);

  // Dismiss floating tooltip/flyout on Escape, scroll, or resize
  useEffect(() => {
    if (!tooltip && !flyout) return;
    const clearOverlays = () => {
      setTooltip(null);
      setFlyout(null);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") clearOverlays();
    };
    const onPointerDown = (e) => {
      if (flyout && flyoutRef.current && !flyoutRef.current.contains(e.target)) {
        const trigger = e.target.closest?.("[data-flyout-trigger]");
        if (!trigger) clearOverlays();
      }
    };
    const navEl = navRef.current;
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", clearOverlays);
    navEl?.addEventListener("scroll", clearOverlays, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", clearOverlays);
      navEl?.removeEventListener("scroll", clearOverlays);
    };
  }, [tooltip, flyout]);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleFlyoutClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setFlyout(null);
    }, 140);
  }, [cancelCloseTimer]);

  const showTooltip = useCallback((el, label, badge = 0) => {
    if (!isCollapsed || !el) return;
    cancelCloseTimer();
    setFlyout(null);
    const pos = getCollapsedPanelPos(el, 36);
    setTooltip({ label, badge, left: pos.left, top: pos.top });
  }, [isCollapsed, cancelCloseTimer]);

  const hideTooltip = useCallback(() => {
    setTooltip(null);
  }, []);

  const openFlyout = useCallback((el, group) => {
    if (!isCollapsed || !el) return;
    cancelCloseTimer();
    setTooltip(null);
    const estimatedHeight = 48 + group.children.length * 42;
    const pos = getCollapsedPanelPos(el, estimatedHeight);
    setFlyout({ group, left: pos.left, top: pos.rawTop });
  }, [isCollapsed, cancelCloseTimer]);

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLinkClick = useCallback(() => {
    setTooltip(null);
    setFlyout(null);
    if (isDrawer) onCloseMobile?.();
  }, [isDrawer, onCloseMobile]);

  const initials = (user?.name || "CP")
    .replace(/\([^)]*\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "CP";

  return (
    <>
      {/* Header / Brand + Collapse or Close Trigger */}
      <div className="sidebar-top">
        <Logo
          href={getDashboardPathForRole(user.role)}
          compact={isCollapsed}
        />
        {isDrawer ? (
          <button
            type="button"
            className="icon-btn-sm"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={17} />
          </button>
        ) : (
          <button
            type="button"
            className="sidebar-collapse-btn desktop-only"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
            onMouseEnter={(e) =>
              isCollapsed && showTooltip(e.currentTarget, "Expand sidebar")
            }
            onMouseLeave={hideTooltip}
            onFocus={(e) =>
              isCollapsed && showTooltip(e.currentTarget, "Expand sidebar")
            }
            onBlur={hideTooltip}
          >
            <motion.span
              key={isCollapsed ? "open" : "close"}
              initial={{ opacity: 0, scale: 0.85, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.18, ease: SIDEBAR_EASE }}
              className="sidebar-btn-icon"
            >
              {isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </motion.span>
          </button>
        )}
      </div>

      {/* Scrollable Navigation Links & Nested Groups */}
      <nav
        ref={navRef}
        className="sidebar-nav"
        aria-label={isDrawer ? "Mobile navigation" : "Primary navigation"}
      >
        {navItems.map((item) => {
          if (item.type === "group") {
            const GroupIcon = item.icon;
            const hasActiveChild = item.children.some((c) => isRouteActive(pathname, c));
            const groupUnread = item.children.some((c) => c.showUnread) ? unreadCount : 0;
            const isOpen = !isCollapsed && Boolean(openGroups[item.id]);
            const isFlyoutOpen = isCollapsed && flyout?.group?.id === item.id;

            return (
              <div key={item.id} className="sidebar-group">
                <button
                  type="button"
                  data-flyout-trigger={item.id}
                  className={`sidebar-link sidebar-group-trigger ${
                    hasActiveChild ? "has-active-child" : ""
                  } ${isFlyoutOpen ? "is-flyout-open" : ""}`}
                  aria-expanded={isCollapsed ? isFlyoutOpen : isOpen}
                  aria-haspopup={isCollapsed ? "menu" : undefined}
                  aria-label={item.label}
                  onClick={(e) => {
                    if (isCollapsed) {
                      if (isFlyoutOpen) setFlyout(null);
                      else openFlyout(e.currentTarget, item);
                    } else {
                      toggleGroup(item.id);
                    }
                  }}
                  onMouseEnter={(e) => isCollapsed && openFlyout(e.currentTarget, item)}
                  onMouseLeave={() => isCollapsed && scheduleFlyoutClose()}
                  onFocus={(e) => isCollapsed && openFlyout(e.currentTarget, item)}
                >
                  {isCollapsed && hasActiveChild && (
                    <motion.span
                      layoutId={pillLayoutId}
                      className="sidebar-active-pill"
                      transition={{ duration: 0.24, ease: SIDEBAR_EASE }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="sidebar-icon-wrap">
                    <GroupIcon size={18} strokeWidth={hasActiveChild ? 2.15 : 1.8} />
                    {isCollapsed && groupUnread > 0 && (
                      <span className="sidebar-icon-dot" aria-hidden="true" />
                    )}
                  </span>
                  {!isCollapsed && (
                    <>
                      <span className="sidebar-link-label">{item.label}</span>
                      {groupUnread > 0 && !isOpen && (
                        <span className="sidebar-badge">{groupUnread}</span>
                      )}
                      <motion.span
                        className="sidebar-chevron"
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2, ease: SIDEBAR_EASE }}
                        aria-hidden="true"
                      >
                        <ChevronDown size={15} />
                      </motion.span>
                    </>
                  )}
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="submenu"
                      className="sidebar-submenu"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: SIDEBAR_EASE }}
                    >
                      <div className="sidebar-submenu-inner">
                        {item.children.map((child) => {
                          const ChildIcon = child.icon;
                          const active = isRouteActive(pathname, child);
                          const badge = child.showUnread ? unreadCount : 0;

                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={handleLinkClick}
                              className={`sidebar-link sidebar-sublink ${active ? "active" : ""}`}
                              aria-current={active ? "page" : undefined}
                            >
                              {active && (
                                <motion.span
                                  layoutId={pillLayoutId}
                                  className="sidebar-active-pill"
                                  transition={{ duration: 0.24, ease: SIDEBAR_EASE }}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="sidebar-icon-wrap">
                                <ChildIcon size={16} strokeWidth={active ? 2.2 : 1.75} />
                              </span>
                              <span className="sidebar-link-label">{child.label}</span>
                              {badge > 0 && (
                                <span className="sidebar-badge">{badge > 99 ? "99+" : badge}</span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          }

          const Icon = item.icon;
          const active = isRouteActive(pathname, item);
          const badge = item.showUnread ? unreadCount : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={handleLinkClick}
              className={`sidebar-link ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
              aria-label={isCollapsed ? item.label : undefined}
              onMouseEnter={(e) => isCollapsed && showTooltip(e.currentTarget, item.label, badge)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => isCollapsed && showTooltip(e.currentTarget, item.label, badge)}
              onBlur={hideTooltip}
            >
              {active && (
                <motion.span
                  layoutId={pillLayoutId}
                  className="sidebar-active-pill"
                  transition={{ duration: 0.24, ease: SIDEBAR_EASE }}
                  aria-hidden="true"
                />
              )}
              <span className="sidebar-icon-wrap">
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {isCollapsed && badge > 0 && (
                  <span className="sidebar-icon-dot" aria-hidden="true" />
                )}
              </span>
              {!isCollapsed && (
                <>
                  <span className="sidebar-link-label">{item.label}</span>
                  {badge > 0 && (
                    <span className="sidebar-badge">{badge > 99 ? "99+" : badge}</span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer: User Profile & Sign Out */}
      <div className="sidebar-footer">
        <Link
          href="/profile"
          onClick={handleLinkClick}
          className={`sidebar-user ${pathname === "/profile" ? "is-active" : ""}`}
          aria-label={isCollapsed ? `${user.name} — Profile` : undefined}
          onMouseEnter={(e) =>
            isCollapsed && showTooltip(e.currentTarget, `${user.name} · ${roleLabel}`)
          }
          onMouseLeave={hideTooltip}
          onFocus={(e) =>
            isCollapsed && showTooltip(e.currentTarget, `${user.name} · ${roleLabel}`)
          }
          onBlur={hideTooltip}
        >
          <span className="user-avatar" aria-hidden="true">
            {initials}
          </span>
          {!isCollapsed && (
            <span className="user-meta">
              <strong>{user.name}</strong>
              <span>{roleLabel}</span>
            </span>
          )}
        </Link>

        <button
          type="button"
          className="sidebar-logout"
          onClick={() => {
            setTooltip(null);
            setFlyout(null);
            if (isDrawer) onCloseMobile?.();
            onLogout();
          }}
          aria-label="Sign out"
          onMouseEnter={(e) => isCollapsed && showTooltip(e.currentTarget, "Sign out")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => isCollapsed && showTooltip(e.currentTarget, "Sign out")}
          onBlur={hideTooltip}
        >
          <span className="sidebar-icon-wrap">
            <LogOut size={16} />
          </span>
          {!isCollapsed && <span className="sidebar-link-label">Sign out</span>}
        </button>
      </div>

      <SidebarOverlays
        isCollapsed={isCollapsed}
        tooltip={tooltip}
        flyout={flyout}
        flyoutRef={flyoutRef}
        pathname={pathname}
        unreadCount={unreadCount}
        cancelCloseTimer={cancelCloseTimer}
        scheduleFlyoutClose={scheduleFlyoutClose}
        onLinkClick={handleLinkClick}
      />
    </>
  );
}
