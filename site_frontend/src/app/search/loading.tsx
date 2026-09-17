export default function SearchLoading() {
  return (
    <main className="shell-container search-page search-loading" aria-label="در حال آماده‌سازی جست‌وجو">
      <div className="skeleton search-loading__header" />
      <div className="loading-grid">
        {Array.from({ length: 6 }, (_, index) => <div className="skeleton" key={index} />)}
      </div>
    </main>
  );
}
