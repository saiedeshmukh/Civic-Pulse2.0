import { useEffect, useState } from "react";
import { X, Plus, Filter } from "lucide-react";
import Sidebar from "./components/Sidebar";
import DashboardHeader from "./components/DashboardHeader";
import MetricCards from "./components/MetricCards";
import TopicSentiment from "./components/TopicSentiment";
import PollCard from "./components/PollCard";
import SurveyCard from "./components/SurveyCard";
import LatestObservations from "./components/LatestObservations";
import IssueCard from "./components/IssueCard";
import ReportIssue from "./components/ReportIssue";
import AuthModal from "./components/AuthModal";
import MyIssuesModal from "./components/MyIssuesModal";

const API_URL = "http://localhost:5000/api/issues";

function App() {
  const [issues, setIssues] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [community, setCommunity] = useState("My Community");
  const [category, setCategory] = useState("All");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isMyIssuesOpen, setIsMyIssuesOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const response = await fetch(API_URL);
        if (response.ok) {
          const data = await response.json();
          setIssues(data);
        }
      } catch (error) {
        console.error("Failed to fetch issues:", error);
      }
    };

    fetchIssues();
  }, []);

  const handleIssueCreated = (newIssue) => {
    setIssues((prev) => [newIssue, ...prev]);
    setIsReportOpen(false);
  };

  const handleUpvote = async (id) => {
    try {
      const response = await fetch(`${API_URL}/${id}/upvote`, {
        method: "PATCH"
      });
      if (!response.ok) return;
      const updatedIssue = await response.json();

      setIssues((prev) =>
        prev.map((issue) => (issue._id === id ? updatedIssue : issue))
      );
    } catch (error) {
      console.error("Upvote failed:", error);
    }
  };

  const filteredIssues = issues.filter((issue) => {
    const term = search.toLowerCase();
    const matchesSearch =
      issue.title?.toLowerCase().includes(term) ||
      issue.location?.toLowerCase().includes(term) ||
      (issue.trackingId && issue.trackingId.toLowerCase().includes(term)) ||
      (issue.complaintId && issue.complaintId.toLowerCase().includes(term));

    const matchesCategory =
      category === "All" || issue.category === category;

    return matchesSearch && matchesCategory;
  });

  const resolvedCount = issues.filter(
    (issue) => issue.status === "Resolved"
  ).length;

  return (
    <div className="dashboard-app-container">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReport={() => setIsReportOpen(true)}
      />

      {/* 2. Main Viewport */}
      <main className="dashboard-main-viewport">
        <DashboardHeader
          search={search}
          setSearch={setSearch}
          community={community}
          setCommunity={setCommunity}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenMyIssues={() => setIsMyIssuesOpen(true)}
        />

        {/* TAB 1: MAIN DASHBOARD (Exact layout from user screenshot) */}
        {activeTab === "dashboard" && (
          <div className="dashboard-content-area">
            {/* Row 1: 3 Metric Cards + Engagement Curve Card */}
            <MetricCards
              totalIssues={issues.length}
              resolvedIssues={resolvedCount}
            />

            {/* Row 2: 3-column layout */}
            <div className="dashboard-lower-grid">
              {/* Left: Sentiment by Topic (Split Progress Bars) */}
              <TopicSentiment />

              {/* Center: Poll Results + Survey Results */}
              <div className="center-cards-column">
                <PollCard onNavigateToPolls={() => setActiveTab("polls")} />
                <SurveyCard onOpenSurvey={() => setIsReportOpen(true)} />
              </div>

              {/* Right: Latest Observations list */}
              <LatestObservations
                issues={filteredIssues}
                onSelectIssue={() => setActiveTab("observations")}
              />
            </div>
          </div>
        )}

        {/* TAB 2: OBSERVATIONS / COMMUNITY ISSUES FEED */}
        {activeTab === "observations" && (
          <div className="tab-feed-section">
            <div className="feed-header-row">
              <div>
                <h2>Community Observations & Reports</h2>
                <p>Browse civic problems reported across your locality</p>
              </div>

              <button
                type="button"
                className="primary-btn new-report-btn"
                onClick={() => setIsReportOpen(true)}
              >
                <Plus size={18} />
                <span>Report an Issue</span>
              </button>
            </div>

            <div className="feed-filters-bar">
              <div className="category-filter-pills">
                <Filter size={16} />
                {[
                  "All",
                  "Roads",
                  "Garbage",
                  "Streetlights",
                  "Water",
                  "Drainage",
                  "Public Safety",
                  "Other"
                ].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`filter-pill ${category === cat ? "active" : ""}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="issues-grid">
              {filteredIssues.length > 0 ? (
                filteredIssues.map((issue) => (
                  <IssueCard
                    key={issue._id}
                    issue={issue}
                    onUpvote={handleUpvote}
                  />
                ))
              ) : (
                <div className="empty-observations-box">
                  <p>No issues found for this search or filter.</p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setIsReportOpen(true)}
                  >
                    Be the first to report
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: POLLS / VOTING */}
        {activeTab === "polls" && (
          <div className="tab-feed-section">
            <div className="feed-header-row">
              <div>
                <h2>Community Polls & Civic Decision Making</h2>
                <p>Participate in local improvements and municipal decisions</p>
              </div>
            </div>

            <div className="polls-grid-layout">
              <PollCard onNavigateToPolls={() => {}} />
              <SurveyCard onOpenSurvey={() => setIsReportOpen(true)} />
            </div>
          </div>
        )}

        {/* OTHER TABS: ANALYSES, DATA, ENGAGEMENT, EVENTS */}
        {["analyses", "data", "engagement", "events"].includes(activeTab) && (
          <div className="tab-feed-section">
            <div className="feed-header-row">
              <div>
                <h2>{activeTab.toUpperCase()} View</h2>
                <p>Aggregated civic intelligence for your community</p>
              </div>
            </div>

            <div className="dashboard-content-area">
              <TopicSentiment />
              <MetricCards
                totalIssues={issues.length}
                resolvedIssues={resolvedCount}
              />
            </div>
          </div>
        )}
      </main>

      {/* MODAL 1: REPORT CIVIC ISSUE */}
      {isReportOpen && (
        <div className="modal-backdrop" onClick={() => setIsReportOpen(false)}>
          <div
            className="modal-container report-modal-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Report a Civic Issue</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsReportOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-scroll-body">
              <ReportIssue
                onIssueCreated={handleIssueCreated}
                onOpenAuth={() => {
                  setIsReportOpen(false);
                  setIsAuthOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AUTHENTICATION (SIGN IN / REGISTER) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* MODAL 3: MY REPORTS & HISTORY */}
      <MyIssuesModal
        isOpen={isMyIssuesOpen}
        onClose={() => setIsMyIssuesOpen(false)}
        onNavigateToReport={() => {
          setIsMyIssuesOpen(false);
          setIsReportOpen(true);
        }}
      />
    </div>
  );
}

export default App;
