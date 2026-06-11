import type { Config } from "tailwindcss";

/**
 * Stara Finance design tokens.
 * Mirrors the approved landing-page design: true-black surfaces, a green accent,
 * and the "technical" font set (Sora / IBM Plex Sans / IBM Plex Mono).
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#08090A", // page background (near-black)
        surface: {
          DEFAULT: "#121316", // cards / elevated surfaces
          2: "#16181C", // slightly lighter (e.g. AI chat bubbles)
        },
        border: "#26282C", // subtle hairline borders
        text: "#FFFFFF", // primary text
        muted: "#8B95A5", // secondary text
        accent: {
          DEFAULT: "#22c55e",
          light: "#4ade80",
          dark: "#15803d",
        },
      },
      fontFamily: {
        // Driven by CSS variables set via next/font in app/layout.tsx
        display: ["var(--font-display)", "system-ui", "sans-serif"], // Sora
        sans: ["var(--font-body)", "system-ui", "sans-serif"], // IBM Plex Sans
        num: ["var(--font-num)", "ui-monospace", "monospace"], // IBM Plex Mono
      },
      borderRadius: {
        card: "14px",
      },
      maxWidth: {
        wrap: "1120px", // shared content width
      },
      boxShadow: {
        chat: "0 24px 60px -28px rgba(0,0,0,.8)",
        plan: "0 0 0 1px rgba(34,197,94,.18), 0 30px 80px -40px rgba(34,197,94,.4)",
      },
      backgroundImage: {
        // Named "grad-*" so they don't collide with the bg-accent color utility.
        "grad-accent": "linear-gradient(135deg,#4ade80 0%,#15803d 100%)",
        "grad-accent-hover": "linear-gradient(135deg,#22c55e 0%,#14532d 100%)",
        "grad-red": "linear-gradient(135deg,#f87171 0%,#991b1b 100%)",
      },
      keyframes: {
        up: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        blink: {
          "0%,60%,100%": { opacity: "0.25" },
          "30%": { opacity: "0.9" },
        },
      },
      animation: {
        up: "up 0.7s cubic-bezier(.2,.7,.2,1) both",
        blink: "blink 1.2s infinite",
      },
    },
  },
  plugins: [],
};
export default config;
