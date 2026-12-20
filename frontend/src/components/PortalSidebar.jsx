"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import SidebarContent from "./sidebar/SidebarContent";
import { SIDEBAR_EASE } from "./sidebar/SidebarOverlays";

const MOBILE_QUERY = "(max-width: 860px)";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return isMobile;
}

export default function PortalSidebar({
  user,
  roleLabel,
  navItems,
  pathname,
  unreadCount = 0,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  onLogout
}) {
  const isMobile = useIsMobile();

  // Lock body scroll and listen for Escape when mobile drawer is open
  useEffect(() => {
    if (!isMobile || !mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") onCloseMobile?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobile, mobileOpen, onCloseMobile]);

  return (
    <MotionConfig reducedMotion="user">
      {/* Desktop Sticky Collapsible Sidebar */}
      {!isMobile && (
        <aside
          className="portal-sidebar"
          aria-label="Sidebar navigation"
        >
          <SidebarContent
            user={user}
            roleLabel={roleLabel}
            navItems={navItems}
            pathname={pathname}
            unreadCount={unreadCount}
            isCollapsed={collapsed}
            isDrawer={false}
            onToggleCollapse={onToggleCollapse}
            onCloseMobile={onCloseMobile}
            onLogout={onLogout}
          />
        </aside>
      )}

      {/* Mobile Slide-In Drawer with Animated Backdrop */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <>
            <motion.div
              key="sidebar-backdrop"
              className="sidebar-backdrop"
              onClick={onCloseMobile}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: SIDEBAR_EASE }}
            />
            <motion.aside
              key="sidebar-drawer"
              className="portal-sidebar-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: SIDEBAR_EASE }}
            >
              <SidebarContent
                user={user}
                roleLabel={roleLabel}
                navItems={navItems}
                pathname={pathname}
                unreadCount={unreadCount}
                isCollapsed={false}
                isDrawer
                onToggleCollapse={onToggleCollapse}
                onCloseMobile={onCloseMobile}
                onLogout={onLogout}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
