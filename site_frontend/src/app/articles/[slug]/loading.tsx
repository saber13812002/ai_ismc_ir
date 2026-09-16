export default function ArticleLoading() {
  return (
    <main className="shell-container article-page article-loading" aria-label="در حال دریافت مقاله">
      <div className="article-loading__title skeleton" />
      <div className="article-loading__meta skeleton" />
      <div className="article-loading__hero skeleton" />
      <div className="article-loading__body">
        <div className="skeleton" /><div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
      </div>
    </main>
  );
}
