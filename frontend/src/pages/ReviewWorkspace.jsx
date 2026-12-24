import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ClipboardCheck,
  ExternalLink,
  MessageSquare,
  Send,
} from "lucide-react";
import { extractApiError } from "../api/client.js";
import {
  createInlineComment,
  fetchSubmissionDetail,
  resolveComment,
  submitRubric,
  updateRubric,
  updateSubmissionStatus,
} from "../api/submissions.js";
import CodeViewer from "../components/CodeViewer.jsx";
import CommentThreadList from "../components/CommentThread.jsx";
import LanguageBadge from "../components/LanguageBadge.jsx";
import LoadingState from "../components/LoadingState.jsx";
import RubricForm from "../components/RubricForm.jsx";
import RubricSummary from "../components/RubricSummary.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { STATUSES, formatRelativeTime } from "../utils/constants.js";

export default function ReviewWorkspace() {
  const { id } = useParams();
  const { user } = useAuth();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [rightTab, setRightTab] = useState("comments");
  const [activeLine, setActiveLine] = useState(null);
  const [commentFilter, setCommentFilter] = useState("all");

  const [generalComment, setGeneralComment] = useState("");
  const [postingGeneral, setPostingGeneral] = useState(false);
  const [generalError, setGeneralError] = useState("");

  const loadDetail = useCallback(async () => {
    setError("");
    try {
      const data = await fetchSubmissionDetail(id);
      setSubmission(data);
    } catch (err) {
      setError(extractApiError(err, "Could not load this submission."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadDetail();
  }, [loadDetail]);

  const isAuthor = submission && user?.id === submission.author?.id;

  const myRubric = useMemo(() => {
    if (!submission?.rubrics || !user) return null;
    return submission.rubrics.find((r) => r.reviewer?.id === user.id) || null;
  }, [submission, user]);

  const commentsByLine = useMemo(() => {
    const map = {};
    (submission?.comments || []).forEach((comment) => {
      if (comment.line_number) {
        if (!map[comment.line_number]) map[comment.line_number] = [];
        map[comment.line_number].push(comment);
      }
    });
    return map;
  }, [submission]);

  const visibleComments = useMemo(() => {
    const roots = submission?.comments || [];
    if (commentFilter === "open") return roots.filter((c) => !c.is_resolved);
    if (commentFilter === "resolved") return roots.filter((c) => c.is_resolved);
    return roots;
  }, [submission, commentFilter]);

  const unresolvedCount = useMemo(() => {
    return (submission?.comments || []).filter((c) => !c.is_resolved).length;
  }, [submission]);

  const handleStatusChange = async (e) => {
    const nextStatus = e.target.value;
    setStatusUpdating(true);
    setStatusMessage("");
    try {
      const updated = await updateSubmissionStatus(id, nextStatus);
      setSubmission(updated);
      setStatusMessage("Status updated.");
      setTimeout(() => setStatusMessage(""), 2200);
    } catch (err) {
      setStatusMessage(extractApiError(err, "Could not update status."));
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAddComment = async (payload) => {
    try {
      await createInlineComment(id, payload);
      await loadDetail();
      setRightTab("comments");
    } catch (err) {
      throw new Error(extractApiError(err, "Failed to post comment."));
    }
  };

  const handleGeneralSubmit = async (e) => {
    e.preventDefault();
    const trimmed = generalComment.trim();
    if (!trimmed) {
      setGeneralError("Enter a comment before posting.");
      return;
    }
    setPostingGeneral(true);
    setGeneralError("");
    try {
      await createInlineComment(id, {
        line_number: activeLine || null,
        body: trimmed,
      });
      setGeneralComment("");
      await loadDetail();
    } catch (err) {
      setGeneralError(extractApiError(err, "Failed to post comment."));
    } finally {
      setPostingGeneral(false);
    }
  };

  const handleToggleResolve = async (commentId, isResolved) => {
    try {
      await resolveComment(commentId, isResolved);
      await loadDetail();
    } catch (err) {
      throw new Error(extractApiError(err, "Unable to resolve thread."));
    }
  };

  const handleRubricSubmit = async (payload, isUpdate) => {
    try {
      if (isUpdate) {
        await updateRubric(id, payload);
      } else {
        await submitRubric(id, payload);
      }
      await loadDetail();
    } catch (err) {
      throw new Error(extractApiError(err, "Unable to save rubric review."));
    }
  };

  const handleJumpToLine = (lineNumber) => {
    setActiveLine(lineNumber);
    const el = document.getElementById(`code-line-${lineNumber}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <LoadingState message="Loading review workspace..." />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="page-container">
        <div className="state-box state-error" role="alert">
          <AlertCircle size={24} />
          <h3>Unable to open submission</h3>
          <p>{error || "Submission not found."}</p>
          <Link to="/" className="btn btn-secondary btn-sm">
            Back to Feed
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <div className="workspace-header-left">
          <Link to="/" className="back-link">
            <ArrowLeft size={15} />
            <span>Feed</span>
          </Link>
          <div className="workspace-title-block">
            <div className="workspace-title-row">
              <h1>{submission.title}</h1>
              <LanguageBadge language={submission.language} />
              <StatusBadge status={submission.status} />
            </div>
            <p className="workspace-meta">
              Submitted by <strong>{submission.author?.username}</strong>{" "}
              {formatRelativeTime(submission.created_at)}
              {submission.pr_url && (
                <>
                  {" · "}
                  <a
                    href={submission.pr_url}
                    target="_blank"
                    rel="noreferrer"
                    className="pr-link"
                  >
                    <ExternalLink size={13} />
                    View Pull Request
                  </a>
                </>
              )}
            </p>
            <p className="workspace-description">{submission.description}</p>
          </div>
        </div>

        <div className="workspace-header-right">
          {isAuthor ? (
            <div className="status-control">
              <label htmlFor="submission-status-select">Status</label>
              <select
                id="submission-status-select"
                value={submission.status}
                onChange={handleStatusChange}
                disabled={statusUpdating}
              >
                {STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
              {statusMessage && <span className="status-feedback">{statusMessage}</span>}
            </div>
          ) : (
            <div className="avg-score-pill" title="Overall average rubric score">
              <span className="avg-score-label">Score</span>
              <strong>
                {submission.scores_summary?.overall != null
                  ? `${submission.scores_summary.overall.toFixed(1)}/5`
                  : "—"}
              </strong>
            </div>
          )}
        </div>
      </div>

      <div className="workspace-split">
        {/* LEFT PANE: Syntax-highlighted line-numbered code viewer */}
        <section className="workspace-pane workspace-left" aria-label="Code snippet">
          <CodeViewer
            code={submission.code_content}
            language={submission.language}
            commentsByLine={commentsByLine}
            activeLine={activeLine}
            onSelectLine={setActiveLine}
            onSubmitInlineComment={handleAddComment}
          />
        </section>

        {/* RIGHT PANE: Rubric Scoring & Threaded Inline Comments */}
        <aside className="workspace-pane workspace-right" aria-label="Review panel">
          <div className="pane-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "comments"}
              className={`pane-tab ${rightTab === "comments" ? "active" : ""}`}
              onClick={() => setRightTab("comments")}
            >
              <MessageSquare size={15} />
              <span>Comments</span>
              <span className="tab-count">{submission.comments?.length || 0}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "rubric"}
              className={`pane-tab ${rightTab === "rubric" ? "active" : ""}`}
              onClick={() => setRightTab("rubric")}
            >
              <ClipboardCheck size={15} />
              <span>Rubric</span>
              <span className="tab-count">{submission.rubrics?.length || 0}</span>
            </button>
          </div>

          <div className="pane-body">
            {rightTab === "comments" ? (
              <div className="comments-panel">
                <div className="comment-filter-row">
                  <div className="filter-pills">
                    {[
                      { id: "all", label: `All (${submission.comments?.length || 0})` },
                      { id: "open", label: `Open (${unresolvedCount})` },
                      {
                        id: "resolved",
                        label: `Resolved (${
                          (submission.comments?.length || 0) - unresolvedCount
                        })`,
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`filter-pill ${commentFilter === opt.id ? "active" : ""}`}
                        onClick={() => setCommentFilter(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <CommentThreadList
                  comments={visibleComments}
                  currentUserId={user?.id}
                  submissionAuthorId={submission.author?.id}
                  onReply={handleAddComment}
                  onToggleResolve={handleToggleResolve}
                  onJumpToLine={handleJumpToLine}
                />

                <form className="general-comment-form" onSubmit={handleGeneralSubmit}>
                  <div className="general-comment-head">
                    <label htmlFor="general-comment-input">
                      {activeLine ? `Add comment on line ${activeLine}` : "Add a general comment"}
                    </label>
                    {activeLine && (
                      <button
                        type="button"
                        className="clear-line-btn"
                        onClick={() => setActiveLine(null)}
                      >
                        Clear line
                      </button>
                    )}
                  </div>
                  <textarea
                    id="general-comment-input"
                    rows={3}
                    value={generalComment}
                    onChange={(e) => setGeneralComment(e.target.value)}
                    placeholder="Write feedback or click a line number in the code pane to anchor it..."
                    disabled={postingGeneral}
                  />
                  {generalError && <p className="field-error">{generalError}</p>}
                  <div className="general-comment-actions">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={postingGeneral}
                    >
                      <Send size={14} />
                      <span>{postingGeneral ? "Posting..." : "Post Comment"}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="rubric-panel">
                <RubricForm existingRubric={myRubric} onSubmit={handleRubricSubmit} />
                <hr className="panel-divider" />
                <RubricSummary
                  summary={submission.scores_summary}
                  rubrics={submission.rubrics || []}
                />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
