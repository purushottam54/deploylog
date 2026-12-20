const BADGE_CLASSES = {
  // Deployment statuses
  success: "badge-success",
  failed: "badge-danger",
  rolled_back: "badge-warning",
  in_progress: "badge-info",

  // Environments
  prod: "badge-danger",
  staging: "badge-warning",
  dev: "badge-neutral",

  // Incident severities
  low: "badge-neutral",
  medium: "badge-info",
  high: "badge-warning",
  critical: "badge-danger",

  // Incident statuses
  open: "badge-danger",
  investigating: "badge-warning",
  resolved: "badge-success",
};

export default function StatusBadge({ value }) {
  if (!value) return <span>—</span>;
  const variant = BADGE_CLASSES[value] || "badge-neutral";
  const label = value.replaceAll("_", " ");

  return <span className={`badge ${variant}`}>{label}</span>;
}
