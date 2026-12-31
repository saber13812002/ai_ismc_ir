import type { JSX } from "react";

/**
 * Exact SVG sprite from the legacy static services page
 * (/www/wwwroot/ai.ismc.ir/services-legacy/index.html).
 * Rendered once at the top of the services page; icons reference
 * symbols via <use href="#i-...">.
 */
export function ServicesIconSprite(): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="svc-sprite"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <path d="m19 12-14 0m6 6-6-6 6-6" />
      </symbol>
      <symbol id="i-arrow-up" viewBox="0 0 24 24">
        <path d="M7 17 17 7M7 7h10v10" />
      </symbol>
      <symbol id="i-search" viewBox="0 0 24 24">
        <circle cx="10.8" cy="10.8" r="6.7" />
        <path d="m16 16 5 5" />
      </symbol>
      <symbol id="i-close" viewBox="0 0 24 24">
        <path d="M5 5 19 19M19 5 5 19" />
      </symbol>
      <symbol id="i-layers" viewBox="0 0 24 24">
        <path d="m12 3 9 5-9 5L3 8l9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
      </symbol>
      <symbol id="i-chart" viewBox="0 0 24 24">
        <path d="M4 20V14h4v6H4Zm6 0V9h4v11h-4Zm6 0V4h4v16h-4Z" />
      </symbol>
      <symbol id="i-wave" viewBox="0 0 24 24">
        <path d="M2 12v0m3-4v8m3-12v16m3-9v2m3-11v20m3-16v12m3-9v6m2-3v0" />
      </symbol>
      <symbol id="i-scan" viewBox="0 0 24 24">
        <path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4M6 12h12" />
      </symbol>
      <symbol id="i-file-search" viewBox="0 0 24 24">
        <path d="M13 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8M13 2l5 5h-5V2ZM7 12h8M7 16h4" />
        <circle cx="17" cy="17" r="3.3" />
        <path d="m19.5 19.5 2.3 2.3" />
      </symbol>
      <symbol id="i-boxes" viewBox="0 0 24 24">
        <path d="m7 3 5 3-5 3-5-3 5-3Zm10 0 5 3-5 3-5-3 5-3ZM7 12l5 3-5 3-5-3 5-3Zm10 0 5 3-5 3-5-3 5-3ZM7 9v3m10-3v3m-5-6v9" />
      </symbol>
      <symbol id="i-database" viewBox="0 0 24 24">
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </symbol>
      <symbol id="i-cloud" viewBox="0 0 24 24">
        <path d="M7 18H6a4 4 0 0 1-.5-8A7 7 0 0 1 19 11a3.5 3.5 0 0 1-1 7H7Z" />
        <path d="m10 13-2 2 2 2m4-4 2 2-2 2" />
      </symbol>
      <symbol id="i-headset" viewBox="0 0 24 24">
        <path d="M3 13v-1a9 9 0 0 1 18 0v1M3 13h4v7H5a2 2 0 0 1-2-2v-5Zm18 0h-4v7h2a2 2 0 0 0 2-2v-5Zm-4 7c0 2-2 2-4 2h-1" />
      </symbol>
      <symbol id="i-building" viewBox="0 0 24 24">
        <path d="M3 21h18M5 21V5l7-2v18m0-13 7-2v15M8 8v1m0 3v1m0 3v1m7-6v1m0 3v1" />
      </symbol>
      <symbol id="i-zap" viewBox="0 0 24 24">
        <path d="M13 2 4 13h7l-1 9 10-12h-7V2Z" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m4 12 5 5L20 6" />
      </symbol>
      <symbol id="i-code" viewBox="0 0 24 24">
        <path d="m8 5-7 7 7 7m8-14 7 7-7 7m-3-17-2 20" />
      </symbol>
      <symbol id="i-mouse" viewBox="0 0 24 24">
        <rect x="5" y="2" width="14" height="20" rx="7" />
        <path d="M12 6v4" />
      </symbol>
      <symbol id="i-info" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 11v6m0-10v.1" />
      </symbol>
      <symbol id="i-spark" viewBox="0 0 24 24">
        <path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z" />
      </symbol>
    </svg>
  );
}

/** Icon names supported by the sprite (backend icon whitelist). */
export const SERVICE_ICON_NAMES = [
  "close",
  "layers",
  "chart",
  "wave",
  "scan",
  "file-search",
  "boxes",
  "database",
  "cloud",
  "headset",
  "building",
  "zap",
  "check",
  "code",
  "mouse",
  "info",
  "spark",
] as const;

export function isServiceIcon(name?: string | null): name is string {
  return !!name && (SERVICE_ICON_NAMES as readonly string[]).includes(name);
}