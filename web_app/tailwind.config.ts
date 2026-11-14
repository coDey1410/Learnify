import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        paper: "#FAF9F6",
        carbon: "#0A0A0B",
        surface: {
          DEFAULT: "#FFFFFF",
          dark: "#121214",
        },
        hairline: {
          DEFAULT: "#E6E4DD",
          dark: "#222225",
        },
        ink: {
          primary: "#111110",
          muted: "#6E6D6A",
          darkPrimary: "#EDEDEC",
          darkMuted: "#8A8A8E",
        },
      },
    },
  },
  plugins: [],
};

export default config;
