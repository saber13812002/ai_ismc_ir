export default function DossierLoading() {
  return (
    <div className="dossier-loading">
      <div className="dossier-hero-skeleton">
        <div className="shell-container">
          <div className="skeleton dossier-skeleton-badge" />
          <div className="skeleton dossier-skeleton-title" />
          <div className="skeleton dossier-skeleton-subtitle" />
          <div className="skeleton dossier-skeleton-note" />
        </div>
      </div>
      <div className="shell-container dossier-body-skeleton">
        <div className="loading-grid">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    </div>
  );
}
