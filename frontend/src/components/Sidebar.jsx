import {
  LayoutDashboard,
  BarChart3,
  Database,
  Eye,
  Vote,
  ClipboardList,
  Megaphone,
  Calendar,
  Sparkles
} from "lucide-react";

function Sidebar({ activeTab, setActiveTab, onOpenReport }) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "analyses", label: "Analyses", icon: BarChart3 },
    { id: "data", label: "Data", icon: Database },
    { id: "observations", label: "Observations", icon: Eye },
    { id: "polls", label: "Polls", icon: Vote },
    { id: "surveys", label: "Surveys", icon: ClipboardList },
    { id: "engagement", label: "Engagement", icon: Megaphone },
    { id: "events", label: "Events", icon: Calendar }
  ];

  return (
    <aside className="dashboard-sidebar">
      {/* Brand Emblem */}
      <div className="sidebar-brand">
        <div className="brand-emblem">
          <Sparkles size={24} />
        </div>
      </div>

      {/* Navigation Pills */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-pill ${isActive ? "active" : ""}`}
              onClick={() => {
                if (item.id === "surveys") {
                  onOpenReport();
                } else {
                  setActiveTab(item.id);
                }
              }}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;

