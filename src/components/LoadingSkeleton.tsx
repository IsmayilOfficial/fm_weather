export function LoadingSkeleton() {
  return (
    <div className="dashboard-skeleton" aria-busy="true" aria-label="Loading weather dashboard">
      <div className="skeleton-box skeleton-hero" />
      <div className="skeleton-box skeleton-hourly" />
      <div className="skeleton-two-col">
        <div className="skeleton-box skeleton-panel" />
        <div className="skeleton-metrics-grid">
          <div className="skeleton-box skeleton-metric" />
          <div className="skeleton-box skeleton-metric" />
          <div className="skeleton-box skeleton-metric" />
          <div className="skeleton-box skeleton-metric" />
        </div>
      </div>
    </div>
  );
}
