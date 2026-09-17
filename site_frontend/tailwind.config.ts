import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-iran-yekan)", "sans-serif"],
        heading: ["var(--font-pinar)", "sans-serif"],
      },
      typography: {
        DEFAULT: {
          css: {
            color: "var(--text-primary)",
            maxWidth: "100%",
            lineHeight: "1.9",
            a: {
              color: "var(--color-accent)",
              textDecoration: "none",
              fontWeight: "500",
              transition: "color 0.2s ease",
              "&:hover": { opacity: "0.8" },
            },
            "h1, h2, h3, h4, h5, h6": {
              color: "var(--text-primary)",
              fontFamily: "var(--font-pinar), sans-serif",
              fontWeight: "700",
              marginTop: "2em",
              marginBottom: "1em",
            },
            blockquote: {
              color: "var(--text-muted)",
              borderInlineStartColor: "var(--color-accent)",
              borderInlineStartWidth: "4px",
              fontStyle: "italic",
              paddingInlineStart: "1.5em",
              marginTop: "1.6em",
              marginBottom: "1.6em",
              backgroundColor: "var(--footer-bg)",
              padding: "1em 1.5em",
              borderRadius: "0 0.5rem 0.5rem 0",
            },
            strong: { color: "var(--text-primary)" },
            hr: {
              borderColor: "var(--border-subtle)",
              marginTop: "3em",
              marginBottom: "3em",
            },
            "ul > li::marker": { color: "var(--color-accent)" },
            "ol > li::marker": { color: "var(--text-muted)", fontWeight: "600" },
            img: { borderRadius: "0.75rem", marginTop: "2em" },
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
