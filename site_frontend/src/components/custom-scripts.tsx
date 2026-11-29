"use client";

import { useEffect, useRef } from "react";

type CustomScriptsProps = {
  customJs: string;
};

const MARKER_ATTRIBUTE = "data-custom-scripts-injected";

/**
 * Extract all <script> and <noscript> tags from a raw HTML string.
 * Returns an array of { tag: "script"|"noscript", element: HTMLScriptElement | HTMLUnknownElement }.
 * Uses DOMParser for robust parsing.
 */
function extractCodeBlocks(customJs: string) {
  const blocks: Array<{
    tag: "script" | "noscript";
    element: HTMLScriptElement | HTMLUnknownElement;
  }> = [];

  if (typeof window === "undefined" || !customJs.trim()) {
    return blocks;
  }

  const parser = new DOMParser();
  // Wrap in a div so we can query children. DOMParser parses as a full document;
  // we only care about the script/noscript tags inside the body.
  const doc = parser.parseFromString(customJs, "text/html");

  const scripts = doc.querySelectorAll("script");
  scripts.forEach((script) => {
    const clone = document.createElement("script");
    // Copy all attributes (src, async, defer, type, data-*, etc.)
    Array.from(script.attributes).forEach((attr) => {
      clone.setAttribute(attr.name, attr.value);
    });
    // For inline scripts, set the text content
    const text = script.textContent ?? "";
    if (text.trim()) {
      clone.textContent = text;
    }
    blocks.push({ tag: "script", element: clone });
  });

  const noscripts = doc.querySelectorAll("noscript");
  noscripts.forEach((noscript) => {
    const clone = document.createElement("noscript");
    clone.innerHTML = noscript.innerHTML;
    blocks.push({ tag: "noscript", element: clone });
  });

  return blocks;
}

export function CustomScripts({ customJs }: CustomScriptsProps) {
  const injectedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!customJs.trim()) {
      // Clean up any previously injected scripts if customJs is now empty
      document.querySelectorAll(`[${MARKER_ATTRIBUTE}]`).forEach((el) => el.remove());
      return;
    }

    // Remove previously injected scripts (handles re-renders and customJs changes)
    document.querySelectorAll(`[${MARKER_ATTRIBUTE}]`).forEach((el) => el.remove());

    const blocks = extractCodeBlocks(customJs);

    for (const { tag, element } of blocks) {
      element.setAttribute(MARKER_ATTRIBUTE, "true");
      if (tag === "script") {
        // Prefer head for GTM/Clarity/Hotjar style analytics
        document.head.appendChild(element as HTMLScriptElement);
      } else {
        // noscript blocks go to body
        document.body.appendChild(element);
      }
    }

    injectedRef.current = true;
  }, [customJs]);

  // Cleanup on unmount (HMR, re-mounts)
  useEffect(() => {
    return () => {
      if (typeof window === "undefined") return;
      document.querySelectorAll(`[${MARKER_ATTRIBUTE}]`).forEach((el) => el.remove());
    };
  }, []);

  // Render nothing — all injection happens via DOM in useEffect
  return null;
}
