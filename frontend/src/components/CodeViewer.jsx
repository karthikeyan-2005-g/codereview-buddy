import { useMemo, useState } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-python";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-java";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-json";
import { Check, Copy, MessageSquarePlus, Send, X } from "lucide-react";
import { getLanguageMeta } from "../utils/constants.js";

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Splits Prism-highlighted HTML into one self-contained HTML string per line,
 * reopening any unclosed <span> tags across multiline tokens (e.g., docstrings/comments).
 */
function splitHighlightedLines(code, prismLang) {
  const grammar = Prism.languages[prismLang];
  const highlighted = grammar ? Prism.highlight(code, grammar, prismLang) : escapeHtml(code);
  const rawLines = highlighted.split(/\r\n|\n/);
  const openTags = [];

  return rawLines.map((line) => {
    const prefix = openTags.join("");
    const tagRegex = /<\/?span\b[^>]*>/g;
    let match;
    while ((match = tagRegex.exec(line)) !== null) {
      const tag = match[0];
      if (tag.startsWith("</")) {
        openTags.pop();
      } else {
        openTags.push(tag);
      }
    }
    const suffix = openTags.map(() => "</span>").join("");
    return `${prefix}${line}${suffix}`;
  });
}

export default function CodeViewer({
  code = "",
  language = "python",
  commentsByLine = {},
  activeLine = null,
  onSelectLine,
  onSubmitInlineComment,
}) {
  const [draftLine, setDraftLine] = useState(null);
  const [draftBody, setDraftBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inlineError, setInlineError] = useState("");
  const [copied, setCopied] = useState(false);

  const langMeta = getLanguageMeta(language);

  const highlightedLines = useMemo(() => {
    return splitHighlightedLines(code || "", langMeta.prism);
  }, [code, langMeta.prism]);

  const handleLineClick = (lineNumber) => {
    if (draftLine === lineNumber) {
      setDraftLine(null);
      setDraftBody("");
      setInlineError("");
    } else {
      setDraftLine(lineNumber);
      setDraftBody("");
      setInlineError("");
    }
    onSelectLine?.(lineNumber);
  };

  const handleCancelDraft = () => {
    setDraftLine(null);
    setDraftBody("");
    setInlineError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = draftBody.trim();
    if (!trimmed) {
      setInlineError("Please enter a comment before posting.");
      return;
    }
    setSubmitting(true);
    setInlineError("");
    try {
      await onSubmitInlineComment({ line_number: draftLine, body: trimmed });
      setDraftLine(null);
      setDraftBody("");
    } catch (err) {
      setInlineError(err.message || "Could not post comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="code-viewer-card">
      <div className="code-viewer-toolbar">
        <div className="code-toolbar-left">
          <span className="lang-dot" style={{ backgroundColor: langMeta.color }} />
          <span className="code-toolbar-label">{langMeta.label}</span>
          <span className="code-toolbar-meta">{highlightedLines.length} lines</span>
          <span className="code-toolbar-hint">Click any line number to comment</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={handleCopy}
          title="Copy code"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>

      <div className="code-scroll-area">
        <table className="code-table" role="grid" aria-label="Source code viewer">
          <tbody>
            {highlightedLines.map((lineHtml, index) => {
              const lineNumber = index + 1;
              const lineThreads = commentsByLine[lineNumber] || [];
              const hasComments = lineThreads.length > 0;
              const unresolvedCount = lineThreads.filter((t) => !t.is_resolved).length;
              const isSelected = activeLine === lineNumber || draftLine === lineNumber;

              return (
                <FragmentRow
                  key={lineNumber}
                  lineNumber={lineNumber}
                  lineHtml={lineHtml}
                  hasComments={hasComments}
                  totalComments={lineThreads.length}
                  unresolvedCount={unresolvedCount}
                  isSelected={isSelected}
                  isDraftOpen={draftLine === lineNumber}
                  draftBody={draftBody}
                  setDraftBody={setDraftBody}
                  submitting={submitting}
                  inlineError={inlineError}
                  onLineClick={handleLineClick}
                  onCancelDraft={handleCancelDraft}
                  onSubmit={handleSubmit}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentRow({
  lineNumber,
  lineHtml,
  hasComments,
  totalComments,
  unresolvedCount,
  isSelected,
  isDraftOpen,
  draftBody,
  setDraftBody,
  submitting,
  inlineError,
  onLineClick,
  onCancelDraft,
  onSubmit,
}) {
  return (
    <>
      <tr
        id={`code-line-${lineNumber}`}
        className={`code-row ${isSelected ? "code-row-selected" : ""} ${
          hasComments ? "code-row-commented" : ""
        }`}
      >
        <td className="line-num-cell">
          <button
            type="button"
            className="line-num-btn"
            onClick={() => onLineClick(lineNumber)}
            title={`Add inline comment on line ${lineNumber}`}
            aria-label={`Line ${lineNumber}${
              hasComments ? `, ${totalComments} comment thread(s)` : ""
            }`}
          >
            <span className="line-num-icon">
              <MessageSquarePlus size={12} />
            </span>
            <span className="line-num-text">{lineNumber}</span>
          </button>
        </td>
        <td className="line-code-cell">
          <div className="line-code-inner">
            <code
              className="code-token-line"
              dangerouslySetInnerHTML={{ __html: lineHtml || " " }}
            />
            {hasComments && (
              <button
                type="button"
                className={`line-comment-pill ${
                  unresolvedCount > 0 ? "unresolved" : "resolved"
                }`}
                onClick={() => onLineClick(lineNumber)}
                title={`${totalComments} thread(s) on line ${lineNumber}`}
              >
                {unresolvedCount > 0 ? unresolvedCount : "✓"}
              </button>
            )}
          </div>
        </td>
      </tr>

      {isDraftOpen && (
        <tr className="inline-composer-row">
          <td colSpan={2} className="inline-composer-cell">
            <form className="inline-composer-box" onSubmit={onSubmit}>
              <div className="inline-composer-header">
                <span>Comment on line {lineNumber}</span>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={onCancelDraft}
                  aria-label="Cancel inline comment"
                >
                  <X size={15} />
                </button>
              </div>
              <textarea
                rows={3}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="Share a suggestion, bug catch, or question about this line..."
                autoFocus
                disabled={submitting}
              />
              {inlineError && <p className="field-error">{inlineError}</p>}
              <div className="inline-composer-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={onCancelDraft}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-xs"
                  disabled={submitting}
                >
                  <Send size={13} />
                  <span>{submitting ? "Posting..." : "Post Comment"}</span>
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
