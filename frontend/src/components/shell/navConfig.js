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
  Send
} from "lucide-react";

export function getNavItemsForRole(role) {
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
