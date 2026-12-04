/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', "Impact", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        ink: { 950: "#05070f", 900: "#0a0e1a", 800: "#111727", 700: "#1a2133", 600: "#262e44" },
        neon: { mint: "#19f5a6", cyan: "#22d3ee", violet: "#a855f7", pink: "#f472b6", gold: "#fcd34d" },
      },
      keyframes: {
        spin: { to: { transform: "rotate(360deg)" } },
        sheen: { "0%": { transform: "translateX(-130%) skewX(-20deg)" }, "60%,100%": { transform: "translateX(230%) skewX(-20deg)" } },
        pulseGlow: { "0%,100%": { opacity: ".55" }, "50%": { opacity: "1" } },
      },
      animation: {
        "spin-slow": "spin 6s linear infinite",
        "spin-slower": "spin 40s linear infinite",
        sheen: "sheen 4.5s ease-in-out infinite",
        glow: "pulseGlow 2.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
