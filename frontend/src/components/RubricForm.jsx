import { useEffect, useState } from "react";
import { CheckCircle2, Edit3, Shield, Sparkles, Zap } from "lucide-react";

const CRITERIA = [
  {
    key: "readability_score",
    label: "Readability",
    desc: "Naming, structure, clarity, comments",
    icon: Sparkles,
  },
  {
    key: "performance_score",
    label: "Performance",
    desc: "Time/space complexity, query efficiency",
    icon: Zap,
  },
  {
    key: "security_score",
    label: "Security",
    desc: "Validation, auth, injection safety",
    icon: Shield,
  },
];

export default function RubricForm({ existingRubric, onSubmit }) {
  const [scores, setScores] = useState({
    readability_score: existingRubric?.readability_score || 4,
    performance_score: existingRubric?.performance_score || 4,
    security_score: existingRubric?.security_score || 4,
  });
  const [summaryFeedback, setSummaryFeedback] = useState(
    existingRubric?.summary_feedback || ""
  );
  const [isEditing, setIsEditing] = useState(!existingRubric);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (existingRubric) {
      setScores({
        readability_score: existingRubric.readability_score,
        performance_score: existingRubric.performance_score,
        security_score: existingRubric.security_score,
      });
      setSummaryFeedback(existingRubric.summary_feedback);
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  }, [existingRubric]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = summaryFeedback.trim();
    if (!trimmed) {
      setError("Please write brief summary feedback alongside your scores.");
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccessMsg("");
    try {
      await onSubmit(
        {
          ...scores,
          summary_feedback: trimmed,
        },
        Boolean(existingRubric)
      );
      setIsEditing(false);
      setSuccessMsg(existingRubric ? "Review updated." : "Rubric review submitted!");
    } catch (err) {
      setError(err.message || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  if (existingRubric && !isEditing) {
    return (
      <div className="rubric-submitted-banner">
        <div className="rubric-banner-top">
          <span className="rubric-banner-title">
            <CheckCircle2 size={16} />
            Your review is submitted
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => {
              setSuccessMsg("");
              setIsEditing(true);
            }}
          >
            <Edit3 size={13} />
            <span>Edit</span>
          </button>
        </div>
        <div className="rubric-mini-scores">
          <span>Readability: <strong>{existingRubric.readability_score}/5</strong></span>
          <span>Performance: <strong>{existingRubric.performance_score}/5</strong></span>
          <span>Security: <strong>{existingRubric.security_score}/5</strong></span>
        </div>
        {successMsg && <p className="field-success">{successMsg}</p>}
      </div>
    );
  }

  return (
    <form className="rubric-form" onSubmit={handleSubmit}>
      <h4 className="panel-section-title">
        {existingRubric ? "Update Your Rubric Review" : "Submit Rubric Review"}
      </h4>

      <div className="criteria-list">
        {CRITERIA.map(({ key, label, desc, icon: Icon }) => (
          <div className="criteria-item" key={key}>
            <div className="criteria-header">
              <div className="criteria-label-row">
                <Icon size={15} />
                <span>{label}</span>
              </div>
              <span className="criteria-score-readout">{scores[key]} / 5</span>
            </div>
            <p className="criteria-desc">{desc}</p>
            <div className="score-pills" role="radiogroup" aria-label={`${label} score`}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={scores[key] === value}
                  className={`score-pill ${scores[key] === value ? "active" : ""}`}
                  onClick={() => setScores((prev) => ({ ...prev, [key]: value }))}
                  disabled={submitting}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label htmlFor="rubric-summary">Summary Feedback</label>
        <textarea
          id="rubric-summary"
          rows={3}
          value={summaryFeedback}
          onChange={(e) => setSummaryFeedback(e.target.value)}
          placeholder="Summarize strengths, key improvements, and overall readiness..."
          disabled={submitting}
        />
      </div>

      {error && <p className="field-error">{error}</p>}
      {successMsg && <p className="field-success">{successMsg}</p>}

      <div className="rubric-form-actions">
        {existingRubric && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setScores({
                readability_score: existingRubric.readability_score,
                performance_score: existingRubric.performance_score,
                security_score: existingRubric.security_score,
              });
              setSummaryFeedback(existingRubric.summary_feedback);
              setError("");
              setIsEditing(false);
            }}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
          {submitting
            ? "Saving..."
            : existingRubric
              ? "Save Changes"
              : "Submit Review"}
        </button>
      </div>
    </form>
  );
}
