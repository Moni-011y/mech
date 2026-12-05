/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#F0F7FF",
        surface: "#FFFFFF",
        "surface-elevated": "#F1F5F9",
        steel: "#64748B",
        "text-primary": "#0F172A",
        "text-secondary": "#475569",
        accent: "#2563EB",
        "accent-bright": "#1D4ED8",
        border: "#E2E8F0",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

