import { useState } from "react";
import { CheckCircle2, CornerDownRight, RotateCcw, Send } from "lucide-react";
import { formatRelativeTime } from "../utils/constants.js";

function CommentNode({
  comment,
  depth = 0,
  currentUserId,
  submissionAuthorId,
  onReply,
  onToggleResolve,
  onJumpToLine,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canResolve =
    depth === 0 &&
    (currentUserId === comment.author?.id || currentUserId === submissionAuthorId);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    const trimmed = replyBody.trim();
    if (!trimmed) {
      setError("Reply cannot be empty.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onReply({
        parent: comment.id,
        line_number: comment.line_number,
        body: trimmed,
      });
      setReplyBody("");
      setReplyOpen(false);
    } catch (err) {
      setError(err.message || "Failed to post reply.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveClick = async () => {
    setError("");
    try {
      await onToggleResolve(comment.id, !comment.is_resolved);
    } catch (err) {
      setError(err.message || "Could not update thread status.");
    }
  };

  return (
    <div
      className={`comment-node ${depth > 0 ? "comment-reply" : "comment-root"} ${
        depth === 0 && comment.is_resolved ? "comment-resolved" : ""
      }`}
    >
      <div className="comment-head">
        <div className="comment-author-row">
          <div className="avatar-chip avatar-sm">
            {comment.author?.username?.charAt(0).toUpperCase()}
          </div>
          <strong>{comment.author?.username}</strong>
          <span className="comment-time">{formatRelativeTime(comment.created_at)}</span>
        </div>

        {depth === 0 && (
          <div className="comment-badges">
            {comment.line_number && (
              <button
                type="button"
                className="line-ref-badge"
                onClick={() => onJumpToLine?.(comment.line_number)}
                title={`Jump to line ${comment.line_number}`}
              >
                L{comment.line_number}
              </button>
            )}
            {comment.is_resolved && (
              <span className="resolved-chip">
                <CheckCircle2 size={12} />
                Resolved
              </span>
            )}
          </div>
        )}
      </div>

      <p className="comment-body">{comment.body}</p>

      {error && <p className="field-error">{error}</p>}

      <div className="comment-actions">
        <button
          type="button"
          className="comment-action-btn"
          onClick={() => setReplyOpen((prev) => !prev)}
        >
          <CornerDownRight size={13} />
          <span>Reply</span>
        </button>

        {canResolve && (
          <button
            type="button"
            className="comment-action-btn"
            onClick={handleResolveClick}
          >
            {comment.is_resolved ? (
              <>
                <RotateCcw size={13} />
                <span>Reopen</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={13} />
                <span>Mark Resolved</span>
              </>
            )}
          </button>
        )}
      </div>

      {replyOpen && (
        <form className="reply-form" onSubmit={handleReplySubmit}>
          <textarea
            rows={2}
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder={`Reply to ${comment.author?.username}...`}
            autoFocus
            disabled={submitting}
          />
          <div className="reply-form-actions">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => {
                setReplyOpen(false);
                setReplyBody("");
                setError("");
              }}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-xs" disabled={submitting}>
              <Send size={12} />
              <span>{submitting ? "Sending..." : "Post Reply"}</span>
            </button>
          </div>
        </form>
      )}

      {comment.replies?.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              currentUserId={currentUserId}
              submissionAuthorId={submissionAuthorId}
              onReply={onReply}
              onToggleResolve={onToggleResolve}
              onJumpToLine={onJumpToLine}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentThreadList({
  comments = [],
  currentUserId,
  submissionAuthorId,
  onReply,
  onToggleResolve,
  onJumpToLine,
}) {
  if (comments.length === 0) {
    return (
      <div className="empty-inline">
        <p>No inline comments yet. Click any line number on the left or post a general note below.</p>
      </div>
    );
  }

  return (
    <div className="comment-thread-list">
      {comments.map((comment) => (
        <CommentNode
          key={comment.id}
          comment={comment}
          depth={0}
          currentUserId={currentUserId}
          submissionAuthorId={submissionAuthorId}
          onReply={onReply}
          onToggleResolve={onToggleResolve}
          onJumpToLine={onJumpToLine}
        />
      ))}
    </div>
  );
}
