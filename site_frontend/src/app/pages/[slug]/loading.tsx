export default function StaticPageLoading() {
  return (
    <main className="shell-container static-page static-page-loading" aria-label="در حال دریافت صفحه">
      <div className="skeleton static-page-loading__title" />
      <div className="static-page-loading__body">
        {Array.from({ length: 8 }, (_, index) => <div className="skeleton" key={index} />)}
      </div>
    </main>
  );
}
