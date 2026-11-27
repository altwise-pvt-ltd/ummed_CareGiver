/** Friendly "nothing here" / fallback block: icon, title, one line of help and an optional action. */
export default function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="empty-state" role="status">
      {Icon && (
        <span className="empty-state__icon">
          <Icon size={22} />
        </span>
      )}
      <strong className="empty-state__title">{title}</strong>
      {children && <p className="empty-state__text">{children}</p>}
      {action}
    </div>
  );
}
