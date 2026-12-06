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
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Text",
          "Inter",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "SF Mono",
          "JetBrains Mono",
          "Cascadia Code",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        ios: {
          blue: "#007AFF",
          blueDark: "#0A84FF",
          amoled: "#000000",
          surfaceDark: "#111113",
          elevatedDark: "#1C1C1E",
        },
      },
      backdropBlur: {
        ios: "28px",
      },
    },
  },
  plugins: [],
};

export default config;
