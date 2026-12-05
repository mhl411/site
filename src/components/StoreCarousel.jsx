import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Featured from "./Featured.jsx";
import { IconButton } from "../ui/index.js";
import { ease, usePrefersReducedMotion } from "../motion.js";

const INTERVAL = 7000;

// Auto-rotating promo banners. One Featured hero per slide.
//
// - Advances every 7 s; pauses while hovered, while focus is inside, while the tab is
//   hidden or the banner is off screen, and never auto-plays with reduced motion.
// - Dots show progress (a CSS scaleX bar, restarted per slide); arrows and arrow keys move.
// - Slides crossfade with a short horizontal shift (opacity / transform).
export default function StoreCarousel({ packs, ...featuredProps }) {
  const [i, setI] = useState(0), [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false), [visible, setVisible] = useState(true);
  const reduced = usePrefersReducedMotion();
  const root = useRef(null);
  const n = packs.length;
  const go = d => { setDir(d); setI(v => (v + d + n) % n); };
  const playing = n > 1 && !paused && visible && !reduced;

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && document.visibilityState === "visible"), { threshold: 0.3 });
    const vis = () => setVisible(document.visibilityState === "visible");
    io.observe(el); document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [playing, i]);

  if (!n) return null;
  const pack = packs[i % n];

  return (
    <section ref={root} aria-roledescription="carousel" aria-label="Promo events"
      onPointerEnter={e => e.pointerType !== "touch" && setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
      onKeyDown={e => { if (e.key === "ArrowRight" && e.target === e.currentTarget) go(1); if (e.key === "ArrowLeft" && e.target === e.currentTarget) go(-1); }}
      className="relative">
      <div className="relative">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div key={pack.id} custom={dir} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${pack.name}`}
            variants={{ enter: d => ({ opacity: 0, x: 24 * d }), show: { opacity: 1, x: 0 }, exit: d => ({ opacity: 0, x: -24 * d }) }}
            initial="enter" animate="show" exit="exit" transition={{ duration: 0.35, ease: ease.out }}>
            <Featured pack={pack} {...featuredProps} />
          </motion.div>
        </AnimatePresence>
      </div>

      {n > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <IconButton label="Previous promo" size="sm" variant="ghost" onClick={() => go(-1)}><ChevronLeft /></IconButton>
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose promo">
            {packs.map((p, k) => (
              <button key={p.id} type="button" role="tab" aria-selected={k === i} aria-label={p.name} onClick={() => { setDir(k > i ? 1 : -1); setI(k); }}
                className="relative h-1.5 w-8 overflow-hidden rounded-full bg-white/[.12] transition-colors hover:bg-white/25 sm:w-12">
                {k === i && (
                  <span key={`${i}-${playing}`} className="absolute inset-0 origin-left rounded-full"
                    style={{ background: p.theme.a, transform: playing ? undefined : "scaleX(1)", animation: playing ? `carousel-progress ${INTERVAL}ms linear both` : "none" }} />
                )}
              </button>
            ))}
          </div>
          <IconButton label="Next promo" size="sm" variant="ghost" onClick={() => go(1)}><ChevronRight /></IconButton>
        </div>
      )}
    </section>
  );
}
