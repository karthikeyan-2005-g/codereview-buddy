import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ClipboardCheck, Code2, Plus, Star } from "lucide-react";
import { fetchProfile } from "../api/auth.js";
import { extractApiError } from "../api/client.js";
import LanguageBadge from "../components/LanguageBadge.jsx";
import LoadingState from "../components/LoadingState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatRelativeTime } from "../utils/constants.js";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("submissions");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchProfile();
        if (active) setProfile(data);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load profile."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <LoadingState message="Loading profile..." />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="page-container">
        <div className="state-box state-error" role="alert">
          <AlertCircle size={24} />
          <p>{error || "Could not load profile."}</p>
        </div>
      </div>
    );
  }

  const { user, submissions = [], reviews_given: reviews = [] } = profile;

  return (
    <div className="page-container">
      <section className="profile-header-card">
        <div className="profile-avatar-lg">
          {user.username?.charAt(0).toUpperCase()}
        </div>
        <div className="profile-info">
          <h1>
            {user.first_name || user.last_name
              ? `${user.first_name} ${user.last_name}`.trim()
              : user.username}
          </h1>
          <p className="profile-handle">
            @{user.username} · {user.email}
          </p>
        </div>
        <div className="profile-stats">
          <div className="stat-card">
            <span className="stat-value">{submissions.length}</span>
            <span className="stat-label">Submissions</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{reviews.length}</span>
            <span className="stat-label">Reviews Given</span>
          </div>
        </div>
      </section>

      <div className="profile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "submissions"}
          className={`pane-tab ${tab === "submissions" ? "active" : ""}`}
          onClick={() => setTab("submissions")}
        >
          <Code2 size={15} />
          <span>My Submissions</span>
          <span className="tab-count">{submissions.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "reviews"}
          className={`pane-tab ${tab === "reviews" ? "active" : ""}`}
          onClick={() => setTab("reviews")}
        >
          <ClipboardCheck size={15} />
          <span>Reviews Given</span>
          <span className="tab-count">{reviews.length}</span>
        </button>
      </div>

      {tab === "submissions" ? (
        submissions.length === 0 ? (
          <div className="state-box">
            <Code2 size={28} />
            <h3>No submissions yet</h3>
            <p>Post your first snippet or pull request to get peer feedback.</p>
            <Link to="/submissions/new" className="btn btn-primary btn-sm">
              <Plus size={14} />
              <span>New Submission</span>
            </Link>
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
                  <span className="submission-lines">
                    {formatRelativeTime(item.created_at)}
                  </span>
                </div>
                <Link to={`/submissions/${item.id}`} className="submission-card-title">
                  {item.title}
                </Link>
                <p className="submission-card-desc">{item.description}</p>
                <div className="submission-card-footer">
                  <span className="metric-pill">
                    <Star size={13} />
                    {item.avg_overall != null ? item.avg_overall.toFixed(1) : "—"} avg
                  </span>
                  <span className="metric-pill">
                    {item.rubric_count} {item.rubric_count === 1 ? "review" : "reviews"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )
      ) : reviews.length === 0 ? (
        <div className="state-box">
          <ClipboardCheck size={28} />
          <h3>No reviews given yet</h3>
          <p>Explore the feed and score a teammate&apos;s code submission.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Browse Feed
          </Link>
        </div>
      ) : (
        <div className="review-history-list">
          {reviews.map((rubric) => (
            <article className="review-history-card" key={rubric.id}>
              <div className="review-history-head">
                <div>
                  <Link
                    to={`/submissions/${rubric.submission}`}
                    className="submission-card-title"
                  >
                    {rubric.submission_title}
                  </Link>
                  <div className="submission-badges" style={{ marginTop: 6 }}>
                    <LanguageBadge language={rubric.submission_language} />
                    <StatusBadge status={rubric.submission_status} />
                  </div>
                </div>
                <span className="rubric-avg-badge">
                  {rubric.average_score?.toFixed(1)} / 5
                </span>
              </div>
              <div className="rubric-score-chips">
                <span>Readability: {rubric.readability_score}</span>
                <span>Performance: {rubric.performance_score}</span>
                <span>Security: {rubric.security_score}</span>
              </div>
              <p className="rubric-feedback-text">{rubric.summary_feedback}</p>
              <small className="comment-time">
                Reviewed {formatRelativeTime(rubric.created_at)}
              </small>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
