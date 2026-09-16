export default function Loading() {
  return <main className="shell-container loading-page" aria-label="در حال بارگذاری"><div className="loading-intro" /><div className="loading-hero"><progress className="progress skeleton" /><div><progress className="progress skeleton" /><progress className="progress skeleton" /></div></div><div className="loading-grid">{Array.from({ length: 3 }, (_, index) => <progress className="progress skeleton" key={index} />)}</div></main>;
}
