"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SearchForm({ initialQuery, siteName }: { initialQuery: string; siteName?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const value = query.trim();

    if (value) params.set("q", value);
    else params.delete("q");

    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname);
  }

  return (
    <form className="editorial-search-form" onSubmit={submitSearch} role="search">
      <label className="sr-only" htmlFor="editorial-search-input">جست‌وجو در {siteName || "مطالب"}</label>
      <span aria-hidden="true" className="editorial-search-form__icon">⌕</span>
      <input
        autoComplete="off"
        className="input editorial-search-form__input"
        id="editorial-search-input"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="برای مثال: سبک زندگی، سلامت، تجربه…"
        type="search"
        value={query}
      />
      <button className="button editorial-search-form__button" type="submit">جست‌وجو</button>
    </form>
  );
}
