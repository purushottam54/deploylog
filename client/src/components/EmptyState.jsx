export default function EmptyState({
  title = "No records found",
  description = "Try adjusting your filters or create a new item.",
  action,
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
