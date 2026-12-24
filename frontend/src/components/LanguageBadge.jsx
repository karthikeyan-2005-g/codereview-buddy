import { getLanguageMeta } from "../utils/constants.js";

export default function LanguageBadge({ language }) {
  const meta = getLanguageMeta(language);
  return (
    <span className="lang-badge">
      <span className="lang-dot" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}
