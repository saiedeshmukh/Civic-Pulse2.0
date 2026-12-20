"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MapPin, ThumbsUp } from "lucide-react";
import { api } from "@/lib/api";
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  formatDate,
  resolveImageUrl
} from "@/lib/constants";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { EmptyState, ErrorBanner } from "@/components/States";
import { SkeletonCardGrid } from "@/components/Skeletons";
import Pagination from "@/components/Pagination";

function PublicIssuesContent() {
  const searchParams = useSearchParams();
  const initialCategory = (() => {
    const param = searchParams.get("category");
    return param && ISSUE_CATEGORIES.includes(param) ? param : "All";
  })();

  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: "",
    category: initialCategory,
    status: "All",
    sort: "-createdAt",
    page: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const param = searchParams.get("category");
    const nextCat = param && ISSUE_CATEGORIES.includes(param) ? param : "All";
    setFilters((prev) =>
      prev.category === nextCat ? prev : { ...prev, category: nextCat, page: 1 }
    );
  }, [searchParams]);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/issues", {
        auth: false,
        params: {
          search: filters.search,
          category: filters.category,
          status: filters.status,
          sort: filters.sort,
          page: filters.page,
          limit: 9
        }
      });
      setIssues(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: key === "page" ? value : 1 }));
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Public issue board</h1>
          <p className="page-subtitle">
            Browse, search, and track civic issues submitted across all wards.
          </p>
        </div>
        <Link href="/report" className="btn-primary">
          Report an Issue
        </Link>
      </div>

      <div className="filter-bar">
        <input
          id="issues-search"
          name="search"
          type="text"
          aria-label="Search issues"
          placeholder="Search tracking ID, title, or location..."
          value={filters.search}
          onChange={(e) => updateFilter("search", e.target.value)}
        />
        <select
          id="issues-category"
          name="category"
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="All">All categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          id="issues-status"
          name="status"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => updateFilter("status", e.target.value)}
        >
          <option value="All">All statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          id="issues-sort"
          name="sort"
          aria-label="Sort issues"
          value={filters.sort}
          onChange={(e) => updateFilter("sort", e.target.value)}
        >
          <option value="-createdAt">Newest first</option>
          <option value="createdAt">Oldest first</option>
          <option value="-upvotes">Most supported</option>
        </select>
      </div>

      <ErrorBanner message={error} onRetry={fetchIssues} />

      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : issues.length === 0 ? (
        <EmptyState
          title="No matching issues found"
          message="Try adjusting your search or filter criteria."
        />
      ) : (
        <>
          <div className="issue-card-grid">
            {issues.map((issue) => (
              <Link
                key={issue._id}
                href={`/issues/${issue.trackingId}`}
                className="issue-item-card"
              >
                {issue.imageUrl && (
                  <Image
                    src={resolveImageUrl(issue.imageUrl)}
                    alt={issue.title}
                    width={480}
                    height={164}
                    unoptimized
                    className="issue-item-img"
                  />
                )}
                <div className="issue-item-body">
                  <div className="issue-item-top">
                    <span className="tracking-code">{issue.trackingId}</span>
                    <StatusBadge status={issue.status} />
                  </div>
                  <h3 className="issue-item-title">{issue.title}</h3>
                  <p className="issue-item-desc">
                    {issue.description.length > 110
                      ? `${issue.description.slice(0, 110)}...`
                      : issue.description}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span className="badge badge-priority-low">{issue.category}</span>
                    <PriorityBadge priority={issue.priority} />
                  </div>
                  <div className="issue-item-meta">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={13} /> {issue.location}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <ThumbsUp size={13} /> {issue.upvotes || 0}
                    </span>
                    <span>{formatDate(issue.createdAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={(p) => updateFilter("page", p)}
          />
        </>
      )}
    </div>
  );
}

export default function PublicIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="page-stack">
          <div className="page-header">
            <div>
              <h1 className="page-title">Public issue board</h1>
              <p className="page-subtitle">
                Browse, search, and track civic issues submitted across all wards.
              </p>
            </div>
          </div>
          <SkeletonCardGrid count={6} />
        </div>
      }
    >
      <PublicIssuesContent />
    </Suspense>
  );
}
