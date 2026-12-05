// Shared behaviour hooks for the UI primitives: focus trap, scroll lock, media queries.

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const FOCUSABLE = [
  "a[href]", "area[href]", "button:not([disabled])", "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])", "textarea:not([disabled])", "iframe", "summary",
  "[contenteditable='true']", "[tabindex]:not([tabindex='-1'])",
].join(",");

const visible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden";
export const focusablesIn = root => [...root.querySelectorAll(FOCUSABLE)].filter(visible);

// Keeps Tab and Shift+Tab inside `ref` while `active`, moves focus in on open
// (to [data-autofocus] if present, otherwise the first focusable element, otherwise the
// container) and gives focus back to whatever had it before when the trap ends.
// Only the newest trap acts. Two traps can be mounted at once, for example while one
// pack opening exits and the next one enters, and must not pull focus back and forth.
const traps = [];
export function useFocusTrap(ref, active) {
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;
    const previous = document.activeElement;
    const token = {};
    traps.push(token);
    const isTop = () => traps[traps.length - 1] === token;

    const first = root.querySelector("[data-autofocus]") || focusablesIn(root)[0] || root;
    // After the enter animation has started, so the browser does not scroll the panel.
    const id = requestAnimationFrame(() => first.focus({ preventScroll: true }));

    const onKey = e => {
      if (e.key !== "Tab" || !isTop()) return;
      const items = focusablesIn(root);
      if (!items.length) { e.preventDefault(); root.focus(); return; }
      const a = items[0], z = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === a || !root.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !root.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    };
    // Focus that escapes (for example by a click on the page behind) is pulled back in.
    const onFocusIn = e => { if (isTop() && !root.contains(e.target)) (focusablesIn(root)[0] || root).focus({ preventScroll: true }); };

    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocusIn);
      const top = isTop();
      traps.splice(traps.indexOf(token), 1);
      if (top && previous && typeof previous.focus === "function" && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [ref, active]);
}

// Locks page scroll while any modal is open. Counts nested locks, and pads the body by
// the scrollbar width so the page does not jump sideways when the scrollbar disappears.
let locks = 0, saved = null;
export function useScrollLock(active) {
  useLayoutEffect(() => {
    if (!active) return;
    if (locks++ === 0) {
      const body = document.body, gap = window.innerWidth - document.documentElement.clientWidth;
      saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
      body.style.overflow = "hidden";
      if (gap > 0) body.style.paddingRight = `${gap}px`;
      document.documentElement.style.setProperty("--scrollbar-gap", `${gap}px`);
    }
    return () => {
      if (--locks === 0 && saved) {
        document.body.style.overflow = saved.overflow;
        document.body.style.paddingRight = saved.paddingRight;
        document.documentElement.style.setProperty("--scrollbar-gap", "0px");
        saved = null;
      }
    };
  }, [active]);
}

// Media query as state, e.g. useMedia("(max-width: 639px)").
export function useMedia(query) {
  const get = () => typeof window !== "undefined" && window.matchMedia(query).matches;
  const [match, setMatch] = useState(get);
  useEffect(() => {
    const m = window.matchMedia(query), f = () => setMatch(m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [query]);
  return match;
}

// Runs `fn` once when the element first enters the viewport.
export function useInViewOnce(ref, fn, amount = 0.3) {
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || done.current) return;
    if (typeof IntersectionObserver === "undefined") { done.current = true; fn(); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done.current) { done.current = true; fn(); io.disconnect(); }
    }, { threshold: amount });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, fn, amount]);
}

// Short haptic tick on phones that support it; silently does nothing elsewhere.
export const haptic = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

// Page scroll state for the shell: whether the page is scrolled past `threshold`, and the
// last scroll direction ("up" | "down"). One passive listener, read once per frame, and
// React state changes only when one of the two values actually flips.
export function useScrollState(threshold = 24) {
  const [state, setState] = useState(() => ({ scrolled: typeof window !== "undefined" && window.scrollY > threshold, dir: "up" }));
  useEffect(() => {
    let last = window.scrollY, raf = 0;
    const read = () => {
      raf = 0;
      const y = window.scrollY, d = y - last;
      // ignore tiny jitter (iOS rubber-banding, trackpad noise)
      const dir = Math.abs(d) < 6 ? null : d > 0 ? "down" : "up";
      if (Math.abs(d) >= 6) last = y;
      setState(s => {
        const scrolled = y > threshold, nd = y < 80 ? "up" : dir || s.dir;
        return s.scrolled === scrolled && s.dir === nd ? s : { scrolled, dir: nd };
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [threshold]);
  return state;
}
