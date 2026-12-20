"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

export const SIDEBAR_EASE = [0.22, 1, 0.36, 1];

export function isRouteActive(pathname, item) {
  if (!pathname || !item?.href) return false;
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + "/");
}

export function getCollapsedPanelPos(el, estimatedHeight = 40) {
  const rect = el.getBoundingClientRect();
  const maxTop = Math.max(12, window.innerHeight - estimatedHeight - 12);
  return {
    left: rect.right + 12,
    top: Math.min(Math.max(12, rect.top + rect.height / 2), maxTop),
    rawTop: Math.min(Math.max(12, rect.top), maxTop)
  };
}

export default function SidebarOverlays({
  isCollapsed,
  tooltip,
  flyout,
  flyoutRef,
  pathname,
  unreadCount,
  cancelCloseTimer,
  scheduleFlyoutClose,
  onLinkClick
}) {
  return (
    <>
      {/* Collapsed-Mode Floating Tooltip (fixed so never clipped) */}
      <AnimatePresence>
        {isCollapsed && tooltip && (
          <motion.div
            key="sidebar-tooltip"
            className="sidebar-tooltip"
            role="tooltip"
            style={{ left: tooltip.left, top: tooltip.top }}
            initial={{ opacity: 0, x: -6, y: "-50%" }}
            animate={{ opacity: 1, x: 0, y: "-50%" }}
            exit={{ opacity: 0, x: -4, y: "-50%" }}
            transition={{ duration: 0.14, ease: SIDEBAR_EASE }}
          >
            <span>{tooltip.label}</span>
            {tooltip.badge > 0 && (
              <span className="sidebar-tooltip-badge">
                {tooltip.badge > 99 ? "99+" : tooltip.badge}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed-Mode Nested Menu Flyout (fixed so never clipped) */}
      <AnimatePresence>
        {isCollapsed && flyout && (
          <motion.div
            key={flyout.group.id}
            ref={flyoutRef}
            className="sidebar-flyout"
            role="menu"
            aria-label={flyout.group.label}
            style={{ left: flyout.left, top: flyout.top }}
            initial={{ opacity: 0, x: -8, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: SIDEBAR_EASE }}
            onMouseEnter={cancelCloseTimer}
            onMouseLeave={scheduleFlyoutClose}
          >
            <div className="sidebar-flyout-title">{flyout.group.label}</div>
            <div className="sidebar-flyout-list">
              {flyout.group.children.map((child) => {
                const ChildIcon = child.icon;
                const active = isRouteActive(pathname, child);
                const badge = child.showUnread ? unreadCount : 0;

                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    role="menuitem"
                    onClick={onLinkClick}
                    className={`sidebar-flyout-link ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <ChildIcon size={16} strokeWidth={active ? 2.2 : 1.75} />
                    <span>{child.label}</span>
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
    </>
  );
}
