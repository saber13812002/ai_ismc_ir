"use client";

import { useEffect, useRef } from "react";

const GIS_SCRIPT_ID = "google-gis-client";
const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: (listener?: (notification: { isDisplayed?: () => boolean }) => void) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

function loadGoogleIdentityServices(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Window is not available"));
      return;
    }

    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existingScript = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve());
      existingScript.addEventListener("error", () => reject(new Error("Failed to load GIS")));
      return;
    }

    const script = document.createElement("script");
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load GIS"));
    document.head.appendChild(script);
  });
}

export function GoogleOneTap() {
  const hasInitialized = useRef(false);

  useEffect(() => {
    // Don't show if user is already logged in
    if (typeof window === "undefined") return;
    const existingToken = localStorage.getItem("auth_token");
    if (existingToken) return;

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.warn("NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set");
      return;
    }

    if (hasInitialized.current) return;

    loadGoogleIdentityServices()
      .then(() => {
        if (!window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            try {
              const res = await fetch(`/api/auth/google/onetap`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ credential: response.credential }),
              });

              if (!res.ok) {
                console.error("Google One Tap auth failed:", res.status);
                return;
              }

              const data = await res.json();
              if (data.token && data.user) {
                // Persist under ALL token keys so every consumer
                // (auth-provider TOKEN_KEYS, article-comments, etc.) works.
                localStorage.setItem("auth_token", data.token);
                localStorage.setItem("token", data.token);
                localStorage.setItem("auth_user", JSON.stringify(data.user));

                // Notify AuthProvider with BOTH user and token. Without the
                // token in detail, the header "login" button would stay until
                // a manual refresh (fallback to storage works, but explicit
                // token is the contract login()/exchange-code already use).
                window.dispatchEvent(
                  new CustomEvent("auth-change", {
                    detail: { user: data.user, token: data.token },
                  })
                );

                // Prevent re-prompting
                window.google?.accounts?.id?.disableAutoSelect();
              }
            } catch (error) {
              console.error("Google One Tap callback error:", error);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        window.google.accounts.id.prompt((notification) => {
          if (notification.isDisplayed?.()) {
            hasInitialized.current = true;
          }
        });
      })
      .catch(() => {
        // Silently fail if GIS script can't load
      });
  }, []);

  return null;
}