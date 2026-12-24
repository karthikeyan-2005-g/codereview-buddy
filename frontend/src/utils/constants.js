export const LANGUAGES = [
  { value: "python", label: "Python", prism: "python", color: "#3572A5" },
  { value: "javascript", label: "JavaScript", prism: "javascript", color: "#f1e05a" },
  { value: "typescript", label: "TypeScript", prism: "typescript", color: "#3178c6" },
  { value: "sql", label: "SQL", prism: "sql", color: "#e38c00" },
  { value: "html", label: "HTML", prism: "markup", color: "#e34c26" },
  { value: "css", label: "CSS", prism: "css", color: "#563d7c" },
  { value: "java", label: "Java", prism: "java", color: "#b07219" },
  { value: "go", label: "Go", prism: "go", color: "#00ADD8" },
  { value: "rust", label: "Rust", prism: "rust", color: "#dea584" },
  { value: "cpp", label: "C++", prism: "cpp", color: "#f34b7d" },
  { value: "csharp", label: "C#", prism: "csharp", color: "#178600" },
  { value: "bash", label: "Bash", prism: "bash", color: "#89e051" },
  { value: "json", label: "JSON", prism: "json", color: "#292929" },
  { value: "other", label: "Other", prism: "clike", color: "#8b949e" },
];

export const STATUSES = [
  { value: "OPEN", label: "Open" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "RESOLVED", label: "Resolved" },
];

export function getLanguageMeta(value) {
  return (
    LANGUAGES.find((lang) => lang.value === value) || {
      value: value || "other",
      label: value || "Other",
      prism: "clike",
      color: "#8b949e",
    }
  );
}

export function formatRelativeTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
