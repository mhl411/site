// Z1 motion system.
//
// One set of curves, durations and springs for the whole site, so every element moves
// in the same rhythm. All presets animate transform and opacity only: those two run on
// the compositor and stay at 60 FPS even when the main thread is busy.
//
// The same values exist as CSS variables in index.css (--ease-out, --dur-hover, ...)
// and as Tailwind utilities (ease-out, duration-hover, ...) for plain CSS transitions.

import { useEffect, useState } from "react";

// ------------------------------------------------------------------ curves
// Cubic-bezier control points, in the array form Framer Motion and WAAPI accept.
export const ease = {
  out: [0.16, 1, 0.3, 1], // entering, expanding: fast start, long soft landing
  inOut: [0.65, 0, 0.35, 1], // moving between two states
  in: [0.7, 0, 0.84, 0], // leaving: slow start, quick exit
};
// The same curves as CSS strings, for el.animate() and inline styles.
export const easeCss = {
  out: "cubic-bezier(.16, 1, .3, 1)",
  inOut: "cubic-bezier(.65, 0, .35, 1)",
  in: "cubic-bezier(.7, 0, .84, 0)",
};

// --------------------------------------------------------------- durations
// Seconds, as Framer Motion expects. ms versions below for WAAPI / setTimeout.
export const dur = {
  press: 0.12, // tap / click feedback
  hover: 0.2, // hover in and out
  enter: 0.32, // an element appearing
  exit: 0.18, // an element leaving: always quicker than entering
  page: 0.6, // switching screens, background crossfades
};
export const durMs = Object.fromEntries(Object.entries(dur).map(([k, v]) => [k, Math.round(v * 1000)]));

// ----------------------------------------------------------------- springs
export const spring = {
  // Buttons, toggles, sliding pills: settles in about 250 ms with no visible bounce.
  snappy: { type: "spring", stiffness: 500, damping: 32, mass: 1 },
  // Cards, modals, sheets: softer, about 450 ms, a hint of follow-through.
  soft: { type: "spring", stiffness: 220, damping: 26, mass: 1 },
  // Rewards and celebratory pops: a small, deliberate overshoot.
  pop: { type: "spring", stiffness: 420, damping: 18, mass: 0.9 },
};

// ------------------------------------------------------------- transitions
export const t = {
  enter: { duration: dur.enter, ease: ease.out },
  exit: { duration: dur.exit, ease: ease.in },
  hover: { duration: dur.hover, ease: ease.out },
  press: { duration: dur.press, ease: ease.out },
  page: { duration: dur.page, ease: ease.inOut },
};

// ----------------------------------------------------------------- stagger
// 40 ms between siblings, and never more than 8 steps, so long lists still finish fast.
export const STAGGER = 0.04;
export const STAGGER_MAX = 8;
export const staggerDelay = i => Math.min(i, STAGGER_MAX) * STAGGER;

// ---------------------------------------------------------------- variants
// Use with <motion.div variants={fadeUp} initial="hidden" animate="show" exit="exit" />.
export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: t.enter },
  exit: { opacity: 0, transition: t.exit },
};

export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: t.enter },
  exit: { opacity: 0, y: 8, transition: t.exit },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: spring.soft },
  exit: { opacity: 0, scale: 0.98, transition: t.exit },
};

export const pop = {
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: spring.pop },
  exit: { opacity: 0, scale: 0.8, transition: t.exit },
};

// Parent of a staggered list. Children use fadeUp (or any variant with hidden/show).
export const staggerParent = (delayChildren = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: STAGGER, delayChildren } },
  exit: { transition: { staggerChildren: STAGGER / 2, staggerDirection: -1 } },
});

// Screen switches: a short crossfade with an 8 px rise. The header and background stay put.
export const page = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: dur.enter, ease: ease.out } },
  exit: { opacity: 0, y: -4, transition: { duration: dur.exit, ease: ease.in } },
};

// Modal: dimmed backdrop plus a panel that rises 16 px on a soft spring and leaves faster.
export const backdrop = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: dur.hover, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: ease.in } },
};
export const modalPanel = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: spring.soft },
  exit: { opacity: 0, y: 8, scale: 0.99, transition: { duration: 0.15, ease: ease.in } },
};
// Bottom sheet for phones: slides the full height, closes by drag or tap outside.
export const sheet = {
  hidden: { y: "100%" },
  show: { y: 0, transition: { type: "spring", stiffness: 380, damping: 38 } },
  exit: { y: "100%", transition: { duration: 0.22, ease: ease.in } },
};

// Dropdowns and popovers grow from where they were opened (set transformOrigin on the element).
export const popover = {
  hidden: { opacity: 0, scale: 0.96, y: -4 },
  show: { opacity: 1, scale: 1, y: 0, transition: spring.snappy },
  exit: { opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.12, ease: ease.in } },
};

// ------------------------------------------------------ scroll reveal props
// Spread onto a motion element: <motion.section {...reveal()} />.
// Fires once, when 15% of the element is on screen. The bottom margin makes it start a
// little before the element reaches the viewport, so a fast scroll never lands on an
// empty block. Pass the index of a list item for a stagger.
export const reveal = (i = 0, { y = 16, amount = 0.15 } = {}) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount, margin: "0px 0px 10% 0px" },
  transition: { ...t.enter, delay: staggerDelay(i) },
});

// ------------------------------------------------------ interaction presets
// Hover only on devices that really hover (mouse, trackpad). On touch, only the press.
export const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export const press = { whileTap: { scale: 0.97 }, transition: spring.snappy };
export const lift = (px = 2) => (canHover() ? { whileHover: { y: -px }, whileTap: { scale: 0.97, y: 0 }, transition: spring.snappy } : press);
export const liftCard = () => (canHover() ? { whileHover: { y: -6 }, transition: spring.soft } : {});

// Magnetic pull for primary buttons: the element follows the cursor by up to `max` px.
// Returns handlers and a style; motion values are applied as transform, so no layout work.
// Use together with useMotionValue / useSpring from framer-motion in the component.
export function magnetHandlers(x, y, max = 6) {
  if (!canHover()) return {};
  return {
    onPointerMove: e => {
      const r = e.currentTarget.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x.set(Math.max(-1, Math.min(1, dx)) * max);
      y.set(Math.max(-1, Math.min(1, dy)) * max * 0.6);
    },
    onPointerLeave: () => { x.set(0); y.set(0); },
  };
}

// Pointer spotlight for .spotlight cards: writes --x / --y once per frame at most.
export function spotlightHandlers() {
  if (!canHover()) return {};
  let raf = 0;
  return {
    onPointerMove: e => {
      const el = e.currentTarget, cx = e.clientX, cy = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--x", `${cx - r.left}px`);
        el.style.setProperty("--y", `${cy - r.top}px`);
      });
    },
  };
}

// --------------------------------------------------------------- hooks
// Pauses an element's CSS loops while it is off screen (adds .loop-paused).
export function usePauseOffscreen(ref, rootMargin = "100px") {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("loop-paused", !e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
}

// True when the user asked the OS for less motion.
export function usePrefersReducedMotion() {
  const q = "(prefers-reduced-motion: reduce)";
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q), f = () => setOn(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return on;
}

// ------------------------------------------------------- performance mode
// "low" turns off decorative loops, glass blur and the travelling neon border
// (html[data-perf="low"] in index.css). "auto" measures the first 3 seconds after load
// and switches to low if the average frame takes longer than 20 ms. The choice is saved.
const PERF_KEY = "pp_perf";

export function getPerfSetting() {
  try { return localStorage.getItem(PERF_KEY) || "auto"; } catch { return "auto"; }
}

export function setPerfSetting(value) {
  try { localStorage.setItem(PERF_KEY, value); } catch { /* storage may be blocked */ }
  applyPerf(value === "low" ? "low" : "high");
  if (value === "auto") measureFrames();
}

function applyPerf(mode) {
  document.documentElement.dataset.perf = mode;
  window.dispatchEvent(new CustomEvent("pp-perf", { detail: mode }));
}

function measureFrames(ms = 3000, budget = 20) {
  let frames = 0, start = 0;
  const step = now => {
    if (!start) start = now;
    frames++;
    if (now - start < ms) return requestAnimationFrame(step);
    const avg = (now - start) / frames;
    if (avg > budget && document.visibilityState === "visible") applyPerf("low");
  };
  // Wait for the first paint so font loading and hydration do not count.
  setTimeout(() => requestAnimationFrame(step), 800);
}

// A touch-primary, narrow-screen device is a phone: tighter GPU/memory budget than the
// desktop/tablet this site is mostly tuned on, and the class of device that was crashing
// on heavy layered effects (blur, mix-blend-mode, many glowing cards at once). Phones
// start on "low" immediately, before the first paint, instead of waiting to measure
// dropped frames — by the time a measurement would catch it, the crash already happened.
function isPhoneClass() {
  try { return window.matchMedia("(pointer: coarse) and (max-width: 820px)").matches; } catch { return false; }
}

export function initPerfMode() {
  const s = getPerfSetting();
  if (s === "auto" && isPhoneClass()) { applyPerf("low"); return; }
  applyPerf(s === "low" ? "low" : "high");
  if (s === "auto") measureFrames();
}

// Current mode as React state ("high" | "low").
export function usePerfMode() {
  const [mode, setMode] = useState(() => (typeof document !== "undefined" && document.documentElement.dataset.perf) || "high");
  useEffect(() => {
    const f = e => setMode(e.detail);
    window.addEventListener("pp-perf", f);
    return () => window.removeEventListener("pp-perf", f);
  }, []);
  return mode;
}
