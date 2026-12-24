import { formatRelativeTime } from "../utils/constants.js";

function ScoreBar({ label, value }) {
  const numeric = value ?? 0;
  const pct = (numeric / 5) * 100;
  const tone =
    value == null ? "muted" : numeric >= 4 ? "high" : numeric >= 3 ? "mid" : "low";

  return (
    <div className="score-bar-row">
      <span className="score-bar-label">{label}</span>
      <div className="score-bar-track">
        <div
          className={`score-bar-fill score-${tone}`}
          style={{ width: value == null ? "0%" : `${pct}%` }}
        />
      </div>
      <span className="score-bar-val">{value != null ? value.toFixed(1) : "—"}</span>
    </div>
  );
}

export default function RubricSummary({ summary, rubrics = [] }) {
  return (
    <div className="rubric-summary-section">
      <div className="scores-overview-card">
        <div className="scores-overview-head">
          <div>
            <span className="scores-label">Average Score</span>
            <div className="scores-big">
              {summary?.overall != null ? summary.overall.toFixed(1) : "—"}
              <span className="scores-denom"> / 5</span>
            </div>
          </div>
          <span className="scores-count">
            {summary?.count || 0} {summary?.count === 1 ? "review" : "reviews"}
          </span>
        </div>
        <div className="scores-bars">
          <ScoreBar label="Readability" value={summary?.readability} />
          <ScoreBar label="Performance" value={summary?.performance} />
          <ScoreBar label="Security" value={summary?.security} />
        </div>
      </div>

      {rubrics.length > 0 && (
        <div className="rubric-reviews-list">
          <h4 className="panel-section-title">Peer Reviews ({rubrics.length})</h4>
          {rubrics.map((rubric) => (
            <article className="rubric-review-card" key={rubric.id}>
              <div className="rubric-card-header">
                <div className="avatar-chip">
                  {rubric.reviewer?.username?.charAt(0).toUpperCase()}
                </div>
                <div className="rubric-card-meta">
                  <strong>{rubric.reviewer?.username}</strong>
                  <span>{formatRelativeTime(rubric.created_at)}</span>
                </div>
                <span className="rubric-avg-badge">
                  {rubric.average_score?.toFixed(1)}
                </span>
              </div>
              <div className="rubric-score-chips">
                <span>R: {rubric.readability_score}</span>
                <span>P: {rubric.performance_score}</span>
                <span>S: {rubric.security_score}</span>
              </div>
              <p className="rubric-feedback-text">{rubric.summary_feedback}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
