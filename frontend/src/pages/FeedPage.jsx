import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Code2,
  ExternalLink,
  MessageSquare,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { extractApiError } from "../api/client.js";
import { fetchSubmissions } from "../api/submissions.js";
import LanguageBadge from "../components/LanguageBadge.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { LANGUAGES, STATUSES, formatRelativeTime } from "../utils/constants.js";

export default function FeedPage() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [language, setLanguage] = useState("all");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Debounce search input cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchSubmissions({
        language,
        status: statusFilter,
        search: searchQuery,
      });
      setSubmissions(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load submissions."));
    } finally {
      setLoading(false);
    }
  }, [language, statusFilter, searchQuery]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const openCount = submissions.filter((s) => s.status === "OPEN").length;
  const inReviewCount = submissions.filter((s) => s.status === "IN_REVIEW").length;
  const resolvedCount = submissions.filter((s) => s.status === "RESOLVED").length;

  const hasFilters = language !== "all" || statusFilter !== "ALL" || searchInput.trim() !== "";

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setLanguage("all");
    setStatusFilter("ALL");
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Code Review Feed</h1>
          <p className="page-subtitle">
            Browse peer snippets and pull requests, give rubric scores, and leave inline feedback.
          </p>
        </div>
        <Link to="/submissions/new" className="btn btn-primary">
          <Plus size={16} />
          <span>New Submission</span>
        </Link>
      </div>

      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-value">{submissions.length}</span>
          <span className="stat-label">Visible</span>
        </div>
        <div className="stat-card">
          <span className="stat-value stat-open">{openCount}</span>
          <span className="stat-label">Open</span>
        </div>
        <div className="stat-card">
          <span className="stat-value stat-in-review">{inReviewCount}</span>
          <span className="stat-label">In Review</span>
        </div>
        <div className="stat-card">
          <span className="stat-value stat-resolved">{resolvedCount}</span>
          <span className="stat-label">Resolved</span>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-field">
          <Search size={16} />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, description, author, or code..."
            aria-label="Search submissions"
          />
        </div>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          aria-label="Filter by language"
        >
          <option value="all">All Languages</option>
          {LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          {STATUSES.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState message="Loading submissions..." />
      ) : error ? (
        <div className="state-box state-error" role="alert">
          <AlertCircle size={24} />
          <p>{error}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadSubmissions}>
            Retry
          </button>
        </div>
      ) : submissions.length === 0 ? (
        <div className="state-box">
          <Code2 size={28} />
          <h3>No submissions found</h3>
          <p>
            {hasFilters
              ? "Try adjusting your search or filter selections."
              : "Be the first to share a code snippet or pull request for review."}
          </p>
          {hasFilters ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Reset filters
            </button>
          ) : (
            <Link to="/submissions/new" className="btn btn-primary btn-sm">
              Create Submission
            </Link>
          )}
        </div>
      ) : (
        <div className="submission-grid">
          {submissions.map((item) => (
            <article className="submission-card" key={item.id}>
              <div className="submission-card-top">
                <div className="submission-badges">
                  <LanguageBadge language={item.language} />
                  <StatusBadge status={item.status} />
                </div>
                <span className="submission-lines">{item.line_count} lines</span>
              </div>

              <Link to={`/submissions/${item.id}`} className="submission-card-title">
                {item.title}
              </Link>
              <p className="submission-card-desc">{item.description}</p>

              <div className="submission-card-footer">
                <div className="submission-author">
                  <div className="avatar-chip avatar-sm">
                    {item.author?.username?.charAt(0).toUpperCase()}
                  </div>
                  <span>{item.author?.username}</span>
                  <span className="dot-sep">·</span>
                  <span>{formatRelativeTime(item.created_at)}</span>
                </div>

                <div className="submission-metrics">
                  <span title="Average rubric score" className="metric-pill">
                    <Star size={13} />
                    {item.avg_overall != null ? item.avg_overall.toFixed(1) : "—"}
                  </span>
                  <span title="Comments" className="metric-pill">
                    <MessageSquare size={13} />
                    {item.comment_count || 0}
                  </span>
                  {item.pr_url && (
                    <a
                      href={item.pr_url}
                      target="_blank"
                      rel="noreferrer"
                      className="metric-pill metric-link"
                      title="Open pull request"
                    >
                      <ExternalLink size={13} />
                      PR
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
