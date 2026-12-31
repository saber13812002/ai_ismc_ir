"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isServiceIcon } from "@/components/services-icons";

export type ExplorerService = {
  id: number;
  title: string;
  en_title?: string | null;
  slug: string;
  description: string;
  details?: string | null;
  category?: string | null;
  filter?: string | null;
  icon?: string | null;
  link?: string | null;
  uses?: string[] | null;
  /** Publish management fields (added 2026-12-31) */
  is_published?: boolean;
  published_at?: string | null;
  access_mode?: string | null;
  /** Related content articles/news (added 2026-12-31) */
  related_contents?: Array<{
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    cover_image?: string | null;
    published_at?: string | null;
    relation_type?: string;
  }>;
};

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "all", label: "همه خدمات" },
  { key: "model", label: "توسعه و ارزیابی" },
  { key: "media", label: "پردازش صوت و تصویر" },
  { key: "platform", label: "دانش و زیرساخت" },
];

const faNumber = (n: number) =>
  String(n).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const PENDING_NOTICE =
  "آدرس دسترسی هنوز ثبت نشده است؛ پس از تأیید توسط تیم فنی اضافه می‌شود.";

/** Persian display of a scheduled publish date (YYYY/MM/DD). */
function faDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const datePart = iso.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return "";
  return faNumber(Number(y)) + "/" + faNumber(Number(m)) + "/" + faNumber(Number(d));
}

/** Publish state for the card/modal: coming soon vs not-public vs published. */
function publishState(s: ExplorerService): "coming_soon" | "private" | "published" {
  if (s.is_published === false) {
    if (s.access_mode === "private") return "private";
    if (s.access_mode === "coming_soon") return "coming_soon";
    return "coming_soon";
  }
  return "published";
}

function Icon({ name, className = "icon" }: { name: string; className?: string }) {
  if (!isServiceIcon(name)) return null;
  return (
    <svg aria-hidden="true" className={className}>
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function ServicesExplorer({ services }: { services: ExplorerService[] }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ExplorerService | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fa");
    return services.filter((s) => {
      if (filter !== "all" && s.filter !== filter) return false;
      if (!q) return true;
      return [s.title, s.en_title ?? "", s.category ?? "", s.description, s.details ?? "", ...(s.uses ?? [])]
        .join(" ")
        .toLocaleLowerCase("fa")
        .includes(q);
    });
  }, [services, filter, query]);

  // Reveal-on-scroll for elements inside the explorer (cards re-render on filter).
  const bindObserver = useCallback(() => {
    const nodes = document.querySelectorAll<HTMLElement>(
      ".services-page .animate-reveal:not(.is-visible)",
    );
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries, self) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            self.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.09, rootMargin: "0px 0px 60px 0px" },
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    bindObserver();
  }, [matches, bindObserver]);

  // Modal open/close management.
  const openModal = useCallback((service: ExplorerService) => {
    previousFocus.current = document.activeElement as HTMLElement;
    setSelected(service);
  }, []);

  const closeModal = useCallback(() => {
    setSelected(null);
    previousFocus.current?.focus();
  }, []);

  useEffect(() => {
    if (selected) {
      document.body.style.overflow = "hidden";
      // Focus close button after render.
      requestAnimationFrame(() => {
        modalRef.current?.querySelector<HTMLButtonElement>(".svc-modal-close")?.focus();
      });
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selected]);

  // Global keyboard: Escape closes modal, "/" focuses search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (selected) {
          closeModal();
          return;
        }
        if (document.activeElement === searchRef.current) searchRef.current?.blur();
      }
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((document.activeElement as HTMLElement)?.tagName ?? "") &&
        !selected
      ) {
        event.preventDefault();
        document.getElementById("services")?.scrollIntoView();
        searchRef.current?.focus({ preventScroll: true });
      }
      if (event.key === "Tab" && selected && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not([hidden]), a[href]:not([hidden])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          last.focus();
          event.preventDefault();
        } else if (!event.shiftKey && document.activeElement === last) {
          first.focus();
          event.preventDefault();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected, closeModal]);

  const resetFilters = useCallback(() => {
    setQuery("");
    setFilter("all");
    searchRef.current?.focus();
  }, []);

  const caption = `${faNumber(matches.length)} خدمت ${filter === "all" ? "در این مجموعه" : "در این دسته‌بندی"}`;

  return (
    <>
      <div className="svc-toolbar animate-reveal">
        <div className="svc-filters" role="group" aria-label="دسته‌بندی خدمات">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`svc-filter${filter === f.key ? " is-selected" : ""}`}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="svc-search">
          <Icon name="search" className="icon icon-sm" />
          <input
            ref={searchRef}
            type="search"
            autoComplete="off"
            placeholder="جست‌وجو در خدمات..."
            aria-label="جست‌وجو در خدمات"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd>/</kbd>
        </label>
      </div>

      <div className="svc-caption">
        <span role="status" aria-live="polite">
          {caption}
        </span>
        <span className="svc-caption-line" aria-hidden="true" />
      </div>

      {matches.length > 0 ? (
        <div className="svc-grid" ref={gridRef}>
          {matches.map((s, index) => (
            <article
              key={s.id}
              className="svc-card animate-reveal"
              style={{ transitionDelay: `${Math.min(index % 4, 3) * 55}ms` }}
            >
              <div className="svc-card-top">
                <span className="svc-card-category">{s.category}</span>
                {publishState(s) !== "published" && (
                  <span
                    className={`svc-card-badge${publishState(s) === "private" ? " is-private" : ""}`}
                  >
                    {publishState(s) === "private" ? "پابلیک نیست" : "به زودی"}
                  </span>
                )}
              </div>
              <div className="svc-card-art">
                <span className="svc-art-ring" />
                <Icon name={s.icon ?? "layers"} />
              </div>
              <h3 className="svc-card-title">{s.title}</h3>
              {s.en_title && (
                <div className="svc-card-en" dir="ltr">
                  {s.en_title}
                </div>
              )}
              <p className="svc-card-desc">{s.description}</p>
              <div className="svc-card-footer">
                <button
                  type="button"
                  className="svc-card-action"
                  onClick={() => openModal(s)}
                  aria-label={`مشاهده جزئیات ${s.title}`}
                >
                  جزئیات سرویس <Icon name="arrow" />
                </button>
                <span className="svc-card-arrow">
                  <Icon name="arrow-up" />
                </span>
              </div>
              <span className="svc-card-num svc-card-num--bottom" dir="ltr" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
            </article>
          ))}
        </div>
      ) : (
        <div className="svc-empty">
          <Icon name="search" />
          <h3>سرویسی پیدا نشد</h3>
          <p>عبارت جست‌وجو یا دسته‌بندی را تغییر بدهید.</p>
          <button className="svc-button svc-button-outline" type="button" onClick={resetFilters}>
            نمایش همه خدمات
          </button>
        </div>
      )}

      {selected && (
        <div
          className="svc-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <section
            className="svc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="svc-modal-title"
            aria-describedby="svc-modal-desc"
            tabIndex={-1}
            ref={modalRef}
          >
            <button
              type="button"
              className="svc-modal-close"
              aria-label="بستن جزئیات"
              onClick={closeModal}
            >
              <Icon name="close" className="icon" />
            </button>
            <div className="svc-modal-visual">
              <span className="svc-modal-icon">
                <Icon name={selected.icon ?? "layers"} />
              </span>
              {selected.en_title && <span className="svc-modal-en">{selected.en_title}</span>}
            </div>
            <div className="svc-modal-inner">
              <span className="svc-modal-category">{selected.category}</span>
              <h2 id="svc-modal-title">{selected.title}</h2>
              <p id="svc-modal-desc">{selected.details || selected.description}</p>
              {selected.uses && selected.uses.length > 0 && (
                <>
                  <h3>موارد استفاده</h3>
                  <ul>
                    {selected.uses.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </>
              )}
              {/* Related Content - Show max 3 articles in modal */}
              {selected.related_contents && selected.related_contents.length > 0 && (
                <div className="svc-modal-related">
                  <h3>اخبار و مقالات مرتبط</h3>
                  <div className="svc-modal-related-list">
                    {selected.related_contents.slice(0, 3).map((content) => (
                      <a
                        key={content.id}
                        href={`/articles/${content.slug}`}
                        className="svc-modal-related-item"
                      >
                        <span className="svc-modal-related-title">{content.title}</span>
                        {content.published_at && (
                          <time className="svc-modal-related-date" dateTime={content.published_at}>
                            {new Date(content.published_at).toLocaleDateString("fa-IR")}
                          </time>
                        )}
                      </a>
                    ))}
                  </div>
                  {selected.related_contents.length > 3 && (
                    <a href={`/services/${selected.slug}`} className="svc-modal-related-more">
                      مشاهده همه مقالات مرتبط →
                    </a>
                  )}
                </div>
              )}
              <div className="svc-modal-foot">
                {selected.link ? (
                  <a
                    className="svc-button svc-button-gold"
                    href={selected.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ورود به سرویس <Icon name="arrow-up" className="icon icon-sm" />
                  </a>
                ) : null}
                {selected.is_published === false ? (
                  <div className="svc-modal-publish">
                    <div className="svc-modal-notice">
                      <Icon name="info" className="icon" />
                      {publishState(selected) === "private" ? (
                        <span>این سرویس هنوز پابلیک نیست؛ اطلاع‌رسانی از طریق همین مسیر انجام می‌شود.</span>
                      ) : (
                        <span>
                          این سرویس به‌زودی منتشر می‌شود؛ برای دریافت اطلاع‌رسانی وارد شوید.
                          {faDate(selected.published_at) && (
                            <span className="svc-modal-publish-date">
                              {" "}تاریخ انتشار: {faDate(selected.published_at)}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    <a
                      className="svc-button svc-button-outline svc-modal-notify"
                      href={`/notify?service=${encodeURIComponent(selected.slug)}`}
                    >
                      اطلاع‌رسانی برای انتشار <Icon name="arrow-up" className="icon icon-sm" />
                    </a>
                  </div>
                ) : (
                  <div className="svc-modal-notice" dir={selected.link ? "ltr" : "rtl"}>
                    {selected.link ? (
                      selected.link
                    ) : (
                      <>
                        <Icon name="info" className="icon" />
                        {PENDING_NOTICE}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}