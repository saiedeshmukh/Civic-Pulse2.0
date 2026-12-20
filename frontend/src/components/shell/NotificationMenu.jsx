"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import OrbitalLogoLoader from "../OrbitalLogoLoader";
import { formatDateTime } from "@/lib/constants";

export default function NotificationMenu({
  notifications,
  unreadCount,
  loading,
  onFetch,
  onMarkAllRead,
  onMarkOneRead,
  onNavigate
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="icon-btn-sm notif-trigger"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) onFetch();
        }}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="notif-dot">{unreadCount > 9 ? "9+" : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel" role="dialog" aria-label="Recent notifications">
          <div className="notif-panel-head">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-mark-all"
                onClick={onMarkAllRead}
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-panel-list">
            {loading ? (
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
                    if (!n.read) onMarkOneRead(n._id);
                    if (n.issue?.trackingId) {
                      setOpen(false);
                      onNavigate(`/issues/${n.issue.trackingId}`);
                    } else if (n.poll) {
                      setOpen(false);
                      onNavigate("/polls");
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
            onClick={() => setOpen(false)}
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
