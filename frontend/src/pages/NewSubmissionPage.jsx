import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Code2, Link as LinkIcon, Send } from "lucide-react";
import { extractApiError } from "../api/client.js";
import { createSubmission } from "../api/submissions.js";
import { LANGUAGES } from "../utils/constants.js";

export default function NewSubmissionPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    language: "python",
    pr_url: "",
    code_content: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 4) {
      next.title = "Title must be at least 4 characters.";
    }
    if (!form.description.trim()) {
      next.description = "Please add a short description and what feedback you want.";
    }
    if (form.pr_url.trim()) {
      try {
        const parsed = new URL(form.pr_url.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) {
          next.pr_url = "PR URL must start with http:// or https://.";
        }
      } catch {
        next.pr_url = "Enter a valid URL (e.g. https://github.com/org/repo/pull/12).";
      }
    }
    if (!form.code_content.trim()) {
      next.code_content = "Paste a code snippet to review.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await createSubmission({
        title: form.title.trim(),
        description: form.description.trim(),
        language: form.language,
        pr_url: form.pr_url.trim(),
        code_content: form.code_content,
      });
      navigate(`/submissions/${created.id}`);
    } catch (err) {
      setServerError(extractApiError(err, "Could not create submission."));
    } finally {
      setSubmitting(false);
    }
  };

  const lineCount = form.code_content ? form.code_content.split(/\r\n|\n/).length : 0;

  return (
    <div className="page-container page-narrow">
      <div className="breadcrumb">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} />
          <span>Back to Feed</span>
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">New Code Submission</h1>
          <p className="page-subtitle">
            Share a code snippet or pull request so teammates can score it and leave inline notes.
          </p>
        </div>
      </div>

      <form className="form-card" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className="alert-banner alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="sub-title">Title</label>
          <input
            id="sub-title"
            name="title"
            type="text"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Async retry wrapper for external webhook calls"
            disabled={submitting}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>

        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="sub-language">Language</label>
            <select
              id="sub-language"
              name="language"
              value={form.language}
              onChange={handleChange}
              disabled={submitting}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="sub-pr-url">GitHub PR URL (optional)</label>
            <div className="input-with-icon">
              <LinkIcon size={15} />
              <input
                id="sub-pr-url"
                name="pr_url"
                type="url"
                value={form.pr_url}
                onChange={handleChange}
                placeholder="https://github.com/org/repo/pull/42"
                disabled={submitting}
              />
            </div>
            {errors.pr_url && <p className="field-error">{errors.pr_url}</p>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="sub-description">Description &amp; Review Goals</label>
          <textarea
            id="sub-description"
            name="description"
            rows={3}
            value={form.description}
            onChange={handleChange}
            placeholder="Explain context, edge cases, or specific areas you want reviewers to focus on..."
            disabled={submitting}
          />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="sub-code">
              <Code2 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
              Code Snippet
            </label>
            <span className="label-hint">{lineCount} lines</span>
          </div>
          <textarea
            id="sub-code"
            name="code_content"
            className="code-input-textarea"
            rows={14}
            spellCheck={false}
            value={form.code_content}
            onChange={handleChange}
            placeholder="Paste your code here..."
            disabled={submitting}
          />
          {errors.code_content && <p className="field-error">{errors.code_content}</p>}
        </div>

        <div className="form-actions">
          <Link to="/" className="btn btn-ghost">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Send size={15} />
            <span>{submitting ? "Submitting..." : "Publish for Review"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
