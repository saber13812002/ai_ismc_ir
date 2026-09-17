export default function ArticlesLoading() {
  return <main className="shell-container archive-page archive-loading"><div className="skeleton archive-loading__header" /><div className="loading-grid">{Array.from({ length: 6 }, (_, index) => <div className="skeleton" key={index} />)}</div></main>;
}
