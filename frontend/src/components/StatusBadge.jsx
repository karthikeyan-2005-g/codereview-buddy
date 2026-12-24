const STATUS_LABELS = {
  OPEN: "Open",
  IN_REVIEW: "In Review",
  RESOLVED: "Resolved",
};

export default function StatusBadge({ status }) {
  const normalized = (status || "OPEN").toUpperCase();
  const label = STATUS_LABELS[normalized] || normalized;
  return (
    <span className={`status-badge status-${normalized.toLowerCase()}`}>
      <span className="status-dot" />
      {label}
    </span>
  );
}
