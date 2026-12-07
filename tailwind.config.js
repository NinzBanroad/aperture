/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-archivo)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-bricolage)", "var(--font-archivo)", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Neutral scale overridden to a refined cool "graphite" ramp.
        // Because the whole app already uses zinc-*, this re-skins every surface.
        zinc: {
          50:  "#f5f6f7",
          100: "#eceef0",
          200: "#dadde1",
          300: "#b6bbc3",
          400: "#828a95",
          500: "#5b636e",
          600: "#3d444e",
          700: "#282d35",
          800: "#191d23",
          900: "#111419",
          950: "#080a0d",
        },
        // Accent: refined acid-lime. Bright shades = accents, deep = white-text buttons.
        brand: {
          50:  "#f6fee7",
          100: "#e9fbc4",
          200: "#d3f68d",
          300: "#bced57",
          400: "#a6df2c",
          500: "#8ac514",
          600: "#5f8e12",
          700: "#4a6f11",
          800: "#3a5512",
          900: "#2c3f11",
        },
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(166,223,44,0.35), 0 8px 30px -8px rgba(166,223,44,0.35)",
      },
      backgroundImage: {
        grid: "linear-gradient(to right, rgba(130,138,149,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(130,138,149,0.5) 1px, transparent 1px)",
      },
      keyframes: {
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scan": {
          "0%":   { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(220%)" },
        },
        "pulse-ring": {
          "0%,100%": { opacity: "0.4" },
          "50%":     { opacity: "1" },
        },
        "hint-fade": {
          "0%,70%": { opacity: "1" },
          "100%":   { opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fade-in 0.4s ease both",
        "scan": "scan 2.2s cubic-bezier(0.6,0,0.4,1) infinite",
        "pulse-ring": "pulse-ring 1.6s ease-in-out infinite",
        "hint-fade": "hint-fade 3.5s ease forwards",
      },
    },
  },
  plugins: [],
};
