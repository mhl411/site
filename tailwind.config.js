/** @type {import('tailwindcss').Config} */

// Z1-FUT design system.
// Every colour is a CSS variable holding RGB channels (see src/index.css), so Tailwind's
// opacity modifiers work everywhere: bg-bg-1/80, text-brand/60, border-line/20 and so on.
const token = name => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // ---------------------------------------------------------------- colour
      colors: {
        // Surfaces, from the page background up to hovered / active elements.
        "bg-0": token("bg-0"),
        "bg-1": token("bg-1"),
        "bg-2": token("bg-2"),
        "bg-3": token("bg-3"),
        // Text: primary, secondary (descriptions), tertiary (captions and labels).
        "fg-1": token("fg-1"),
        "fg-2": token("fg-2"),
        "fg-3": token("fg-3"),
        // 1px hairlines. The alpha is built into the token; line-strong is the hover state.
        line: "rgb(var(--line-rgb) / var(--line-a))",
        "line-strong": "rgb(var(--line-rgb) / var(--line-strong-a))",
        // Roles.
        brand: { DEFAULT: token("brand"), soft: token("brand-soft"), deep: token("brand-deep") },
        gold: { DEFAULT: token("gold"), light: token("gold-light"), deep: token("gold-deep") },
        emerald: { DEFAULT: token("emerald"), light: token("emerald-light"), deep: token("emerald-deep") },
        danger: { DEFAULT: token("danger"), deep: token("danger-deep") },
        info: token("info"),
        violet: token("violet"),
        coral: token("coral"),
        pink: token("pink"),
        accent: token("accent"),
        // Legacy names, kept so screens that are not redesigned yet keep rendering.
        // Each one now points at the matching token; they are removed screen by screen.
        ink: { 950: token("bg-0"), 900: token("bg-1"), 800: token("bg-2"), 700: token("bg-3"), 600: "#262e44" },
        neon: { mint: token("brand"), cyan: "#6C93B5", violet: "#8C84B0", pink: "#C48C9C", gold: "#D2A441" },
      },

      // ------------------------------------------------------------ typography
      fontFamily: {
        display: ['"Barlow Condensed"', '"Barlow Condensed Fallback"', "Impact", "sans-serif"],
        sans: ['"Inter Variable"', '"Inter Fallback"', "system-ui", "sans-serif"],
      },
      // Eight-step scale. Each step sets size, line height, tracking and weight together.
      fontSize: {
        "display-xl": ["clamp(3.5rem, 7vw, 6.5rem)", { lineHeight: ".88", letterSpacing: "-.01em", fontWeight: "900" }],
        "display-l": ["2.5rem", { lineHeight: "1", letterSpacing: "0", fontWeight: "800" }],
        "display-m": ["1.75rem", { lineHeight: "1.05", letterSpacing: ".01em", fontWeight: "700" }],
        title: ["1.125rem", { lineHeight: "1.35", letterSpacing: "-.005em", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" }],
        small: ["0.8125rem", { lineHeight: "1.5", letterSpacing: "0", fontWeight: "500" }],
        label: ["0.6875rem", { lineHeight: "1", letterSpacing: ".06em", fontWeight: "600" }],
      },
      letterSpacing: {
        tightish: ".04em",
        wideish: ".08em",
        label: ".06em",
      },

      // --------------------------------------------------------- shape & space
      borderRadius: {
        lg: "6px",
        xl: "6px",
        "2xl": "8px",
        "3xl": "8px",
        field: "4px", // inputs, small tiles, chips
        card: "6px", // cards
        panel: "8px", // hero, modals
      },
      spacing: {
        13: "3.25rem",
        18: "4.5rem",
        section: "6rem", // gap between sections on a screen
        "section-sm": "4rem", // the same on phones
      },
      maxWidth: {
        content: "80rem", // 1280px container
        prose: "60ch",
      },

      // --------------------------------------------------------------- depth
      // Each elevation is 2–3 soft layers plus a 1px inner highlight on the top edge.
      boxShadow: {
        hairline: "none",
        e1: "none",
        e2: "none",
        e3: "0 0 0 1px rgb(255 255 255 / .10)",
        lg: "0 1px 0 rgb(0 0 0 / .4)",
        xl: "0 1px 0 rgb(0 0 0 / .4)",
        "2xl": "0 1px 0 rgb(0 0 0 / .4)",
        "glow-brand": "none",
        "glow-gold": "none",
        "glow-emerald": "none",
        focus: "0 0 0 2px rgb(var(--bg-0)), 0 0 0 4px rgb(var(--brand))",
      },
      backgroundImage: {
        "surface-1": "none",
        "surface-2": "none",
        "gold-fill": "none",
        "brand-fill": "none",
      },

      // -------------------------------------------------------------- motion
      // The same curves and durations as src/motion.js, for CSS transitions.
      transitionTimingFunction: {
        out: "cubic-bezier(.16, 1, .3, 1)",
        "in-out": "cubic-bezier(.65, 0, .35, 1)",
        in: "cubic-bezier(.7, 0, .84, 0)",
      },
      transitionDuration: {
        press: "120ms",
        hover: "200ms",
        enter: "320ms",
        page: "600ms",
      },
      keyframes: {
        spin: { to: { transform: "rotate(360deg)" } },
        // Plays once per hover via .sheen-on-hover; the infinite version is only for legacy screens.
        sheen: { "0%": { transform: "translateX(-130%) skewX(-20deg)" }, "60%,100%": { transform: "translateX(230%) skewX(-20deg)" } },
        pulseGlow: { "0%,100%": { opacity: ".55" }, "50%": { opacity: "1" } },
        float: { "0%,100%": { transform: "translate3d(0,0,0)" }, "50%": { transform: "translate3d(0,-14px,0)" } },
        "float-sm": { "0%,100%": { transform: "translate3d(0,0,0)" }, "50%": { transform: "translate3d(0,-6px,0)" } },
        "fade-up": { from: { opacity: "0", transform: "translate3d(0,16px,0)" }, to: { opacity: "1", transform: "none" } },
        shake: { "0%,100%": { transform: "translateX(0)" }, "20%,60%": { transform: "translateX(-6px)" }, "40%,80%": { transform: "translateX(6px)" } },
      },
      animation: {
        "spin-slow": "spin 6s linear infinite",
        "spin-slower": "spin 40s linear infinite",
        sheen: "sheen 4.5s ease-in-out infinite",
        glow: "pulseGlow 2.6s ease-in-out infinite",
        float: "float 4s cubic-bezier(.65,0,.35,1) infinite",
        "float-sm": "float-sm 3s cubic-bezier(.65,0,.35,1) infinite",
        "fade-up": "fade-up 320ms cubic-bezier(.16,1,.3,1) both",
        shake: "shake 360ms cubic-bezier(.65,0,.35,1)",
      },
    },
  },
  plugins: [],
};
